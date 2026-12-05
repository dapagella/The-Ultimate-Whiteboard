import { appJotaiStore, atom } from "../../app-jotai";
import { penSettingsAtom, savePenSettings } from "../pen/penState";

export type AppMode = "pc" | "tablet";

const KEY = "tuw.mode";

const load = (): AppMode | null => {
  try {
    const v = localStorage.getItem(KEY);
    return v === "pc" || v === "tablet" ? v : null;
  } catch {
    return null;
  }
};

/** Modo elegido al instalar (null = todavía no eligió). Se guarda en este equipo. */
export const appModeAtom = atom<AppMode | null>(load());

/** Se abre desde el menú para cambiar de modo. */
export const modeChooserOpenAtom = atom(false);

/** Una pantalla táctil o Android: el modo Tablet viene sugerido. */
export const looksLikeTablet = (): boolean =>
  typeof navigator !== "undefined" &&
  (/Android/i.test(navigator.userAgent) ||
    (typeof matchMedia === "function" &&
      matchMedia("(pointer: coarse)").matches &&
      !matchMedia("(pointer: fine)").matches));

export const chooseMode = (mode: AppMode) => {
  appJotaiStore.set(appModeAtom, mode);
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    // sin almacenamiento: vale solo hasta cerrar la app
  }
  if (mode === "tablet") {
    // en la tablet la palma nunca debe escribir
    const pen = appJotaiStore.get(penSettingsAtom);
    savePenSettings({ ...pen, rejectPalm: true });
  }
};
