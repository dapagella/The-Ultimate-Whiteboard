import type { InkLines } from "../../../desktop/src/api";

export type Stroke = {
  x: number;
  y: number;
  points: readonly (readonly number[])[];
};

/** Alto con el que cada renglón llega al reconocedor, sin importar el zoom con que se escribió. */
const LINE_HEIGHT = 60;

/** Agrupa los trazos en renglones (de arriba abajo), respetando el orden en que se escribieron. */
export const toInkLines = (
  strokes: readonly Stroke[],
): { lines: InkLines; lineHeight: number } => {
  const boxes = strokes.map((s, index) => {
    const points = s.points.map((p) => [s.x + p[0], s.y + p[1]]);
    const ys = points.map((p) => p[1]);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    return { index, points, top, bottom, mid: (top + bottom) / 2 };
  });
  const heights = boxes.map((b) => b.bottom - b.top).sort((a, b) => a - b);
  // percentil alto: los puntos y tildes son muchos y bajitos
  const typical = heights[Math.floor(heights.length * 0.75)] || 1;

  const rows: { top: number; bottom: number; items: typeof boxes }[] = [];
  const isBig = (b: typeof boxes[number]) => b.bottom - b.top >= typical * 0.5;
  for (const b of boxes.filter(isBig).sort((a, z) => a.mid - z.mid)) {
    const row = rows[rows.length - 1];
    if (row && b.mid < row.bottom) {
      row.items.push(b);
      row.top = Math.min(row.top, b.top);
      row.bottom = Math.max(row.bottom, b.bottom);
    } else {
      rows.push({ top: b.top, bottom: b.bottom, items: [b] });
    }
  }
  // puntos, tildes y rayitas van al renglón más cercano
  const distance = (y: number, r: typeof rows[number]) =>
    Math.max(r.top - y, y - r.bottom, 0);
  for (const b of boxes.filter((x) => !isBig(x))) {
    if (!rows.length) {
      rows.push({ top: b.top, bottom: b.bottom, items: [] });
    }
    rows
      .reduce((a, r) => (distance(b.mid, r) < distance(b.mid, a) ? r : a))
      .items.push(b);
  }

  const lineHeight =
    rows.reduce((sum, r) => sum + (r.bottom - r.top), 0) / (rows.length || 1);
  const scale = LINE_HEIGHT / (lineHeight || 1);
  const left = Math.min(...boxes.flatMap((b) => b.points.map((p) => p[0])));
  return {
    lineHeight,
    lines: rows.map((r) =>
      r.items
        .sort((a, z) => a.index - z.index)
        .map((b) =>
          b.points.map((p) => [
            Math.round((p[0] - left) * scale * 10) / 10,
            Math.round((p[1] - r.top) * scale * 10) / 10,
          ]),
        ),
    ),
  };
};
