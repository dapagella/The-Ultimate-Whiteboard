import { describe, expect, it } from "vitest";

import {
  PERSISTED_KEYS,
  colorForTool,
  hasOwnColor,
  normalizeSaved,
  pickPersisted,
} from "../drawingMemory";

describe("normalizeSaved", () => {
  it("devuelve null si no hay nada utilizable", () => {
    expect(normalizeSaved(null)).toBeNull();
    expect(normalizeSaved("x")).toBeNull();
  });

  it("conserva ajustes válidos y descarta los rotos", () => {
    const s = normalizeSaved({
      settings: {
        currentItemStrokeColor: "#ff0000",
        currentItemBackgroundColor: "rojo",
        currentItemOpacity: 40,
        otraCosa: 1,
      },
      tuwStroke: { preset: "pen", rainbow: true },
      byTool: {
        freedraw: { color: "#ffffff", rainbow: true },
        rectangle: { color: "no", rainbow: false },
        selection: { color: "#000000" },
      },
    })!;
    expect(s.settings).toEqual({
      currentItemStrokeColor: "#ff0000",
      currentItemOpacity: 40,
    });
    expect(s.tuwStroke.preset).toBe("pen");
    expect(s.tuwStroke.rainbow).toBe(true);
    expect(s.byTool).toEqual({ freedraw: { color: "#ffffff", rainbow: true } });
  });
});

describe("color por modo de dibujo", () => {
  it("cada modo recuerda el suyo; el que no tiene hereda el actual", () => {
    const byTool = { freedraw: { color: "#ffffff", rainbow: false } };
    const current = { color: "#ff0000", rainbow: false };
    expect(colorForTool(byTool, "freedraw", current)).toEqual({
      color: "#ffffff",
      rainbow: false,
    });
    expect(colorForTool(byTool, "rectangle", current)).toEqual(current);
  });

  it("solo los modos que dibujan con color lo recuerdan", () => {
    expect(hasOwnColor("freedraw")).toBe(true);
    expect(hasOwnColor("selection")).toBe(false);
    expect(hasOwnColor("eraser")).toBe(false);
  });
});

describe("pickPersisted", () => {
  it("toma solo los ajustes guardables", () => {
    const state: Record<string, unknown> = { zoom: 1, scrollX: 3 };
    PERSISTED_KEYS.forEach((k) => (state[k] = 1));
    expect(Object.keys(pickPersisted(state)).sort()).toEqual(
      [...PERSISTED_KEYS].sort(),
    );
  });
});
