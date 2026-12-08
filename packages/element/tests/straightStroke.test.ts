import { pointFrom, type LocalPoint } from "@excalidraw/math";

import { isStraightStroke, stretchStraightStroke } from "../src/straightStroke";

const p = (x: number, y: number) => pointFrom<LocalPoint>(x, y);

describe("trazos rectos", () => {
  it("reconoce rectas y no curvas", () => {
    expect(isStraightStroke([p(0, 0), p(50, 1), p(100, 2)])).toBe(true);
    expect(isStraightStroke([p(0, 0), p(50, 40), p(100, 0)])).toBe(false);
  });

  it("alargar no tuerce ni cambia el grosor", () => {
    const el = { x: 10, y: 20, angle: 0, points: [p(0, 0), p(100, 0)] } as any;
    // el control "ne" arrastrado en diagonal: solo cuenta lo que avanza sobre la recta
    const next = stretchStraightStroke(el, "ne", 160, -30);
    expect(next.points[1][0]).toBeCloseTo(150);
    expect(next.points[1][1]).toBeCloseTo(0);
    // desde la izquierda se mueve el otro extremo
    expect(stretchStraightStroke(el, "w", -10, 20).x).toBeCloseTo(-10);
  });
});
