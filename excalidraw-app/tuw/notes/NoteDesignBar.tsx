import { CaptureUpdateAction, useExcalidrawAPI } from "@excalidraw/excalidraw";
import { useUIAppState } from "@excalidraw/excalidraw/context/ui-appState";
import {
  MOTIFS,
  NOTE_DESIGNS,
  getNoteDesign,
  newElementWith,
} from "@excalidraw/element";
import { useEffect, useState } from "react";

import type { NoteDesign } from "@excalidraw/element";
import type { ExcalidrawElement } from "@excalidraw/element/types";

import "../strokes/strokes.scss";

const KEY = "tuw.noteDesign";

const withDesign = (element: ExcalidrawElement, design?: NoteDesign) => ({
  backgroundColor: design?.background ?? element.backgroundColor,
  customData: {
    ...element.customData,
    tuw: { ...element.customData?.tuw, note: design?.id },
  },
});

/** Diseños para las notas adhesivas: se ve con la herramienta de nota o con una nota elegida. */
export const NoteDesignBar = () => {
  const api = useExcalidrawAPI();
  const appState = useUIAppState();
  const [current, setCurrent] = useState(() => localStorage.getItem(KEY));

  // las notas nuevas salen con el diseño elegido
  useEffect(() => {
    const design = getNoteDesign(current);
    if (!api || !design) {
      return;
    }
    return api.onChange((elements, state) => {
      const editing = state.editingTextElement;
      const note =
        state.newElement ??
        (editing && !editing.originalText
          ? elements.find((el) => el.id === editing.containerId)
          : null);
      if (note?.type === "stickynote" && !note.customData?.tuw?.note) {
        api.mutateElement(note, withDesign(note, design));
      }
    });
  }, [api, current]);

  if (!api) {
    return null;
  }
  const selected = api
    .getSceneElements()
    .filter(
      (el) => el.type === "stickynote" && appState.selectedElementIds[el.id],
    );
  if (appState.activeTool.type !== "stickynote" && !selected.length) {
    return null;
  }
  const active = selected.length ? selected[0].customData?.tuw?.note : current;

  const choose = (design?: NoteDesign) => {
    setCurrent(design?.id ?? null);
    localStorage.setItem(KEY, design?.id ?? "");
    const ids = new Set(selected.map((el) => el.id));
    if (ids.size) {
      api.updateScene({
        elements: api
          .getSceneElementsIncludingDeleted()
          .map((el) =>
            ids.has(el.id) ? newElementWith(el, withDesign(el, design)) : el,
          ),
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    }
  };

  return (
    <div className="tuw-strokes" role="toolbar" aria-label="Diseño de la nota">
      {[undefined, ...NOTE_DESIGNS].map((d) => (
        <button
          key={d?.id ?? "none"}
          className={`tuw-strokes__btn${
            (active ?? "") === (d?.id ?? "") ? " is-on" : ""
          }`}
          onClick={() => choose(d)}
        >
          <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
            <rect
              x="1"
              y="1"
              width="32"
              height="32"
              rx="3"
              fill={d?.background ?? "#fff3bf"}
              stroke="#0002"
            />
            {d && (
              <path
                d={MOTIFS[d.motif]}
                fill={d.accent}
                transform="translate(5 5)"
              />
            )}
          </svg>
          <span>{d?.label ?? "Lisa"}</span>
        </button>
      ))}
    </div>
  );
};
