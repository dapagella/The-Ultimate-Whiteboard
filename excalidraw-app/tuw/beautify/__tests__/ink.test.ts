import { describe, expect, it } from "vitest";

import { toInkLines } from "../ink";

const stroke = (x: number, y: number, height: number) => ({
  x,
  y,
  points: [
    [0, 0],
    [5, height],
  ],
});

describe("toInkLines", () => {
  it("separa renglones y manda cada punto de la i a su renglón", () => {
    const { lines, lineHeight } = toInkLines([
      stroke(0, 100, 40), // renglón 2
      stroke(0, 0, 40), // renglón 1
      stroke(20, 4, 36),
      stroke(20, 92, 2), // punto sobre el renglón 2
    ]);
    expect(lines.map((l) => l.length)).toEqual([2, 2]);
    expect(lineHeight).toBe(40);
    expect(lines[0][0][1][1]).toBe(60);
  });
});
