/**
 * Stickers con texto para decorar apuntes (modo Tablet). Cada sticker es un SVG chico y prolijo:
 * un diseño (forma) + una paleta de colores + lo que escribas. Lógica PURA, sin React.
 */

import { MOTIFS } from "@excalidraw/element";

import type { Motif } from "@excalidraw/element";

export type StickerDesign =
  | "banner"
  | "cloud"
  | "heart"
  | "star"
  | "tag"
  | "bubble"
  | "scallop"
  | "flower"
  | "postit"
  | "wave"
  | "circle"
  | "ticket"
  | "washi"
  | "frame";

export const STICKER_DESIGNS: { id: StickerDesign; label: string }[] = [
  { id: "banner", label: "Cinta" },
  { id: "cloud", label: "Nube" },
  { id: "heart", label: "Corazón" },
  { id: "star", label: "Estrella" },
  { id: "tag", label: "Etiqueta" },
  { id: "bubble", label: "Globo" },
  { id: "scallop", label: "Sello" },
  { id: "flower", label: "Flor" },
  { id: "postit", label: "Post-it" },
  { id: "wave", label: "Ondas" },
  { id: "circle", label: "Círculo" },
  { id: "ticket", label: "Ticket" },
  { id: "washi", label: "Cinta washi" },
  { id: "frame", label: "Cartel" },
];

export type StickerPalette = {
  id: string;
  label: string;
  fill: string;
  stroke: string;
  text: string;
};

export const STICKER_PALETTES: StickerPalette[] = [
  {
    id: "rosa",
    label: "Rosa",
    fill: "#ffd6e7",
    stroke: "#e64980",
    text: "#a61e4d",
  },
  {
    id: "durazno",
    label: "Durazno",
    fill: "#ffe0cc",
    stroke: "#f76707",
    text: "#a64500",
  },
  {
    id: "limon",
    label: "Limón",
    fill: "#fff3bf",
    stroke: "#f59f00",
    text: "#8a5a00",
  },
  {
    id: "menta",
    label: "Menta",
    fill: "#c3fae8",
    stroke: "#12b886",
    text: "#087f5b",
  },
  {
    id: "celeste",
    label: "Celeste",
    fill: "#d0ebff",
    stroke: "#339af0",
    text: "#1864ab",
  },
  {
    id: "lila",
    label: "Lila",
    fill: "#e5dbff",
    stroke: "#7950f2",
    text: "#5f3dc4",
  },
  {
    id: "coral",
    label: "Coral",
    fill: "#ffc9c9",
    stroke: "#fa5252",
    text: "#c92a2a",
  },
  {
    id: "crema",
    label: "Crema",
    fill: "#f8f0e3",
    stroke: "#a68a64",
    text: "#6b5330",
  },
  ...(
    [
      ["chicle", "Chicle", "#fcc2d7", "#d6336c", "#82123b"],
      ["cielo", "Cielo", "#a5d8ff", "#1c7ed6", "#0b3d6e"],
      ["bosque", "Bosque", "#b2f2bb", "#2f9e44", "#14532d"],
      ["uva", "Uva", "#d0bfff", "#6741d9", "#2e1a73"],
      ["sol", "Sol", "#ffec99", "#f08c00", "#7a4300"],
      ["nude", "Nude", "#f2ddd0", "#b5835a", "#5f3f29"],
      ["noche", "Noche", "#364fc7", "#91a7ff", "#ffffff"],
      ["blanco", "Blanco", "#ffffff", "#495057", "#212529"],
    ] as const
  ).map(([id, label, fill, stroke, text]) => ({
    id,
    label,
    fill,
    stroke,
    text,
  })),
];

export const STICKER_PHRASES = [
  "Importante",
  "Examen",
  "Tarea",
  "Recordar",
  "¡Ojo!",
  "Idea",
  "Repasar",
  "Resumen",
  "Definición",
  "Fórmula",
  "Ejemplo",
  "Pendiente",
];

export const MAX_STICKER_TEXT = 24;

export type StickerSpec = {
  design: StickerDesign;
  palette: string;
  text: string;
  /** dibujito en las esquinas */
  motif?: Motif;
};

/** Tamaño natural de cada diseño (ancho × alto). */
export const stickerSize = (design: StickerDesign) =>
  design === "banner" ||
  design === "tag" ||
  design === "postit" ||
  design === "wave" ||
  design === "ticket" ||
  design === "washi" ||
  design === "frame"
    ? { width: 240, height: 120 }
    : design === "bubble"
    ? { width: 240, height: 150 }
    : { width: 180, height: 180 };

const escapeXml = (s: string) =>
  s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const normalizeStickerText = (raw: string) =>
  raw.replace(/\s+/g, " ").trim().slice(0, MAX_STICKER_TEXT);

export const paletteById = (id: string) =>
  STICKER_PALETTES.find((p) => p.id === id) ?? STICKER_PALETTES[0];

/** Piezas de la forma (se dibujan dos veces: primero el borde, después el relleno). */
const shapeParts = (design: StickerDesign, w: number, h: number): string => {
  switch (design) {
    case "banner":
      return `<path d="M12 24H${w - 12}L${w - 30} ${h / 2}L${w - 12} ${
        h - 24
      }H12L30 ${h / 2}Z"/>`;
    case "cloud":
      return `<circle cx="62" cy="104" r="40"/><circle cx="100" cy="72" r="46"/><circle cx="140" cy="104" r="38"/><rect x="62" y="100" width="78" height="44"/>`;
    case "heart":
      return `<path d="M90 160C22 112 14 62 46 40C68 26 86 38 90 52C94 38 112 26 134 40C166 62 158 112 90 160Z"/>`;
    case "star":
      return `<polygon points="90,14 111,63 164,67 124,102 136,154 90,126 44,154 56,102 16,67 69,63"/>`;
    case "tag":
      return `<path d="M14 20H${w - 56}L${w - 14} ${h / 2}L${w - 56} ${
        h - 20
      }H14Z"/>`;
    case "bubble":
      return `<rect x="12" y="12" width="${w - 24}" height="${
        h - 46
      }" rx="30"/><polygon points="50,${h - 38} 44,${h - 8} 86,${h - 36}"/>`;
    case "scallop":
      return `${Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return `<circle cx="${90 + Math.cos(a) * 66}" cy="${
          90 + Math.sin(a) * 66
        }" r="20"/>`;
      }).join("")}<circle cx="90" cy="90" r="66"/>`;
    case "flower":
      return `${Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return `<circle cx="${90 + Math.cos(a) * 52}" cy="${
          90 + Math.sin(a) * 52
        }" r="32"/>`;
      }).join("")}<circle cx="90" cy="90" r="46"/>`;
    case "postit":
      return `<path d="M14 20H${w - 14}V${h - 40}L${w - 44} ${h - 12}H14Z"/>`;
    case "circle":
      return `<circle cx="90" cy="90" r="80"/>`;
    case "ticket":
      return `<path d="M14 16H${w - 14}V${h / 2 - 16}A16 16 0 0 0 ${w - 14} ${
        h / 2 + 16
      }V${h - 16}H14V${h / 2 + 16}A16 16 0 0 0 14 ${h / 2 - 16}Z"/>`;
    case "washi": {
      const y = (v: number) => (v * h) / 120;
      return `<path d="M16 ${y(26)}L${w - 16} ${y(20)}L${w - 26} ${y(40)}L${
        w - 12
      } ${y(56)}L${w - 26} ${y(74)}L${w - 16} ${y(96)}L16 ${y(102)}L28 ${y(
        82,
      )}L12 ${y(64)}L28 ${y(46)}Z"/>`;
    }
    case "frame":
      return `<rect x="10" y="10" width="${w - 20}" height="${
        h - 20
      }" rx="14"/>`;
    case "wave": {
      const n = Math.max(2, Math.round((w - 48) / 38));
      const step = (w - 48) / n;
      const top = Array.from(
        { length: n },
        (_, i) =>
          `Q${24 + (i + 0.5) * step} ${i % 2 ? 22 : 6} ${
            24 + (i + 1) * step
          } 14`,
      ).join("");
      const bottom = Array.from(
        { length: n },
        (_, i) =>
          `Q${w - 24 - (i + 0.5) * step} ${i % 2 ? h - 22 : h - 6} ${
            w - 24 - (i + 1) * step
          } ${h - 14}`,
      ).join("");
      return `<path d="M24 14${top}L${w - 14} ${h - 14}${bottom}Z"/>`;
    }
  }
};

/** Texto: se achica si es largo y se parte en dos renglones si tiene espacios. */
const textMarkup = (
  text: string,
  w: number,
  h: number,
  color: string,
  cy: number,
) => {
  const words = text.split(" ");
  const lines =
    text.length > 11 && words.length > 1
      ? [
          words.slice(0, Math.ceil(words.length / 2)).join(" "),
          words.slice(Math.ceil(words.length / 2)).join(" "),
        ]
      : [text];
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const size = Math.max(14, Math.min(34, ((w - 70) / longest) * 1.7));
  return lines
    .map(
      (l, i) =>
        `<text x="${w / 2}" y="${
          cy + (i - (lines.length - 1) / 2) * size * 1.15
        }" text-anchor="middle" dominant-baseline="central" font-family="'Segoe UI Semibold','Comic Sans MS','Trebuchet MS',sans-serif" font-weight="700" font-size="${size}" fill="${color}">${escapeXml(
          l,
        )}</text>`,
    )
    .join("");
};

export const buildStickerSvg = (
  spec: StickerSpec,
  size = stickerSize(spec.design),
): string => {
  const { width: w, height: h } = size;
  const natural = stickerSize(spec.design);
  // las formas redondas están dibujadas en 180 × 180: se estiran solo ellas, no el texto
  const round = natural.width === natural.height;
  const p = paletteById(spec.palette);
  const text = normalizeStickerText(spec.text) || "…";
  const shape = shapeParts(spec.design, w, h);
  const parts = round
    ? `<g transform="scale(${w / 180} ${h / 180})">${shape}</g>`
    : shape;
  const cy = spec.design === "bubble" ? (h - 34) / 2 + 12 : h / 2;
  const extras =
    spec.design === "postit"
      ? `<rect x="${w / 2 - 36}" y="2" width="72" height="22" rx="3" fill="${
          p.stroke
        }" fill-opacity=".35" transform="rotate(-3 ${w / 2} 13)"/>`
      : spec.design === "tag"
      ? `<circle cx="34" cy="${h / 2}" r="7" fill="#fff" stroke="${
          p.stroke
        }" stroke-width="3"/>`
      : spec.design === "frame"
      ? `<rect x="20" y="20" width="${w - 40}" height="${
          h - 40
        }" rx="8" fill="none" stroke="${
          p.stroke
        }" stroke-width="3" stroke-dasharray="8 6"/>`
      : "";
  const corners = spec.motif
    ? [
        [24, 22, 34],
        [w - 24, h - 22, 34],
        [w - 26, 20, 20],
      ]
        .map(
          ([x, y, size]) =>
            `<path d="${MOTIFS[spec.motif!]}" fill="${
              p.stroke
            }" stroke="#fff" stroke-width="1.5" transform="translate(${
              x - size / 2
            } ${y - size / 2}) scale(${size / 24})"/>`,
        )
        .join("")
    : "";
  return `${
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<g fill="${p.stroke}" stroke="${p.stroke}" stroke-width="10" stroke-linejoin="round">${parts}</g>` +
    `<g fill="${p.fill}">${parts}</g>`
  }${extras}${corners}${textMarkup(text, w, h, p.text, cy)}</svg>`;
};
