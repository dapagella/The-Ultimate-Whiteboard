import { useExcalidrawAPI } from "@excalidraw/excalidraw";
import { useEffect } from "react";

import {
  colorForTool,
  hasOwnColor,
  normalizeSaved,
  pickPersisted,
} from "./drawingMemory";

import type { ColorByTool, SavedDrawing } from "./drawingMemory";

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
 * - Si cambiás el color a mano, el modo arcoíris se apaga.
 */
export const DrawingMemory = () => {
  const api = useExcalidrawAPI();

  useEffect(() => {
    if (!api) {
      return;
    }
    const saved = load();
    const byTool: ColorByTool = { ...(saved?.byTool ?? {}) };
    let applied = false;
    let lastTool: string | null = null;
    let lastColor: string | null = null;
    let lastRainbow = false;
    let saveTimer = 0;

    const persist = () => {
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        const s = api.getAppState();
        try {
          localStorage.setItem(
            KEY,
            JSON.stringify({
              settings: pickPersisted(s as any),
              tuwStroke: s.tuwStroke,
              byTool,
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
      const color = state.currentItemStrokeColor;
      const rainbow = !!state.tuwStroke?.rainbow;

      if (!applied) {
        applied = true;
        if (saved) {
          api.updateScene({
            appState: {
              ...saved.settings,
              tuwStroke: saved.tuwStroke,
              ...(byTool[tool]
                ? {
                    currentItemStrokeColor: byTool[tool].color,
                    tuwStroke: {
                      ...saved.tuwStroke,
                      rainbow: byTool[tool].rainbow,
                    },
                  }
                : {}),
            } as any,
          });
        }
        lastTool = tool;
        lastColor =
          (saved?.settings.currentItemStrokeColor as string | null) ?? color;
        lastRainbow = saved?.tuwStroke.rainbow ?? rainbow;
        return;
      }

      if (tool !== lastTool) {
        // cambió el modo de dibujo: vuelve el color que tenía ese modo
        lastTool = tool;
        if (hasOwnColor(tool)) {
          const next = colorForTool(byTool, tool, { color, rainbow });
          byTool[tool] = next;
          if (next.color !== color || next.rainbow !== rainbow) {
            lastColor = next.color;
            lastRainbow = next.rainbow;
            api.updateScene({
              appState: {
                currentItemStrokeColor: next.color,
                tuwStroke: { ...state.tuwStroke, rainbow: next.rainbow },
              } as any,
            });
            persist();
            return;
          }
        }
      } else if (color !== lastColor || rainbow !== lastRainbow) {
        if (color !== lastColor && rainbow && hasOwnColor(tool)) {
          // eligió un color común: se apaga el arcoíris
          lastColor = color;
          lastRainbow = false;
          api.updateScene({
            appState: {
              tuwStroke: { ...state.tuwStroke, rainbow: false },
            } as any,
          });
          return;
        }
        if (hasOwnColor(tool)) {
          byTool[tool] = { color, rainbow };
        }
      }
      lastColor = color;
      lastRainbow = rainbow;
      persist();
    });

    return () => {
      off?.();
      window.clearTimeout(saveTimer);
    };
  }, [api]);

  return null;
};
