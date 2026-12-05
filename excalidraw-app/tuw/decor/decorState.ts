import { atom } from "../../app-jotai";

import { DEFAULT_STAMP_SIZE } from "./stamps";

/** Pincel de sellos activo (null = dibujo normal). */
export const stampBrushAtom = atom<{ glyph: string; size: number } | null>(
  null,
);

export const decorPanelOpenAtom = atom(false);

export const stampSizeAtom = atom(DEFAULT_STAMP_SIZE);
