/** Reparte la hoja en páginas cortando solo por huecos en blanco (lógica pura, en unidades de la hoja). */

/** [x1, y1, x2, y2] de cada trazo o figura. */
export type Box = readonly [number, number, number, number];
export type Region = {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Ancho que representa la página (≥ width): fija el tamaño de la letra. */
  pageWidth: number;
};

type Span = [number, number];

/** Une los intervalos que se pisan: entre dos resultados siempre hay blanco. */
const merge = (spans: Span[]): Span[] => {
  const out: Span[] = [];
  for (const [a, b] of spans.sort((p, q) => p[0] - q[0])) {
    const last = out[out.length - 1];
    if (last && a <= last[1]) {
      last[1] = Math.max(last[1], b);
    } else {
      out.push([a, b]);
    }
  }
  return out;
};

/**
 * Junta bloques en tramos de hasta `max`. Si no entra todo, corta en el hueco más
 * grande de la parte baja del tramo (así no separa un ejercicio por la mitad).
 * Un bloque más grande que `max` queda entero: nunca se corta un trazo.
 */
const cut = (blocks: Span[], max: number): Span[] => {
  const out: Span[] = [];
  let i = 0;
  while (i < blocks.length) {
    const start = blocks[i][0];
    let last = i;
    while (last + 1 < blocks.length && blocks[last + 1][1] - start <= max) {
      last++;
    }
    let end = last;
    if (last + 1 < blocks.length) {
      let best = 0;
      for (let k = i; k <= last; k++) {
        const gap = blocks[k + 1][0] - blocks[k][1];
        if (blocks[k][1] - start >= max / 2 && gap >= best) {
          best = gap;
          end = k;
        }
      }
    }
    out.push([start, blocks[end][1]]);
    i = end + 1;
  }
  return out;
};

/** Páginas en orden de lectura: columna por columna, de arriba hacia abajo. */
export const paginate = (boxes: Box[], ratio: number): Region[] => {
  if (!boxes.length) {
    return [];
  }
  // el alto típico de un trazo da la escala de la letra, sea cual sea el zoom con que se escribió
  const heights = boxes.map((b) => b[3] - b[1]).sort((a, b) => a - b);
  const unit = Math.max(1, heights[Math.floor(heights.length / 2)]);
  const columns = cut(merge(boxes.map((b) => [b[0], b[2]])), unit * 80);

  return columns.flatMap(([x1, x2]) => {
    const inside = boxes.filter((b) => b[0] <= x2 && b[2] >= x1);
    const pageWidth = Math.max(x2 - x1, unit * 40);
    return cut(merge(inside.map((b) => [b[1], b[3]])), pageWidth * ratio).map(
      ([y1, y2]) => ({
        x: x1,
        y: y1,
        width: x2 - x1,
        height: y2 - y1,
        pageWidth,
      }),
    );
  });
};
