import { useEffect } from "react";

import { useExcalidrawAPI } from "@excalidraw/excalidraw";

import { useAtom } from "../../app-jotai";

import {
  appModeAtom,
  chooseMode,
  looksLikeTablet,
  modeChooserOpenAtom,
} from "./modeState";

import "./mode.scss";

import type { AppMode } from "./modeState";

const CARDS: {
  mode: AppMode;
  title: string;
  icon: string;
  points: string[];
}[] = [
  {
    mode: "pc",
    title: "MODO PC",
    icon: "🖥️",
    points: [
      "Mouse, teclado y tableta gráfica (Wacom, XP-Pen)",
      "Barra de herramientas completa y personalizable",
      "Ejes, fórmulas, cuadrícula y exportar a PDF",
    ],
  },
  {
    mode: "tablet",
    title: "MODO TABLET",
    icon: "📱",
    points: [
      "Pensado para lápiz y dedos (Samsung S Pen)",
      "La palma apoyada nunca escribe",
      "Todo lo del modo PC + stickers, sellos y resaltadores lindos para decorar apuntes",
    ],
  },
];

/**
 * Elige el modo al abrir la app por primera vez (o cuando se pide desde el menú).
 * Qué cambia: el modo Tablet agrega el panel de decoración y ajusta el lápiz para la tablet.
 */
export const ModeChooser = () => {
  const [mode] = useAtom(appModeAtom);
  const [forced, setForced] = useAtom(modeChooserOpenAtom);
  const api = useExcalidrawAPI();

  useEffect(() => {
    document.body.classList.toggle("tuw-tablet", mode === "tablet");
  }, [mode]);

  // en tablet el dedo solo mueve y hace zoom; el lápiz dibuja
  useEffect(() => {
    if (!api || mode !== "tablet") {
      return;
    }
    const keep = (penMode: boolean) => {
      if (!penMode) {
        api.updateScene({
          appState: { penMode: true, penDetected: true } as any,
        });
      }
    };
    keep(api.getAppState().penMode);
    // la hoja guardada se carga después y podría traerlo apagado
    return api.onChange((_elements, state) => keep(state.penMode));
  }, [api, mode]);

  if (mode !== null && !forced) {
    return null;
  }
  const suggested: AppMode = looksLikeTablet() ? "tablet" : "pc";

  return (
    <div
      className="tuw-mode"
      role="dialog"
      aria-modal="true"
      aria-label="Elegir modo"
      data-testid="tuw-mode-chooser"
    >
      <div className="tuw-mode__box">
        <h1>¿Cómo vas a usar The Ultimate Whiteboard?</h1>
        <p>Podés cambiarlo cuando quieras desde el menú ☰.</p>
        <div className="tuw-mode__cards">
          {CARDS.map((c) => (
            <button
              key={c.mode}
              className={`tuw-mode__card${
                (mode ?? suggested) === c.mode ? " is-suggested" : ""
              }`}
              data-testid={`tuw-mode-${c.mode}`}
              onClick={() => {
                chooseMode(c.mode);
                setForced(false);
              }}
            >
              <span className="tuw-mode__icon">{c.icon}</span>
              <b>{c.title}</b>
              <ul>
                {c.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              {suggested === c.mode && mode === null && (
                <em>Recomendado para este equipo</em>
              )}
            </button>
          ))}
        </div>
        {mode !== null && (
          <button className="tuw-mode__close" onClick={() => setForced(false)}>
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
};
