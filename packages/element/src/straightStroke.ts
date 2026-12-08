import { pointFrom, pointRotateRads, type LocalPoint } from "@excalidraw/math";

import type { GlobalPoint, Radians } from "@excalidraw/math";

import type { ExcalidrawFreeDrawElement } from "./types";
import type { TransformHandleDirection } from "./transformHandles";

// shortcut: cada punta dibuja con un ancho algo distinto; alcanza un promedio para arrastrar
const PX_PER_STROKE_WIDTH = 4;

/** Un trazo a mano que en los hechos es una recta (p. ej. el resaltado enderezado). */
export const isStraightStroke = (points: readonly LocalPoint[]) => {
  const last = points[points.length - 1];
  const length = last ? Math.hypot(last[0], last[1]) : 0;
  if (length < 20) {
    return false;
  }
  const tolerance = Math.max(3, length * 0.03);
  return points.every(
    ([x, y]) => Math.abs(x * last[1] - y * last[0]) / length <= tolerance,
  );
};

/**
 * Una recta no se tuerce al cambiarle el tamaño: tirar a lo largo la alarga o acorta, tirar de
 * costado la engorda o afina, y en diagonal las dos cosas.
 */
export const stretchStraightStroke = (
  orig: ExcalidrawFreeDrawElement,
  handle: TransformHandleDirection,
  pointerX: number,
  pointerY: number,
) => {
  const xs = orig.points.map((p) => p[0]);
  const ys = orig.points.map((p) => p[1]);
  const [minX, maxX] = [Math.min(...xs), Math.max(...xs)];
  const [minY, maxY] = [Math.min(...ys), Math.max(...ys)];
  const center = pointFrom<GlobalPoint>(
    orig.x + (minX + maxX) / 2,
    orig.y + (minY + maxY) / 2,
  );
  const toScene = (x: number, y: number) =>
    pointRotateRads(
      pointFrom<GlobalPoint>(orig.x + x, orig.y + y),
      center,
      orig.angle as Radians,
    );

  const dx = handle.includes("e") ? 1 : handle.includes("w") ? -1 : 0;
  const dy = handle.includes("s") ? 1 : handle.includes("n") ? -1 : 0;
  const first = orig.points[0];
  const last = orig.points[orig.points.length - 1];
  const movesLast =
    last[0] * dx + last[1] * dy >= first[0] * dx + first[1] * dy;

  const fixed = movesLast
    ? toScene(first[0], first[1])
    : toScene(last[0], last[1]);
  const moving = movesLast
    ? toScene(last[0], last[1])
    : toScene(first[0], first[1]);
  const length = Math.hypot(moving[0] - fixed[0], moving[1] - fixed[1]);
  const ux = (moving[0] - fixed[0]) / length;
  const uy = (moving[1] - fixed[1]) / length;
  const norm = Math.hypot(dx, dy) || 1;
  const lengthens = Math.abs(dx * ux + dy * uy) / norm > 0.3;
  // normal de la recta, apuntando hacia el lado del control agarrado
  const side = dy * ux - dx * uy;
  const thickens = Math.abs(side) / norm > 0.3;
  const grabbed = toScene(
    dx > 0 ? maxX : dx < 0 ? minX : (minX + maxX) / 2,
    dy > 0 ? maxY : dy < 0 ? minY : (minY + maxY) / 2,
  );
  const moveX = pointerX - grabbed[0];
  const moveY = pointerY - grabbed[1];
  const scale = lengthens
    ? Math.max(1, length + moveX * ux + moveY * uy) / length
    : 1;
  const across = thickens ? (moveY * ux - moveX * uy) * Math.sign(side) : 0;
  // se agranda para los dos lados
  const strokeWidth = Math.min(
    40,
    Math.max(0.1, orig.strokeWidth + (2 * across) / PX_PER_STROKE_WIDTH),
  );

  const scene = orig.points.map(([x, y]) => {
    const p = toScene(x, y);
    return [
      fixed[0] + (p[0] - fixed[0]) * scale,
      fixed[1] + (p[1] - fixed[1]) * scale,
    ];
  });
  const [x, y] = scene[0];
  return {
    x,
    y,
    angle: 0 as Radians,
    strokeWidth,
    points: scene.map((p) => pointFrom<LocalPoint>(p[0] - x, p[1] - y)),
  };
};
