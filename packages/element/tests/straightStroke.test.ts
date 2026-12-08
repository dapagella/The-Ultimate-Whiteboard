import { pointFrom, type LocalPoint } from "@excalidraw/math";

import { isStraightStroke, stretchStraightStroke } from "../src/straightStroke";

const p = (x: number, y: number) => pointFrom<LocalPoint>(x, y);

describe("trazos rectos", () => {
  it("reconoce rectas y no curvas", () => {
    expect(isStraightStroke([p(0, 0), p(50, 1), p(100, 2)])).toBe(true);
    expect(isStraightStroke([p(0, 0), p(50, 40), p(100, 0)])).toBe(false);
  });

  it("a lo largo alarga, de costado engorda, en diagonal las dos", () => {
    const el = {
      x: 10,
      y: 20,
      angle: 0,
      strokeWidth: 2,
      points: [p(0, 0), p(100, 0)],
    } as any;
    expect(stretchStraightStroke(el, "e", 160, 50).strokeWidth).toBe(2);
    const thicker = stretchStraightStroke(el, "s", 500, 28);
    expect(thicker.strokeWidth).toBeCloseTo(6);
    expect(thicker.points[1][0]).toBeCloseTo(100);
    expect(stretchStraightStroke(el, "n", 60, 12).strokeWidth).toBeCloseTo(6);
    const next = stretchStraightStroke(el, "ne", 160, 12);
    expect(next.strokeWidth).toBeCloseTo(6);
    expect(next.points[1][0]).toBeCloseTo(150);
    expect(next.points[1][1]).toBeCloseTo(0);
    // desde la izquierda se mueve el otro extremo
    expect(stretchStraightStroke(el, "w", -10, 20).x).toBeCloseTo(-10);
  });
});
