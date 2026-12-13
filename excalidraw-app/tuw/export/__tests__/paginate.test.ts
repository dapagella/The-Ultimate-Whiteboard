import { describe, expect, it } from "vitest";

import { paginate } from "../paginate";

import type { Box } from "../paginate";

const line = (x: number, y: number): Box => [x, y, x + 100, y + 20];

describe("dividir la hoja en páginas", () => {
  it("corta en blanco, sin partir ni perder ningún trazo", () => {
    const boxes: Box[] = [];
    for (let i = 0; i < 100; i++) {
      // ejercicios de 10 renglones separados por un hueco grande
      boxes.push(line(0, i * 30 + Math.floor(i / 10) * 200));
    }
    const pages = paginate(boxes, 1.41);
    expect(pages.length).toBeGreaterThan(1);
    for (const [, y1, , y2] of boxes) {
      expect(
        pages.filter((p) => y1 >= p.y && y2 <= p.y + p.height),
      ).toHaveLength(1);
    }
    // cada corte cae entre ejercicios (cada uno mide 290)
    for (const p of pages) {
      expect(p.y % 500).toBe(0);
    }
  });

  it("zonas lejanas van en columnas aparte y un dibujo gigante queda entero", () => {
    const pages = paginate([line(0, 0), line(0, 30), line(9000, 0)], 1.41);
    expect(pages.map((p) => p.x)).toEqual([0, 9000]);
    const [big] = paginate([[0, 0, 100, 90000]], 1.41);
    expect(big.height).toBe(90000);
  });
});
