import { useEffect } from "react";

import { useAtom } from "../../app-jotai";
import { appModeAtom } from "../mode/modeState";

/** Un toque rápido con tres dedos a la vez dura menos que esto (ms) y casi no se mueve (px). */
const TAP_MS = 350;
const TAP_MOVE_PX = 30;

/**
 * Gestos de la tablet: tocar con tres dedos a la vez = deshacer (dos dedos mover y hacer zoom ya lo hace el editor).
 */
export const TouchGestures = () => {
  const [mode] = useAtom(appModeAtom);

  useEffect(() => {
    if (mode !== "tablet") {
      return;
    }
    const fingers = new Map<number, { x: number; y: number }>();
    let start = 0;
    let three = false;
    let moved = false;

    const down = (e: PointerEvent) => {
      if (e.pointerType !== "touch") {
        return;
      }
      if (fingers.size === 0) {
        start = performance.now();
        three = false;
        moved = false;
      }
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size === 3) {
        three = true;
      }
    };
    const move = (e: PointerEvent) => {
      const f = fingers.get(e.pointerId);
      if (f && Math.hypot(e.clientX - f.x, e.clientY - f.y) > TAP_MOVE_PX) {
        moved = true;
      }
    };
    const up = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId) || fingers.size > 0) {
        return;
      }
      if (three && !moved && performance.now() - start < TAP_MS) {
        document.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "z",
            code: "KeyZ",
            ctrlKey: true,
            bubbles: true,
          }),
        );
      }
      three = false;
    };

    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", up, true);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
    };
  }, [mode]);

  return null;
};
