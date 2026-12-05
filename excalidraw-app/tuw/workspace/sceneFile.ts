import { hashElementsVersion } from "@excalidraw/element";
import { cleanAppStateForExport } from "@excalidraw/excalidraw/appState";
import { serializeAsJSON } from "@excalidraw/excalidraw/data/json";
import {
  restoreAppState,
  restoreElements,
} from "@excalidraw/excalidraw/data/restore";

import type {
  AppState,
  BinaryFiles,
  ExcalidrawInitialDataState,
} from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/element/types";

/**
 * Huella barata de lo que se guarda en el archivo. Mover la hoja o hacer zoom no la cambia,
 * así no se arma el archivo entero (lento en hojas grandes) cuando no hay nada nuevo.
 */
export const sceneChangeKey = (
  elements: readonly ExcalidrawElement[],
  appState: Partial<AppState>,
  files: BinaryFiles,
): string => {
  let versions = 0;
  for (const el of elements) {
    versions += el.version;
  }
  return [
    elements.length,
    versions,
    hashElementsVersion(elements),
    Object.keys(files).join(","),
    JSON.stringify(cleanAppStateForExport(appState)),
  ].join("|");
};

/**
 * Escena → texto de un archivo `.excalidraw` estándar (con las imágenes embebidas
 * en `files`), compatible con excalidraw.com.
 */
export const serializeScene = (
  elements: readonly ExcalidrawElement[],
  appState: Partial<AppState>,
  files: BinaryFiles,
): string => serializeAsJSON(elements, appState, files, "local");

export class InvalidSceneError extends Error {
  constructor(message = "El archivo no es una hoja válida.") {
    super(message);
    this.name = "InvalidSceneError";
  }
}

/** Texto de un archivo `.excalidraw` → datos listos para el editor. */
export const parseScene = (content: string): ExcalidrawInitialDataState => {
  let data: any;
  try {
    data = JSON.parse(content);
  } catch {
    throw new InvalidSceneError();
  }
  if (
    !data ||
    typeof data !== "object" ||
    data.type !== "excalidraw" ||
    (data.elements && !Array.isArray(data.elements))
  ) {
    throw new InvalidSceneError();
  }
  return {
    elements: restoreElements(data.elements ?? [], null, {
      repairBindings: true,
      deleteInvisibleElements: true,
    }),
    appState: restoreAppState(data.appState, null),
    files:
      data.files && typeof data.files === "object"
        ? (data.files as BinaryFiles)
        : {},
  };
};
