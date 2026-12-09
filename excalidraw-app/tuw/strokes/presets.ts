/**
 * Presets de trazo tipo LibreOffice Impress: lápiz, lapicera, fibra y resaltador,
 * más los que guarde cada persona. Lógica PURA (sin React).
 */
import { FREEDRAW_STROKE_WIDTH } from "@excalidraw/common";
import {
  MAX_TUW_STROKE_WIDTH,
  MIN_TUW_STROKE_WIDTH,
} from "@excalidraw/excalidraw/scene/tuwStroke";

import type { StrokeWidthKey } from "@excalidraw/common";
import type { TuwStroke } from "@excalidraw/excalidraw/scene/tuwStroke";

export type StrokePreset = {
  id: string;
  name: string;
  builtin: boolean;
  color: string;
  /** Grosor en la escala del trazo libre (0,5 fino · 1 medio · 2 grueso). */
  strokeWidth: number;
  /** Opacidad 0–100. */
  opacity: number;
  /** variable = el grosor sigue la presión del lápiz; constant = siempre igual. */
  variability: "variable" | "constant";
  blendMode: "normal" | "multiply";
  /** Relleno ("transparent" = sin fondo). Sin definir = no se toca. */
  backgroundColor?: string;
  rainbow?: boolean;
  /** Tema del resaltador: color fuerte para la letra resaltada. */
  ink?: string;
};

/** Temas del resaltador: fondo pastel y la letra de abajo en el mismo tono, más fuerte. */
export const HIGHLIGHT_THEMES = [
  { name: "Rosa", color: "#ffd0e2", ink: "#e64980" },
  { name: "Rojo", color: "#ffc9c9", ink: "#e03131" },
  { name: "Naranja", color: "#ffd8a8", ink: "#e8590c" },
  { name: "Amarillo", color: "#fff3a3", ink: "#a67c00" },
  { name: "Verde", color: "#c3f2cb", ink: "#2b8a3e" },
  { name: "Celeste", color: "#c5ecff", ink: "#1971c2" },
  { name: "Violeta", color: "#e5d4ff", ink: "#7048e8" },
] as const;

export const BUILTIN_PRESETS: readonly StrokePreset[] = [
  {
    id: "pencil",
    name: "Lápiz",
    builtin: true,
    color: "#495057", // grafito
    strokeWidth: 0.6,
    opacity: 85,
    variability: "variable",
    blendMode: "normal",
  },
  {
    id: "pen",
    name: "Lapicera",
    builtin: true,
    color: "#1e1e1e",
    strokeWidth: 1,
    opacity: 100,
    variability: "constant",
    blendMode: "normal",
  },
  {
    id: "marker",
    name: "Fibra",
    builtin: true,
    color: "#1e1e1e",
    strokeWidth: 2.4,
    opacity: 100,
    variability: "constant",
    blendMode: "normal",
  },
  {
    id: "highlighter",
    name: "Resaltador",
    builtin: true,
    color: "#ffd43b",
    strokeWidth: 9,
    opacity: 40,
    variability: "constant",
    blendMode: "multiply",
  },
];

export const MAX_CUSTOM_PRESETS = 12;
export const MAX_PRESET_NAME = 24;
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Cambios de estado del editor que aplica un preset. */
export type PresetAppStatePatch = {
  currentItemStrokeColor: string;
  currentItemOpacity: number;
  currentItemStrokeVariability: "variable" | "constant";
  currentItemBackgroundColor?: string;
  tuwStroke: TuwStroke;
};

export const presetToAppState = (
  preset: StrokePreset,
): PresetAppStatePatch => ({
  currentItemStrokeColor: preset.color,
  currentItemOpacity: preset.opacity,
  currentItemStrokeVariability: preset.variability,
  ...(preset.backgroundColor
    ? { currentItemBackgroundColor: preset.backgroundColor }
    : {}),
  tuwStroke: {
    preset: preset.id,
    strokeWidth: preset.strokeWidth,
    blendMode: preset.blendMode,
    rainbow: preset.rainbow === true,
    ...(preset.ink ? { ink: preset.ink } : {}),
  },
});

/** Valida un preset leído del almacenamiento (o null si no sirve). */
export const normalizePreset = (raw: unknown): StrokePreset | null => {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const v = raw as Record<string, unknown>;
  const name = typeof v.name === "string" ? v.name.trim() : "";
  if (
    typeof v.id !== "string" ||
    !/^custom-[\w-]{1,40}$/.test(v.id) ||
    !name ||
    typeof v.color !== "string" ||
    !HEX.test(v.color) ||
    typeof v.strokeWidth !== "number" ||
    !Number.isFinite(v.strokeWidth) ||
    typeof v.opacity !== "number" ||
    !Number.isFinite(v.opacity)
  ) {
    return null;
  }
  return {
    id: v.id,
    name: name.slice(0, MAX_PRESET_NAME),
    builtin: false,
    color: v.color,
    strokeWidth: Math.min(
      MAX_TUW_STROKE_WIDTH,
      Math.max(MIN_TUW_STROKE_WIDTH, v.strokeWidth),
    ),
    opacity: Math.min(100, Math.max(1, Math.round(v.opacity))),
    variability: v.variability === "variable" ? "variable" : "constant",
    blendMode: v.blendMode === "multiply" ? "multiply" : "normal",
    ...(typeof v.backgroundColor === "string" &&
    (v.backgroundColor === "transparent" || HEX.test(v.backgroundColor))
      ? { backgroundColor: v.backgroundColor }
      : {}),
    ...(v.rainbow === true ? { rainbow: true } : {}),
    ...(typeof v.ink === "string" && HEX.test(v.ink) ? { ink: v.ink } : {}),
  };
};

export const parseCustomPresets = (raw: unknown): StrokePreset[] => {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set<string>();
  const out: StrokePreset[] = [];
  for (const item of raw) {
    const p = normalizePreset(item);
    if (p && !seen.has(p.id)) {
      seen.add(p.id);
      out.push(p);
    }
  }
  return out.slice(0, MAX_CUSTOM_PRESETS);
};

export type PresetValues = Pick<
  StrokePreset,
  | "color"
  | "opacity"
  | "variability"
  | "strokeWidth"
  | "blendMode"
  | "backgroundColor"
  | "rainbow"
  | "ink"
>;

/** Lo que está puesto ahora en el editor, en el formato de un preset. */
export const currentValues = (state: {
  currentItemStrokeColor: string;
  currentItemBackgroundColor: string;
  currentItemOpacity: number;
  currentItemStrokeVariability: "variable" | "constant";
  currentItemStrokeWidthKey: StrokeWidthKey;
  tuwStroke?: TuwStroke;
}): PresetValues => ({
  color: state.currentItemStrokeColor,
  backgroundColor: state.currentItemBackgroundColor,
  opacity: state.currentItemOpacity,
  variability: state.currentItemStrokeVariability,
  strokeWidth:
    state.tuwStroke?.strokeWidth ??
    FREEDRAW_STROKE_WIDTH[state.currentItemStrokeWidthKey],
  blendMode: state.tuwStroke?.blendMode ?? "normal",
  rainbow: !!state.tuwStroke?.rainbow,
  ink: state.tuwStroke?.ink,
});

/** Solo lo que cambió: así un color elegido con otra herramienta no se cuela en el preset. */
export const changedValues = (
  before: PresetValues,
  after: PresetValues,
): Partial<PresetValues> =>
  Object.fromEntries(
    Object.entries(after).filter(
      ([key, value]) => before[key as keyof PresetValues] !== value,
    ),
  );

/** Guarda el cambio dentro del preset (si lo nuevo no es válido, queda como estaba). */
export const updatePreset = (
  preset: StrokePreset,
  changes: Partial<PresetValues>,
): StrokePreset => {
  const next = normalizePreset({ ...preset, ...changes, id: "custom-check" });
  return next
    ? { ...next, id: preset.id, name: preset.name, builtin: preset.builtin }
    : preset;
};

/** Arma un preset propio con lo que está activo ahora (color, opacidad, presión, grosor y mezcla). */
export const presetFromCurrent = (
  name: string,
  current: PresetValues,
  id = `custom-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`,
): StrokePreset | null =>
  normalizePreset({
    id,
    name,
    ...current,
  });

export const allPresets = (
  custom: readonly StrokePreset[],
  builtins: readonly StrokePreset[] = BUILTIN_PRESETS,
  order: readonly string[] = [],
): StrokePreset[] => {
  const rank = (p: StrokePreset) => {
    const i = order.indexOf(p.id);
    return i < 0 ? order.length : i;
  };
  // sort es estable: los que no tienen lugar guardado siguen en su orden de siempre
  return [...builtins, ...custom].sort((a, b) => rank(a) - rank(b));
};

/** Cambia de lugar un preset (−1 = hacia la izquierda, 1 = hacia la derecha). */
export const movePreset = (
  shown: readonly StrokePreset[],
  id: string,
  dir: -1 | 1,
): string[] => {
  const ids = shown.map((p) => p.id);
  const from = ids.indexOf(id);
  const to = from + dir;
  if (from < 0 || to < 0 || to >= ids.length) {
    return ids;
  }
  [ids[from], ids[to]] = [ids[to], ids[from]];
  return ids;
};

/** Le cambia el nombre a un preset propio (null si está vacío o ya existe). */
export const renameCustomPreset = (
  list: readonly StrokePreset[],
  id: string,
  name: string,
): StrokePreset[] | null => {
  const clean = name.trim().slice(0, MAX_PRESET_NAME);
  const taken = allPresets(list).some(
    (p) => p.id !== id && p.name.trim().toLowerCase() === clean.toLowerCase(),
  );
  return !clean || taken
    ? null
    : list.map((p) => (p.id === id ? { ...p, name: clean } : p));
};

const ORDER_KEY = "tuw-stroke-preset-order";

export const loadPresetOrder = (): string[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(ORDER_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

export const savePresetOrder = (ids: readonly string[]) => {
  try {
    localStorage.setItem(ORDER_KEY, JSON.stringify(ids));
  } catch {
    // sin almacenamiento
  }
};

export const findPreset = (
  id: string | null,
  custom: readonly StrokePreset[],
): StrokePreset | undefined =>
  id ? allPresets(custom).find((p) => p.id === id) : undefined;

// --- almacenamiento local (solo presets propios) -------------------------------------------
const STORAGE_KEY = "tuw-custom-stroke-presets";

export const loadCustomPresets = (): StrokePreset[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parseCustomPresets(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
};

export const saveCustomPresets = (
  presets: readonly StrokePreset[],
): boolean => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
    return true;
  } catch {
    return false;
  }
};

// --- los de fábrica también recuerdan tus cambios ------------------------------------------
const BUILTIN_KEY = "tuw-builtin-stroke-presets";

export const loadBuiltinPresets = (): StrokePreset[] => {
  let saved: Record<string, Partial<PresetValues>> = {};
  try {
    saved = JSON.parse(localStorage.getItem(BUILTIN_KEY) ?? "null") ?? {};
  } catch {
    // dañado: quedan los de fábrica
  }
  return BUILTIN_PRESETS.map((p) => updatePreset(p, saved[p.id] ?? {}));
};

export const saveBuiltinPresets = (presets: readonly StrokePreset[]) => {
  try {
    localStorage.setItem(
      BUILTIN_KEY,
      JSON.stringify(Object.fromEntries(presets.map((p) => [p.id, p]))),
    );
  } catch {
    // sin almacenamiento
  }
};

/** Agrega un preset propio (devuelve la lista nueva, o null si no cabe o el nombre ya existe). */
export const addCustomPreset = (
  list: readonly StrokePreset[],
  preset: StrokePreset,
): StrokePreset[] | null => {
  if (list.length >= MAX_CUSTOM_PRESETS) {
    return null;
  }
  const taken = new Set(
    allPresets(list).map((p) => p.name.trim().toLowerCase()),
  );
  if (taken.has(preset.name.trim().toLowerCase())) {
    return null;
  }
  return [...list, preset];
};

export const removeCustomPreset = (
  list: readonly StrokePreset[],
  id: string,
): StrokePreset[] => list.filter((p) => p.id !== id);
