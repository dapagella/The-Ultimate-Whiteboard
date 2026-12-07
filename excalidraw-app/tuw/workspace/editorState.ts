/**
 * Lo que NO va dentro del archivo de la hoja (color, herramienta, grosor, panel abierto… y dónde
 * quedó mirando cada hoja): se recuerda en este equipo para volver exactamente igual.
 */
import {
  cleanAppStateForExport,
  clearAppStateForLocalStorage,
} from "@excalidraw/excalidraw/appState";

import type { AppState } from "@excalidraw/excalidraw/types";

const STATE_KEY = "tuw.editorState";
const VIEWS_KEY = "tuw.sheetViews";

type View = Pick<AppState, "scrollX" | "scrollY" | "zoom">;

const read = (key: string): any => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? {};
  } catch {
    return {};
  }
};

let latest: AppState | null = null;
let views: Record<string, View> | null = null;
let timer: number | undefined;

export const flushEditorState = () => {
  window.clearTimeout(timer);
  timer = undefined;
  if (!latest) {
    return;
  }
  const own: Record<string, unknown> = clearAppStateForLocalStorage(latest);
  // fondo, cuadrícula… mandan los del archivo de cada hoja
  for (const key of Object.keys(cleanAppStateForExport(latest))) {
    delete own[key];
  }
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(own));
    localStorage.setItem(VIEWS_KEY, JSON.stringify(views));
  } catch {
    // sin almacenamiento
  }
};

export const rememberEditorState = (
  path: string | null,
  appState: AppState,
) => {
  latest = appState;
  views ??= read(VIEWS_KEY) as Record<string, View>;
  if (path) {
    // shortcut: por ruta; una hoja renombrada o movida vuelve a mostrarse entera hasta que la muevas
    const { scrollX, scrollY, zoom } = appState;
    views[path] = { scrollX, scrollY, zoom };
  }
  // como mucho una escritura cada 300 ms, aunque estés arrastrando la hoja
  timer ??= window.setTimeout(flushEditorState, 300);
};

export const loadEditorState = (): Partial<AppState> => read(STATE_KEY);

export const loadView = (path: string | null | undefined): View | null =>
  (path && (views ?? read(VIEWS_KEY))[path]) || null;

window.addEventListener("pagehide", flushEditorState);
document.addEventListener("visibilitychange", flushEditorState);
