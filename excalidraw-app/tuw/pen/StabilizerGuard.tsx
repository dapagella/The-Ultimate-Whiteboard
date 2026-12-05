import { useExcalidrawAPI } from "@excalidraw/excalidraw";
import { useEffect } from "react";

import { appJotaiStore } from "../../app-jotai";

import { smoothPoint } from "./penInput";
import { penSettingsAtom } from "./penState";

const ON_CANVAS = "canvas.interactive";
const SELF = Symbol("tuw-stabilized");

const clone = (e: PointerEvent, type: string, x: number, y: number) => {
  const copy = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    clientX: x,
    clientY: y,
    screenX: e.screenX,
    screenY: e.screenY,
    pointerId: e.pointerId,
    pointerType: e.pointerType,
    isPrimary: e.isPrimary,
    pressure: e.pressure,
    tiltX: e.tiltX,
    tiltY: e.tiltY,
    width: e.width,
    height: e.height,
    button: e.button,
    buttons: e.buttons,
    ctrlKey: e.ctrlKey,
    shiftKey: e.shiftKey,
    altKey: e.altKey,
    metaKey: e.metaKey,
  });
  (copy as any)[SELF] = true;
  return copy;
};

/**
 * Estabilizador de trazo: mientras se dibuja a mano alzada, reemplaza cada punto por uno suavizado.
 * Escucha en captura y reenvía el movimiento corregido; al soltar, termina exactamente donde está el lápiz.
 */
export const StabilizerGuard = () => {
  const api = useExcalidrawAPI();

  useEffect(() => {
    if (!api) {
      return;
    }
    let drawing: { id: number; x: number; y: number } | null = null;

    const onPointer = (ev: Event) => {
      const e = ev as PointerEvent;
      if ((e as any)[SELF]) {
        return;
      }
      const settings = appJotaiStore.get(penSettingsAtom);
      const onCanvas = !!(e.target as HTMLElement | null)?.closest?.(ON_CANVAS);

      if (e.type === "pointerdown") {
        drawing =
          settings.stabilizer &&
          onCanvas &&
          e.button === 0 &&
          api.getAppState().activeTool.type === "freedraw"
            ? { id: e.pointerId, x: e.clientX, y: e.clientY }
            : null;
        return;
      }
      if (!drawing || drawing.id !== e.pointerId) {
        return;
      }
      if (e.type === "pointermove") {
        const p = smoothPoint(
          drawing,
          { x: e.clientX, y: e.clientY },
          settings.stabilizerLevel,
        );
        drawing.x = p.x;
        drawing.y = p.y;
        e.stopImmediatePropagation();
        (e.target as EventTarget).dispatchEvent(
          clone(e, "pointermove", p.x, p.y),
        );
      } else if (e.type === "pointerup" || e.type === "pointercancel") {
        // el trazo termina donde levantaste el lápiz, no atrasado
        (e.target as EventTarget).dispatchEvent(
          clone(e, "pointermove", e.clientX, e.clientY),
        );
        drawing = null;
      }
    };

    const types = [
      "pointerdown",
      "pointermove",
      "pointerup",
      "pointercancel",
    ] as const;
    types.forEach((t) => window.addEventListener(t, onPointer, true));
    return () =>
      types.forEach((t) => window.removeEventListener(t, onPointer, true));
  }, [api]);

  return null;
};
