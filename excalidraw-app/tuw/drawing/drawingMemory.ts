/**
 * Memoria de los ajustes de dibujo (color, grosor, presión, preset…) entre sesiones, y color
 * separado por modo de dibujo (lápiz, rectángulo, círculo…). Lógica PURA, sin React ni editor.
 */
import { normalizeTuwStroke } from "@excalidraw/excalidraw/scene/tuwStroke";

import type { TuwStroke } from "@excalidraw/excalidraw/scene/tuwStroke";

/** Ajustes del editor que se guardan en esta PC (no dentro de las hojas). */
export const PERSISTED_KEYS = [
  "currentItemStrokeColor",
  "currentItemBackgroundColor",
  "currentItemFillStyle",
  "currentItemStrokeWidthKey",
  "currentItemStrokeStyle",
  "currentItemRoughness",
  "currentItemStrokeVariability",
  "currentItemOpacity",
  "currentItemRoundness",
  "currentItemFontFamily",
  "currentItemFontSize",
  "currentItemTextAlign",
] as const;

/** Modos de dibujo que recuerdan su propio color. */
export const COLOR_TOOLS: readonly string[] = [
  "freedraw",
  "line",
  "arrow",
  "rectangle",
  "diamond",
  "ellipse",
  "text",
];

export type ToolColor = { color: string; rainbow: boolean };
export type ColorByTool = Record<string, ToolColor>;

export type SavedDrawing = {
  settings: Record<string, unknown>;
  tuwStroke: TuwStroke;
  byTool: ColorByTool;
};

const COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export const hasOwnColor = (tool: string) => COLOR_TOOLS.includes(tool);

export const pickPersisted = (state: Record<string, unknown>) =>
  Object.fromEntries(PERSISTED_KEYS.map((k) => [k, state[k]]));

/** Valida lo leído del almacenamiento (puede venir roto o de otra versión). */
export const normalizeSaved = (raw: unknown): SavedDrawing | null => {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const r = raw as Record<string, unknown>;
  const settings: Record<string, unknown> = {};
  const src = (
    r.settings && typeof r.settings === "object" ? r.settings : {}
  ) as Record<string, unknown>;
  for (const k of PERSISTED_KEYS) {
    if (src[k] !== undefined && src[k] !== null) {
      settings[k] = src[k];
    }
  }
  for (const k of ["currentItemStrokeColor", "currentItemBackgroundColor"]) {
    if (typeof settings[k] === "string" && !COLOR.test(settings[k] as string)) {
      delete settings[k];
    }
  }
  const byTool: ColorByTool = {};
  if (r.byTool && typeof r.byTool === "object") {
    for (const [tool, v] of Object.entries(r.byTool as Record<string, any>)) {
      if (
        hasOwnColor(tool) &&
        typeof v?.color === "string" &&
        COLOR.test(v.color)
      ) {
        byTool[tool] = { color: v.color, rainbow: v.rainbow === true };
      }
    }
  }
  return { settings, tuwStroke: normalizeTuwStroke(r.tuwStroke), byTool };
};

/**
 * Al cambiar de modo de dibujo: el color que corresponde al modo nuevo.
 * Si todavía no tiene uno propio, hereda el actual (y queda guardado como suyo).
 */
export const colorForTool = (
  byTool: ColorByTool,
  tool: string,
  current: ToolColor,
): ToolColor => byTool[tool] ?? current;
