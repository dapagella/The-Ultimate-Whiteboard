/** Fondos decorados para pegar detrás de los apuntes: un papel de color con dibujos o formas. */
import { MOTIFS } from "@excalidraw/element";

import type { Motif } from "@excalidraw/element";

import { paletteById } from "./stickers";

export type BackgroundPattern =
  | Motif
  | "stripes"
  | "gingham"
  | "grid"
  | "waves"
  | "lined"
  | "frame";

export const BACKGROUND_PATTERNS: { id: BackgroundPattern; label: string }[] = [
  { id: "flower", label: "Flores" },
  { id: "heart", label: "Corazones" },
  { id: "star", label: "Estrellas" },
  { id: "sparkle", label: "Brillitos" },
  { id: "butterfly", label: "Mariposas" },
  { id: "cloud", label: "Nubes" },
  { id: "moon", label: "Lunas" },
  { id: "leaf", label: "Hojitas" },
  { id: "paw", label: "Huellitas" },
  { id: "dot", label: "Lunares" },
  { id: "gingham", label: "Cuadrillé" },
  { id: "stripes", label: "Rayas" },
  { id: "grid", label: "Cuadrícula" },
  { id: "lined", label: "Renglones" },
  { id: "waves", label: "Ondas" },
  { id: "frame", label: "Marco floral" },
];

export const BACKGROUND_SIZE = { width: 800, height: 1000 };

const motif = (d: string, x: number, y: number, size: number, extra = "") =>
  `<path d="${d}" transform="translate(${x - size / 2} ${y - size / 2}) scale(${
    size / 24
  })"${extra}/>`;

export const buildBackgroundSvg = (
  pattern: BackgroundPattern,
  palette: string,
  size = BACKGROUND_SIZE,
): string => {
  const { width: w, height: h } = size;
  const p = paletteById(palette);
  const range = (n: number) =>
    Array.from({ length: Math.max(0, Math.ceil(n)) }, (_, i) => i);
  let body = "";
  if (pattern === "stripes") {
    body = range(w / 80)
      .map((i) => `<rect x="${i * 80}" width="36" height="${h}"/>`)
      .join("");
    body = `<g opacity=".25">${body}</g>`;
  } else if (pattern === "gingham") {
    body =
      range(w / 80)
        .map((i) => `<rect x="${i * 80}" width="40" height="${h}"/>`)
        .join("") +
      range(h / 80 + 1)
        .map((i) => `<rect y="${i * 80}" width="${w}" height="40"/>`)
        .join("");
    body = `<g opacity=".18">${body}</g>`;
  } else if (pattern === "grid" || pattern === "lined") {
    body =
      range(h / 40)
        .map((i) => `<path d="M0 ${40 + i * 40}H${w}"/>`)
        .join("") +
      (pattern === "grid"
        ? range(w / 40)
            .map((i) => `<path d="M${40 + i * 40} 0V${h}"/>`)
            .join("")
        : `<path d="M70 0V${h}" stroke-width="4"/>`);
    body = `<g stroke="${p.stroke}" stroke-opacity=".35" stroke-width="2">${body}</g>`;
  } else if (pattern === "waves") {
    body = range(h / 60)
      .map(
        (i) =>
          `<path d="M0 ${40 + i * 60}q25 -22 50 0${" t50 0".repeat(
            Math.ceil(w / 50),
          )}"/>`,
      )
      .join("");
    body = `<g fill="none" stroke="${p.stroke}" stroke-opacity=".35" stroke-width="6">${body}</g>`;
  } else if (pattern === "frame") {
    const around = [
      ...range(w / 80).flatMap((i) => [
        [40 + i * 80, 36],
        [40 + i * 80, h - 36],
      ]),
      ...range(Math.round((h - 164) / 76)).flatMap((i) => [
        [36, 118 + i * 76],
        [w - 36, 118 + i * 76],
      ]),
    ];
    body = `${around
      .map(([x, y], i) =>
        motif(MOTIFS[i % 3 ? "flower" : "leaf"], x, y, i % 3 ? 52 : 40),
      )
      .join("")}<rect x="68" y="68" width="${w - 136}" height="${
      h - 136
    }" rx="26" fill="#fff"/>`;
  } else {
    body = range(h / 112)
      .flatMap((row) =>
        range(w / 136).map((col) =>
          motif(
            MOTIFS[pattern],
            60 + col * 136 + (row % 2) * 68,
            50 + row * 112,
            (row + col) % 3 ? 58 : 82,
            ` opacity="${(row + col) % 2 ? 0.55 : 0.3}"`,
          ),
        ),
      )
      .join("");
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<rect width="${w}" height="${h}" rx="28" fill="${p.fill}"/>` +
    `<g fill="${p.stroke}">${body}</g></svg>`
  );
};
