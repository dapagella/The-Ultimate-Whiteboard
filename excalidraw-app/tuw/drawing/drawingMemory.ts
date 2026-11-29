/**
 * Memoria de los ajustes de dibujo (color, grosor, presión, preset…) entre sesiones, y color
 * separado por modo de dibujo (lápiz, rectángulo, círculo…). Lógica PURA, sin React ni editor.
 */
import { normalizeTuwStroke } from "@excalidraw/excalidraw/scene/tuwStroke";

import type { TuwStroke } from "@excalidraw/excalidraw/scene/tuwStroke";

/** Ajustes del editor que se guardan en esta PC (no dentro de las hojas). */
export const PERSISTED_KEYS = [
  "currentItemStrokeColor",
  "currentItemBackgroundColor",
  "currentItemFillStyle",
  "currentItemStrokeWidthKey",
  "currentItemStrokeStyle",
  "currentItemRoughness",
  "currentItemStrokeVariability",
  "currentItemOpacity",
  "currentItemRoundness",
  "currentItemFontFamily",
  "currentItemFontSize",
  "currentItemTextAlign",
] as const;

/** Modos de dibujo que recuerdan su propio color. */
export const COLOR_TOOLS: readonly string[] = [
  "freedraw",
  "line",
  "arrow",
  "rectangle",
  "diamond",
  "ellipse",
  "text",
];

export type ToolColor = { color: string; rainbow: boolean };
export type ColorByTool = Record<string, ToolColor>;

export type SavedDrawing = {
  settings: Record<string, unknown>;
  tuwStroke: TuwStroke;
  byTool: ColorByTool;
};

const COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export const hasOwnColor = (tool: string) => COLOR_TOOLS.includes(tool);

export const pickPersisted = (state: Record<string, unknown>) =>
  Object.fromEntries(PERSISTED_KEYS.map((k) => [k, state[k]]));

/** Valida lo leído del almacenamiento (puede venir roto o de otra versión). */
export const normalizeSaved = (raw: unknown): SavedDrawing | null => {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const r = raw as Record<string, unknown>;
  const settings: Record<string, unknown> = {};
  const src = (
    r.settings && typeof r.settings === "object" ? r.settings : {}
  ) as Record<string, unknown>;
  for (const k of PERSISTED_KEYS) {
    if (src[k] !== undefined && src[k] !== null) {
      settings[k] = src[k];
    }
  }
  for (const k of ["currentItemStrokeColor", "currentItemBackgroundColor"]) {
    if (typeof settings[k] === "string" && !COLOR.test(settings[k] as string)) {
      delete settings[k];
    }
  }
  const byTool: ColorByTool = {};
  if (r.byTool && typeof r.byTool === "object") {
    for (const [tool, v] of Object.entries(r.byTool as Record<string, any>)) {
      if (
        hasOwnColor(tool) &&
        typeof v?.color === "string" &&
        COLOR.test(v.color)
      ) {
        byTool[tool] = { color: v.color, rainbow: v.rainbow === true };
      }
    }
  }
  return { settings, tuwStroke: normalizeTuwStroke(r.tuwStroke), byTool };
};

/**
 * Al cambiar de modo de dibujo: el color que corresponde al modo nuevo.
 * Si todavía no tiene uno propio, hereda el actual (y queda guardado como suyo).
 */
export const colorForTool = (
  byTool: ColorByTool,
  tool: string,
  current: ToolColor,
): ToolColor => byTool[tool] ?? current;

// --- seguimiento del color por modo de dibujo -------------------------------------------------

export type ColorMemory = {
  byTool: ColorByTool;
  lastTool: string | null;
  lastColor: string;
  lastRainbow: boolean;
};

export type ColorStep = {
  memory: ColorMemory;
  /** Color a poner en el editor (cambió el modo y el nuevo modo tiene el suyo). */
  apply: ToolColor | null;
  /** Se eligió un color común mientras estaba el arcoíris: hay que apagarlo. */
  clearRainbow: boolean;
};

/**
 * Un paso por cada cambio del editor. Recuerda el color de cada modo de dibujo: al salir de un modo se
 * guarda SU color, y al entrar a otro vuelve el que tenía (o hereda el actual si es la primera vez).
 */
export const stepColorMemory = (
  prev: ColorMemory,
  now: { tool: string; color: string; rainbow: boolean },
): ColorStep => {
  const byTool: ColorByTool = { ...prev.byTool };
  const current: ToolColor = { color: now.color, rainbow: now.rainbow };
  let apply: ToolColor | null = null;
  let clearRainbow = false;
  let { lastColor, lastRainbow } = prev;

  if (now.tool !== prev.lastTool) {
    if (prev.lastTool && hasOwnColor(prev.lastTool)) {
      byTool[prev.lastTool] = {
        color: prev.lastColor,
        rainbow: prev.lastRainbow,
      };
    }
    if (hasOwnColor(now.tool)) {
      const next = colorForTool(byTool, now.tool, current);
      byTool[now.tool] = next;
      if (next.color !== now.color || next.rainbow !== now.rainbow) {
        apply = next;
      }
      lastColor = next.color;
      lastRainbow = next.rainbow;
    } else {
      lastColor = now.color;
      lastRainbow = now.rainbow;
    }
  } else if (now.color !== lastColor || now.rainbow !== lastRainbow) {
    if (now.color !== lastColor && now.rainbow && hasOwnColor(now.tool)) {
      clearRainbow = true;
      byTool[now.tool] = { color: now.color, rainbow: false };
      lastRainbow = false;
    } else {
      if (hasOwnColor(now.tool)) {
        byTool[now.tool] = current;
      }
      lastRainbow = now.rainbow;
    }
    lastColor = now.color;
  }

  return {
    memory: { byTool, lastTool: now.tool, lastColor, lastRainbow },
    apply,
    clearRainbow,
  };
};
