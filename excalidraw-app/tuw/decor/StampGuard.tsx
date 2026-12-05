import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
  useExcalidrawAPI,
} from "@excalidraw/excalidraw";
import { newElementWith } from "@excalidraw/element";
import { useEffect } from "react";

import { appJotaiStore } from "../../app-jotai";

import { stampBrushAtom } from "./decorState";
import { stampPositions } from "./stamps";

const ON_CANVAS = "canvas.interactive";

/**
 * Con un pincel de sellos activo, cuando soltás el lápiz el trazo se cambia por una hilera de sellos
 * (flores, corazones…) a lo largo de lo que dibujaste, todos agrupados para moverlos juntos.
 */
export const StampGuard = () => {
  const api = useExcalidrawAPI();

  useEffect(() => {
    if (!api) {
      return;
    }
    let known: Set<string> | null = null;

    const onDown = (e: PointerEvent) => {
      const brush = appJotaiStore.get(stampBrushAtom);
      const onCanvas = !!(e.target as HTMLElement | null)?.closest?.(ON_CANVAS);
      known =
        brush && onCanvas && api.getAppState().activeTool.type === "freedraw"
          ? new Set(api.getSceneElementsIncludingDeleted().map((el) => el.id))
          : null;
    };

    const onUp = () => {
      const brush = appJotaiStore.get(stampBrushAtom);
      const before = known;
      known = null;
      if (!brush || !before) {
        return;
      }
      window.setTimeout(() => {
        const all = api.getSceneElementsIncludingDeleted();
        const stroke = [...all]
          .reverse()
          .find(
            (el) =>
              el.type === "freedraw" && !before.has(el.id) && !el.isDeleted,
          );
        if (!stroke || stroke.type !== "freedraw") {
          return;
        }
        const pts = stroke.points.map(([x, y]) => ({
          x: stroke.x + x,
          y: stroke.y + y,
        }));
        const spots = stampPositions(pts, brush.size * 1.15);
        const color = api.getAppState().currentItemStrokeColor;
        const stamps = convertToExcalidrawElements(
          spots.map((p) => ({
            type: "text" as const,
            x: p.x - brush.size / 2,
            y: p.y - brush.size / 2,
            text: brush.glyph,
            fontSize: brush.size,
            strokeColor: color,
          })),
        );
        const groupId = `stamps-${Date.now().toString(36)}`;
        api.updateScene({
          elements: [
            ...all.map((el) =>
              el.id === stroke.id
                ? newElementWith(el, { isDeleted: true })
                : el,
            ),
            ...stamps.map((el) => newElementWith(el, { groupIds: [groupId] })),
          ],
          captureUpdate: CaptureUpdateAction.IMMEDIATELY,
        });
      }, 30);
    };

    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointerup", onUp, true);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointerup", onUp, true);
    };
  }, [api]);

  return null;
};
