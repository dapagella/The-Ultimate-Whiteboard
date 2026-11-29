import { describe, expect, it } from "vitest";

import {
  MIN_ZOOM,
  ZOOM_LOW_STEPS,
  formatZoomPercent,
  getZoomInValue,
  getZoomOutValue,
} from "@excalidraw/common";

describe("zoom con puntos intermedios", () => {
  it("de 100 % a 10 % baja de a 10 %", () => {
    expect(getZoomOutValue(1)).toBeCloseTo(0.9);
    expect(getZoomOutValue(0.2)).toBeCloseTo(0.1);
    expect(getZoomOutValue(0.15)).toBeCloseTo(0.1);
  });

  it("entre 10 % y 0,5 % hay al menos 3 puntos intermedios", () => {
    const between = ZOOM_LOW_STEPS.filter((s) => s < 0.1 && s > MIN_ZOOM);
    expect(between.length).toBeGreaterThanOrEqual(3);
  });

  it("al alejar pasa por todos los puntos hasta el mínimo y ahí se queda", () => {
    const seen: number[] = [];
    let z = 0.1;
    for (let i = 0; i < 12; i++) {
      z = getZoomOutValue(z);
      seen.push(z);
    }
    expect(seen.slice(0, 6)).toEqual([0.07, 0.05, 0.03, 0.02, 0.01, 0.005]);
    expect(seen[seen.length - 1]).toBe(MIN_ZOOM);
  });

  it("al acercar vuelve por los mismos puntos", () => {
    let z = MIN_ZOOM;
    const seen: number[] = [];
    for (let i = 0; i < 7; i++) {
      z = getZoomInValue(z);
      seen.push(z);
    }
    expect(seen.slice(0, 6)).toEqual([0.01, 0.02, 0.03, 0.05, 0.07, 0.1]);
    expect(getZoomInValue(0.1)).toBeCloseTo(0.2);
  });

  it("el porcentaje muestra decimales solo por debajo del 10 %", () => {
    expect(formatZoomPercent(1)).toBe("100");
    expect(formatZoomPercent(0.1)).toBe("10");
    expect(formatZoomPercent(0.07)).toBe("7");
    expect(formatZoomPercent(0.005)).toBe("0.5");
  });
});
