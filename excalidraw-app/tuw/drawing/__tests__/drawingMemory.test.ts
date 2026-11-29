import { describe, expect, it } from "vitest";

import {
  PERSISTED_KEYS,
  colorForTool,
  hasOwnColor,
  normalizeSaved,
  pickPersisted,
  stepColorMemory,
} from "../drawingMemory";

import type { ColorMemory } from "../drawingMemory";

const start = (tool: string, color: string, rainbow = false): ColorMemory => ({
  byTool: {},
  lastTool: tool,
  lastColor: color,
  lastRainbow: rainbow,
});

describe("stepColorMemory (color por modo)", () => {
  it("el lápiz sigue en blanco aunque el cuadrado se ponga rojo", () => {
    // el lápiz arranca en blanco (ajuste restaurado: nunca se tocó a mano)
    let s = stepColorMemory(start("freedraw", "#ffffff"), {
      tool: "rectangle",
      color: "#ffffff",
      rainbow: false,
    });
    expect(s.apply).toBeNull(); // el cuadrado hereda el blanco la primera vez
    s = stepColorMemory(s.memory, {
      tool: "rectangle",
      color: "#ff0000",
      rainbow: false,
    });
    s = stepColorMemory(s.memory, {
      tool: "freedraw",
      color: "#ff0000",
      rainbow: false,
    });
    expect(s.apply).toEqual({ color: "#ffffff", rainbow: false });
    s = stepColorMemory(s.memory, {
      tool: "rectangle",
      color: "#ffffff",
      rainbow: false,
    });
    expect(s.apply).toEqual({ color: "#ff0000", rainbow: false });
  });

  it("pasar por la goma o la selección no cambia el color del lápiz", () => {
    let s = stepColorMemory(start("freedraw", "#ffffff"), {
      tool: "eraser",
      color: "#ffffff",
      rainbow: false,
    });
    s = stepColorMemory(s.memory, {
      tool: "freedraw",
      color: "#ffffff",
      rainbow: false,
    });
    expect(s.apply).toBeNull();
    expect(s.memory.byTool.freedraw).toEqual({
      color: "#ffffff",
      rainbow: false,
    });
  });

  it("elegir un color común apaga el arcoíris", () => {
    const s = stepColorMemory(start("freedraw", "#ffffff", true), {
      tool: "freedraw",
      color: "#ff0000",
      rainbow: true,
    });
    expect(s.clearRainbow).toBe(true);
    expect(s.memory.byTool.freedraw).toEqual({
      color: "#ff0000",
      rainbow: false,
    });
  });

  it("el arcoíris es del lápiz y se conserva al volver", () => {
    let s = stepColorMemory(start("freedraw", "#ffffff", true), {
      tool: "rectangle",
      color: "#ffffff",
      rainbow: true,
    });
    s = stepColorMemory(s.memory, {
      tool: "freedraw",
      color: "#ffffff",
      rainbow: true,
    });
    expect(s.apply).toBeNull();
    expect(s.memory.byTool.freedraw.rainbow).toBe(true);
  });

  it("apagar el arcoíris eligiendo el mismo color también queda guardado", () => {
    // el color no cambia, solo el arcoíris (se apagó después de elegir el color)
    let s = stepColorMemory(start("freedraw", "#ffffff", true), {
      tool: "freedraw",
      color: "#ffffff",
      rainbow: false,
    });
    expect(s.memory.byTool.freedraw).toEqual({
      color: "#ffffff",
      rainbow: false,
    });
    s = stepColorMemory(s.memory, {
      tool: "eraser",
      color: "#ffffff",
      rainbow: false,
    });
    s = stepColorMemory(s.memory, {
      tool: "freedraw",
      color: "#ffffff",
      rainbow: false,
    });
    expect(s.apply).toBeNull();
  });
});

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
