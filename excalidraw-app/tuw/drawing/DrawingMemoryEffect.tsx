import { useExcalidrawAPI } from "@excalidraw/excalidraw";
import { useEffect } from "react";

import {
  normalizeSaved,
  pickPersisted,
  stepColorMemory,
} from "./drawingMemory";

import type { ColorMemory, SavedDrawing } from "./drawingMemory";

const KEY = "tuw.drawing.v1";

const load = (): SavedDrawing | null => {
  try {
    return normalizeSaved(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return null;
  }
};

/**
 * - Guarda los ajustes de dibujo al cerrar la app y los restaura al abrirla.
 * - Cada modo de dibujo (lápiz, rectángulo…) recuerda su propio color.
 * - Si elegís un color común, el modo arcoíris se apaga.
 */
export const DrawingMemory = () => {
  const api = useExcalidrawAPI();

  useEffect(() => {
    if (!api) {
      return;
    }
    const saved = load();
    let memory: ColorMemory | null = null;
    let saveTimer = 0;

    const persist = () => {
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        if (!memory) {
          return;
        }
        const s = api.getAppState();
        try {
          localStorage.setItem(
            KEY,
            JSON.stringify({
              settings: pickPersisted(s as any),
              tuwStroke: s.tuwStroke,
              byTool: memory.byTool,
            }),
          );
        } catch {
          // sin almacenamiento: vale solo para esta sesión
        }
      }, 300);
    };

    const off = api.onChange((_els, state) => {
      if (state.isLoading) {
        return;
      }
      const tool = state.activeTool.type;

      if (!memory) {
        // primera vez: se restauran los ajustes guardados
        let color = state.currentItemStrokeColor;
        let rainbow = !!state.tuwStroke?.rainbow;
        if (saved) {
          const own = saved.byTool[tool];
          color =
            own?.color ??
            (saved.settings.currentItemStrokeColor as string | undefined) ??
            color;
          rainbow = own ? own.rainbow : saved.tuwStroke.rainbow;
          api.updateScene({
            appState: {
              ...saved.settings,
              currentItemStrokeColor: color,
              tuwStroke: { ...saved.tuwStroke, rainbow },
            } as any,
          });
        }
        memory = {
          byTool: { ...(saved?.byTool ?? {}) },
          lastTool: tool,
          lastColor: color,
          lastRainbow: rainbow,
        };
        return;
      }

      const step = stepColorMemory(memory, {
        tool,
        color: state.currentItemStrokeColor,
        rainbow: !!state.tuwStroke?.rainbow,
      });
      memory = step.memory;
      if (step.apply) {
        api.updateScene({
          appState: {
            currentItemStrokeColor: step.apply.color,
            tuwStroke: { ...state.tuwStroke, rainbow: step.apply.rainbow },
          } as any,
        });
      } else if (step.clearRainbow) {
        api.updateScene({
          appState: {
            tuwStroke: { ...state.tuwStroke, rainbow: false },
          } as any,
        });
      }
      persist();
    });

    return () => {
      off?.();
      window.clearTimeout(saveTimer);
    };
  }, [api]);

  return null;
};
