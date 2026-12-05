/**
 * Pinceles de sellos (modo Tablet): al dibujar, el trazo se convierte en una hilera de flores,
 * corazones, estrellas… a lo largo de lo que dibujaste. Lógica PURA.
 */

export type StampBrush = { id: string; label: string; glyph: string };

export const STAMP_BRUSHES: StampBrush[] = [
  { id: "flower", label: "Flores", glyph: "🌸" },
  { id: "daisy", label: "Margaritas", glyph: "🌼" },
  { id: "heart", label: "Corazones", glyph: "💗" },
  { id: "star", label: "Estrellas", glyph: "⭐" },
  { id: "sparkle", label: "Brillitos", glyph: "✨" },
  { id: "leaf", label: "Hojas", glyph: "🍃" },
  { id: "butterfly", label: "Mariposas", glyph: "🦋" },
  { id: "cloud", label: "Nubes", glyph: "☁️" },
  { id: "dot", label: "Puntitos", glyph: "●" },
];

export const MIN_STAMP_SIZE = 14;
export const MAX_STAMP_SIZE = 64;
export const DEFAULT_STAMP_SIZE = 26;

export const clampStampSize = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.min(MAX_STAMP_SIZE, Math.max(MIN_STAMP_SIZE, Math.round(v)))
    : DEFAULT_STAMP_SIZE;

export type Pt = { x: number; y: number };

/** Tope por trazo: un garabato enorme no debe llenar la hoja de miles de elementos. */
export const MAX_STAMPS_PER_STROKE = 120;

/**
 * Puntos equiespaciados (cada `spacing`) a lo largo de la línea que une `points`.
 * Siempre incluye el primero; un trazo de un solo toque da un solo sello.
 */
export const stampPositions = (
  points: readonly Pt[],
  spacing: number,
): Pt[] => {
  if (points.length === 0 || spacing <= 0) {
    return [];
  }
  const out: Pt[] = [points[0]];
  let carry = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    let at = spacing - carry;
    while (at <= seg) {
      const t = at / seg;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      if (out.length >= MAX_STAMPS_PER_STROKE) {
        return out;
      }
      at += spacing;
    }
    carry = seg - (at - spacing);
  }
  return out;
};
