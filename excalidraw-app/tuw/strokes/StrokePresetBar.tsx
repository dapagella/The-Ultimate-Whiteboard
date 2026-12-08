import { CaptureUpdateAction, useExcalidrawAPI } from "@excalidraw/excalidraw";
import { useUIAppState } from "@excalidraw/excalidraw/context/ui-appState";
import { DEFAULT_TUW_STROKE } from "@excalidraw/excalidraw/scene/tuwStroke";
import { useEffect, useRef, useState } from "react";

import {
  HIGHLIGHT_THEMES,
  MAX_CUSTOM_PRESETS,
  addCustomPreset,
  allPresets,
  changedValues,
  currentValues,
  loadBuiltinPresets,
  loadCustomPresets,
  presetFromCurrent,
  presetToAppState,
  removeCustomPreset,
  saveBuiltinPresets,
  saveCustomPresets,
  updatePreset,
} from "./presets";

import "./strokes.scss";

import type { PresetValues, StrokePreset } from "./presets";

/** Muestra cómo se verá el trazo del preset (grosor, opacidad y color). */
const Sample = ({ preset }: { preset: StrokePreset }) => (
  <svg width="40" height="20" viewBox="0 0 40 20" aria-hidden="true">
    <path
      d="M3 14 C 10 2, 16 18, 22 8 S 33 6, 37 10"
      fill="none"
      stroke={preset.color}
      strokeOpacity={preset.opacity / 100}
      strokeWidth={Math.max(1, Math.min(12, preset.strokeWidth * 2.2))}
      strokeLinecap="round"
      style={
        preset.blendMode === "multiply"
          ? { mixBlendMode: "multiply" }
          : undefined
      }
    />
  </svg>
);

export const StrokePresetBar = () => {
  const api = useExcalidrawAPI();
  const appState = useUIAppState();
  const [custom, setCustom] = useState<StrokePreset[]>(loadCustomPresets);
  const [naming, setNaming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [builtins, setBuiltins] = useState(loadBuiltinPresets);
  const seen = useRef<{ id: string; values: PresetValues } | null>(null);

  // lo que cambies con un preset elegido queda guardado en ese preset
  useEffect(() => {
    const id = appState.tuwStroke?.preset;
    if (appState.activeTool.type !== "freedraw" || !id) {
      seen.current = null;
      return;
    }
    const values = currentValues(appState);
    const before = seen.current;
    seen.current = { id, values };
    if (before?.id !== id) {
      return;
    }
    const changes = changedValues(before.values, values);
    if (!Object.keys(changes).length) {
      return;
    }
    const apply = (list: StrokePreset[]) =>
      list.map((p) => (p.id === id ? updatePreset(p, changes) : p));
    if (custom.some((p) => p.id === id)) {
      saveCustomPresets(apply(custom));
      setCustom(apply(custom));
    } else if (builtins.some((p) => p.id === id)) {
      saveBuiltinPresets(apply(builtins));
      setBuiltins(apply(builtins));
    }
  }, [appState, custom, builtins]);

  if (!api || appState.activeTool.type !== "freedraw") {
    return null;
  }

  const active = appState.tuwStroke?.preset ?? null;
  const presets = allPresets(custom, builtins);

  const apply = (preset: StrokePreset) => {
    setMessage(null);
    api.updateScene({
      appState: presetToAppState(preset) as any,
      captureUpdate: CaptureUpdateAction.NEVER,
    });
  };

  const clear = () => {
    api.updateScene({
      appState: { tuwStroke: DEFAULT_TUW_STROKE } as any,
      captureUpdate: CaptureUpdateAction.NEVER,
    });
  };

  const saveCurrent = (name: string) => {
    setNaming(false);
    const state = api.getAppState();
    const values = currentValues(state);
    const preset = presetFromCurrent(name, {
      ...values,
      color: /^#[0-9a-f]{6}$/i.test(values.color) ? values.color : "#1e1e1e",
    });
    if (!preset) {
      setMessage("Escribí un nombre para el preset.");
      return;
    }
    const next = addCustomPreset(custom, preset);
    if (!next) {
      setMessage(
        custom.length >= MAX_CUSTOM_PRESETS
          ? `Ya tenés ${MAX_CUSTOM_PRESETS} presets propios.`
          : "Ya existe un preset con ese nombre.",
      );
      return;
    }
    saveCustomPresets(next);
    setCustom(next);
    apply(preset);
  };

  return (
    <div
      className="tuw-strokes"
      data-testid="tuw-strokes"
      role="toolbar"
      aria-label="Tipo de trazo"
    >
      {presets.map((p) => (
        <div key={p.id} className="tuw-strokes__item">
          <button
            className={`tuw-strokes__btn${active === p.id ? " is-on" : ""}`}
            data-testid={`tuw-stroke-${p.id}`}
            title={`${p.name} · ${p.opacity}%${
              p.blendMode === "multiply" ? " · multiplicar" : ""
            }`}
            aria-pressed={active === p.id}
            onClick={() => apply(p)}
          >
            <Sample preset={p} />
            <span>{p.name}</span>
          </button>
          {!p.builtin && (
            <button
              className="tuw-strokes__del"
              aria-label={`Eliminar ${p.name}`}
              title="Eliminar este preset"
              onClick={() => {
                const next = removeCustomPreset(custom, p.id);
                saveCustomPresets(next);
                setCustom(next);
                if (active === p.id) {
                  clear();
                }
              }}
            >
              ×
            </button>
          )}
        </div>
      ))}

      {naming ? (
        <input
          className="tuw-strokes__name"
          autoFocus
          maxLength={24}
          placeholder="Nombre…"
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") {
              saveCurrent(e.currentTarget.value);
            } else if (e.key === "Escape") {
              setNaming(false);
            }
          }}
          onBlur={() => setNaming(false)}
        />
      ) : (
        <button
          className="tuw-strokes__btn tuw-strokes__add"
          title="Guardar el trazo actual como preset"
          onClick={() => setNaming(true)}
        >
          ＋<span>Guardar</span>
        </button>
      )}
      {active && (
        <button
          className="tuw-strokes__btn tuw-strokes__none"
          onClick={clear}
          title="Volver al trazo normal"
        >
          <span>Sin preset</span>
        </button>
      )}
      {appState.tuwStroke?.blendMode === "multiply" && (
        <div className="tuw-strokes__themes" role="group" aria-label="Tema">
          <span>Tema</span>
          {[null, ...HIGHLIGHT_THEMES].map((theme) => (
            <button
              key={theme?.name ?? "none"}
              className={`tuw-strokes__theme${
                appState.tuwStroke?.ink === theme?.ink ? " is-on" : ""
              }`}
              title={
                theme ? `Tema ${theme.name}` : "Sin tema (no pinta la letra)"
              }
              aria-label={theme ? `Tema ${theme.name}` : "Sin tema"}
              style={
                theme
                  ? { background: theme.color, color: theme.ink }
                  : undefined
              }
              onClick={() => {
                const { ink: _, ...stroke } = api.getAppState().tuwStroke;
                api.updateScene({
                  appState: {
                    // con tema va al 100 %: el pastel ya es suave
                    currentItemStrokeColor: theme?.color ?? "#ffd43b",
                    currentItemOpacity: theme ? 100 : 40,
                    tuwStroke: theme ? { ...stroke, ink: theme.ink } : stroke,
                  } as any,
                  captureUpdate: CaptureUpdateAction.NEVER,
                });
              }}
            >
              {theme ? "A" : "✕"}
            </button>
          ))}
        </div>
      )}
      {message && (
        <div className="tuw-strokes__msg" role="status">
          {message}
        </div>
      )}
    </div>
  );
};
