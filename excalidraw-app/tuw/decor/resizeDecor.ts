/**
 * Al ensanchar o alargar una decoración se vuelve a dibujar con la forma nueva, en vez de estirar
 * la imagen: así el texto y los dibujitos no se deforman.
 */
import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import { generateIdFromFile } from "@excalidraw/excalidraw/data/blob";
import { newElementWith } from "@excalidraw/element";

import type { ExcalidrawElement } from "@excalidraw/element/types";
import type {
  AppState,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types";

import { svgToBase64DataUrl } from "../content/latex/latexSvg";

import { BACKGROUND_SIZE, buildBackgroundSvg } from "./backgrounds";
import { buildStickerSvg, stickerSize } from "./stickers";

import type { BackgroundPattern } from "./backgrounds";
import type { StickerSpec } from "./stickers";

export type Decor =
  | { kind: "sticker"; spec: StickerSpec }
  | { kind: "background"; pattern: BackgroundPattern; palette: string };

/** Medidas del dibujo para un elemento de `width` × `height`: nunca más chico que el original. */
export const designSize = (
  natural: { width: number; height: number },
  width: number,
  height: number,
) => {
  const k = Math.min(width / natural.width, height / natural.height);
  // tope para que una tira finísima no genere miles de dibujitos
  return {
    width: Math.min(4000, Math.round(width / k)),
    height: Math.min(4000, Math.round(height / k)),
  };
};

const drawDecor = (decor: Decor, width: number, height: number) =>
  decor.kind === "sticker"
    ? buildStickerSvg(
        decor.spec,
        designSize(stickerSize(decor.spec.design), width, height),
      )
    : buildBackgroundSvg(
        decor.pattern,
        decor.palette,
        designSize(BACKGROUND_SIZE, width, height),
      );

const pending = new Set<string>();

export const redrawResizedDecor = (
  api: ExcalidrawImperativeAPI,
  elements: readonly ExcalidrawElement[],
  appState: AppState,
) => {
  if (appState.isResizing) {
    return;
  }
  for (const element of elements) {
    const decor = element.customData?.tuwDecor as
      | (Decor & { ratio: number })
      | undefined;
    if (
      !decor ||
      element.isDeleted ||
      element.type !== "image" ||
      !element.width ||
      !element.height ||
      Math.abs(element.width / element.height / decor.ratio - 1) < 0.01 ||
      pending.has(element.id)
    ) {
      continue;
    }
    pending.add(element.id);
    const { id, width, height } = element;
    const dataURL = svgToBase64DataUrl(drawDecor(decor, width, height));
    generateIdFromFile(
      new File([dataURL], "decor.svg", { type: "image/svg+xml" }),
    )
      .then((fileId) => {
        api.addFiles([
          {
            id: fileId,
            mimeType: "image/svg+xml",
            dataURL: dataURL as any,
            created: Date.now(),
          },
        ]);
        api.updateScene({
          elements: api.getSceneElementsIncludingDeleted().map((e) =>
            e.id === id && e.type === "image"
              ? newElementWith(e, {
                  fileId,
                  customData: {
                    ...e.customData,
                    tuwDecor: { ...decor, ratio: width / height },
                  },
                })
              : e,
          ),
          captureUpdate: CaptureUpdateAction.NEVER,
        });
      })
      .finally(() => pending.delete(id));
  }
};
