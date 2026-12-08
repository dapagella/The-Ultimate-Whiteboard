/**
 * TUW: dibujitos y diseños para las notas adhesivas (y para los stickers y fondos de Decorar).
 * Cada dibujito es un path en un cuadro de 24×24.
 */
const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

export const MOTIFS = {
  flower:
    circle(12, 6, 4) +
    circle(18, 10.5, 4) +
    circle(15.5, 17.5, 4) +
    circle(8.5, 17.5, 4) +
    circle(6, 10.5, 4) +
    circle(12, 12.5, 4),
  heart:
    "M12 21C4 15 2 10 4.5 6.5C7 3.5 11 4.5 12 7.5C13 4.5 17 3.5 19.5 6.5C22 10 20 15 12 21Z",
  star: "M12 2L15 9L22 9.5L16.5 14L18.5 21L12 17L5.5 21L7.5 14L2 9.5L9 9Z",
  moon: "M15 3A9.5 9.5 0 1 0 21 17A8 8 0 0 1 15 3Z",
  cloud: "M7 18A4.5 4.5 0 0 1 7 9A6 6 0 0 1 18 10A4 4 0 0 1 17 18Z",
  leaf: "M4 20C4 9 11 4 21 3C21 14 14 21 4 20Z",
  sparkle:
    "M12 1C13 8 16 11 23 12C16 13 13 16 12 23C11 16 8 13 1 12C8 11 11 8 12 1Z",
  butterfly:
    "M12 12C9 2 1 3 3 9C4 12 8 12 12 12C7 13 4 15 6 19C8 22 11 18 12 12C13 18 16 22 18 19C20 15 17 13 12 12C16 12 20 12 21 9C23 3 15 2 12 12Z",
  paw: `${
    circle(6, 10, 2.6) +
    circle(10, 6, 2.6) +
    circle(15, 6, 2.6) +
    circle(19, 10, 2.6)
  }M12.5 11C17 11 20 18 16.5 19.5C15 20 14 19 12.5 19C11 19 10 20 8.5 19.5C5 18 8 11 12.5 11Z`,
  dot: circle(12, 12, 5),
} as const;

export type Motif = keyof typeof MOTIFS;

export type NoteDesign = {
  id: string;
  label: string;
  /** color de la nota */
  background: string;
  /** color de los dibujitos */
  accent: string;
  motif: Motif;
  layout: "corners" | "border" | "scatter";
};

const design = (
  id: string,
  label: string,
  background: string,
  accent: string,
  motif: Motif,
  layout: NoteDesign["layout"],
): NoteDesign => ({ id, label, background, accent, motif, layout });

export const NOTE_DESIGNS: readonly NoteDesign[] = [
  design("flores", "Flores", "#ffe3ec", "#f06595", "flower", "corners"),
  design("jardin", "Jardín", "#ebfbee", "#51cf66", "leaf", "border"),
  design("corazones", "Corazones", "#fff0f6", "#ff6b9d", "heart", "scatter"),
  design("estrellas", "Estrellas", "#fff9db", "#fab005", "star", "corners"),
  design("noche", "Luna", "#e5dbff", "#7950f2", "moon", "scatter"),
  design("cielo", "Nubes", "#d0ebff", "#ffffff", "cloud", "border"),
  design("brillos", "Brillos", "#f3d9fa", "#be4bdb", "sparkle", "corners"),
  design(
    "mariposas",
    "Mariposas",
    "#e3fafc",
    "#15aabf",
    "butterfly",
    "corners",
  ),
  design("huellas", "Huellitas", "#fff4e6", "#d9a066", "paw", "scatter"),
  design("lunares", "Lunares", "#ffc9c9", "#ffffff", "dot", "scatter"),
  design("margaritas", "Margaritas", "#d3f9d8", "#ffffff", "flower", "scatter"),
  design("amor", "Marco de amor", "#ffffff", "#e64980", "heart", "border"),
];

export const getNoteDesign = (id: unknown) =>
  NOTE_DESIGNS.find((d) => d.id === id);

export type MotifSpot = { x: number; y: number; size: number; alpha: number };

/** Dónde va cada dibujito en una nota de `width` × `height` (sin tapar el texto del medio). */
export const getNoteSpots = (
  layout: NoteDesign["layout"],
  width: number,
  height: number,
): MotifSpot[] => {
  const unit = Math.min(width, height) / 100;
  const spot = (x: number, y: number, size: number, alpha = 1) => ({
    x,
    y,
    size: size * unit,
    alpha,
  });
  if (layout === "corners") {
    return [
      spot(10 * unit, 10 * unit, 18),
      spot(27 * unit, 7 * unit, 10, 0.7),
      // abajo a la izquierda: a la derecha va la fecha de la nota
      spot(11 * unit, height - 11 * unit, 20),
      spot(29 * unit, height - 8 * unit, 10, 0.7),
    ];
  }
  if (layout === "border") {
    const spots: MotifSpot[] = [];
    const step = 18 * unit;
    for (let x = 9 * unit; x < width - 4 * unit; x += step) {
      spots.push(spot(x, 8 * unit, 11), spot(x, height - 8 * unit, 11));
    }
    for (let y = 26 * unit; y < height - 18 * unit; y += step) {
      spots.push(spot(8 * unit, y, 11), spot(width - 8 * unit, y, 11));
    }
    return spots;
  }
  const spots: MotifSpot[] = [];
  const step = 24 * unit;
  for (let row = 0, y = 12 * unit; y < height - 6 * unit; row++, y += step) {
    for (let x = (row % 2 ? 24 : 12) * unit; x < width - 6 * unit; x += step) {
      spots.push(spot(x, y, 12, 0.4));
    }
  }
  return spots;
};
