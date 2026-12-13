/**
 * Arma el contenido de una hoja exportada (PNG / SVG / PDF / .excalidraw). Incluye fondo de la hoja,
 * resaltador (multiply), fórmulas e imágenes: usa el mismo render que la pantalla.
 */
import { exportScene } from "@excalidraw/excalidraw";
import { cleanAppStateForExport } from "@excalidraw/excalidraw/appState";
import { Capacitor } from "@capacitor/core";
import { arrayToMap } from "@excalidraw/common";
import { getElementBounds, getNonDeletedElements } from "@excalidraw/element";

import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/element/types";

import { serializeScene } from "../workspace/sceneFile";

import { paginate } from "./paginate";
import { buildPdf, pngToPage } from "./pdf";

import type { Box } from "./paginate";

import type { ExportRequest } from "../../../desktop/src/api";

export type ExportFormat = ExportRequest["format"];

export type SheetData = {
  /** Tema oscuro en pantalla: se exporta igual que se ve (fondo, trazos y todo). */
  dark?: boolean;
  elements: readonly ExcalidrawElement[];
  appState: Partial<AppState>;
  files: BinaryFiles;
};

export type ExportOptions = {
  format: ExportFormat;
  /** Resolución del PNG y del PDF (1×, 2×, 3×). */
  scale: 1 | 2 | 3;
  /** false = fondo transparente (PNG/SVG). */
  background: boolean;
};

export const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  format: "png",
  scale: 2,
  background: true,
};

const PADDING = 24;

const blobToBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

export class EmptySheetError extends Error {
  constructor() {
    super("La hoja está vacía: no hay nada para exportar.");
    this.name = "EmptySheetError";
  }
}

// página A4 en puntos, con margen
const A4 = { w: 595, h: 842, margin: 24 };
const AREA = { w: A4.w - A4.margin * 2, h: A4.h - A4.margin * 2 };

/** Una hoja → las páginas A4 que hagan falta, cortando solo por donde no hay nada dibujado. */
const sheetPages = async (
  sheet: SheetData,
  scale: number,
  background = true,
) => {
  const elements = getNonDeletedElements(sheet.elements);
  // en PC, como siempre: una página con la hoja completa
  if (!Capacitor.isNativePlatform()) {
    if (!elements.length) {
      return [];
    }
    const png = await exportScene({
      type: "png",
      data: {
        elements,
        appState: cleanAppStateForExport(sheet.appState),
        files: sheet.files,
      },
      config: {
        padding: PADDING,
        theme: sheet.dark ? "dark" : "light",
        scale,
        canvasBackgroundColor: background ? undefined : false,
      },
    });
    return [await pngToPage(png, scale)];
  }
  const boxes = elements.map((el): Box => {
    const [x1, y1, x2, y2] = getElementBounds(el, arrayToMap(elements));
    const pad = el.strokeWidth * 4; // el grosor sobresale de los puntos
    return [x1 - pad, y1 - pad, x2 + pad, y2 + pad];
  });
  const pages = [];
  for (const region of paginate(boxes, AREA.h / AREA.w)) {
    // puntos por unidad de hoja (se achica si un dibujo entero no entra a lo alto)
    const fit = Math.min(AREA.w / region.pageWidth, AREA.h / region.height);
    const w = region.width * fit;
    const h = region.height * fit;
    const png = await exportScene({
      type: "png",
      data: {
        elements,
        appState: cleanAppStateForExport(sheet.appState),
        files: sheet.files,
      },
      config: {
        x: region.x,
        y: region.y,
        width: region.width,
        height: region.height,
        padding: 0,
        theme: sheet.dark ? "dark" : "light",
        // la imagen sale del tamaño de la página, no de la hoja: así nunca es gigante
        scale: (fit * 96 * scale) / 72,
      },
    });
    const { corner, ...image } = await pngToPage(png, scale);
    pages.push({
      ...image,
      pageWidthPt: A4.w,
      pageHeightPt: A4.h,
      place: {
        x: (A4.w - w) / 2,
        y: A4.h - A4.margin - h,
        w,
        h,
        fill: corner,
      },
    });
  }
  return pages;
};

/** Varias hojas en un solo PDF, en el orden recibido (las vacías se saltan). */
export const buildSheetsPdf = async (
  sheets: SheetData[],
  scale: number = 2,
  background = true,
): Promise<string> => {
  const pages = [];
  for (const sheet of sheets) {
    pages.push(...(await sheetPages(sheet, scale, background)));
  }
  if (!pages.length) {
    throw new EmptySheetError();
  }
  return blobToBase64(new Blob([buildPdf(pages) as BlobPart]));
};

/** Texto (svg/json) o base64 (png) listo para `window.tuw.saveExport`. */
export const buildExportContent = async (
  sheet: SheetData,
  opts: ExportOptions,
): Promise<string> => {
  const elements = getNonDeletedElements(sheet.elements);
  if (elements.length === 0) {
    throw new EmptySheetError();
  }
  if (opts.format === "json") {
    return serializeScene(sheet.elements, sheet.appState, sheet.files);
  }
  if (opts.format === "pdf") {
    // el PDF lleva siempre fondo (si no, saldría transparente = blanco igual)
    return buildSheetsPdf([sheet], opts.scale, opts.background);
  }
  const data = {
    elements,
    appState: cleanAppStateForExport(sheet.appState),
    files: sheet.files,
  };
  const config = {
    padding: PADDING,
    theme: sheet.dark ? ("dark" as const) : ("light" as const),
    scale: opts.scale,
    canvasBackgroundColor: opts.background ? undefined : (false as const),
  };
  if (opts.format === "svg") {
    const svg = await exportScene({
      type: "svg",
      data,
      config: { ...config, scale: 1, embedScene: true },
    });
    return new XMLSerializer().serializeToString(svg);
  }
  const blob = await exportScene({
    type: "png",
    data,
    config: {
      ...config,
      // en hojas enormes se baja la resolución: el navegador no puede con un lienzo gigante
      scale: Capacitor.isNativePlatform()
        ? (w: number, h: number) =>
            Math.min(
              opts.scale,
              Math.sqrt(16_000_000 / (w * h)),
              8000 / Math.max(w, h),
            )
        : opts.scale,
      embedScene: true,
    },
  });
  return blobToBase64(blob);
};
