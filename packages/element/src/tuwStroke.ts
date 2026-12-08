import type { ExcalidrawElement } from "./types";

/**
 * TUW: los trazos creados con un preset de "resaltador" llevan
 * `customData.tuw.stroke.blendMode = "multiply"`: se mezclan con lo que hay debajo
 * (el texto negro sigue legible bajo el resaltado), en pantalla y en la exportación.
 */
export const isMultiplyStroke = (element: ExcalidrawElement): boolean =>
  element.type === "freedraw" &&
  element.customData?.tuw?.stroke?.blendMode === "multiply";

/**
 * Resaltador con tema: además del color pastel (el del trazo) guarda un color fuerte con el que se
 * pinta la letra que quede debajo.
 */
export const getStrokeInk = (element: ExcalidrawElement): string | null => {
  const ink = element.customData?.tuw?.stroke?.ink;
  return isMultiplyStroke(element) && /^#[0-9a-f]{6}$/i.test(ink) ? ink : null;
};

const tints = new WeakMap<
  HTMLCanvasElement,
  { ink: string; canvas: HTMLCanvasElement }
>();

/** La misma forma que `source`, toda del color `ink`. */
export const tintCanvas = (source: HTMLCanvasElement, ink: string) => {
  let tint = tints.get(source);
  if (tint?.ink !== ink) {
    const canvas = source.ownerDocument.createElement("canvas");
    canvas.width = source.width;
    canvas.height = source.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(source, 0, 0);
    context.globalCompositeOperation = "source-in";
    context.fillStyle = ink;
    context.fillRect(0, 0, canvas.width, canvas.height);
    tint = { ink, canvas };
    tints.set(source, tint);
  }
  return tint.canvas;
};

/** TUW: trazo libre multicolor (arcoíris a lo largo del trazo). */
export const isRainbowStroke = (element: ExcalidrawElement): boolean =>
  element.type === "freedraw" &&
  element.customData?.tuw?.stroke?.rainbow === true;

const RAINBOW = [
  "#ff0000",
  "#ff8000",
  "#ffe000",
  "#00c000",
  "#00b0ff",
  "#0000ff",
  "#a000ff",
];

/** Degradé del arcoíris del primer punto del trazo al último (o en diagonal si es casi cerrado). */
export const getRainbowGradient = (
  context: CanvasRenderingContext2D,
  points: readonly (readonly number[])[],
): CanvasGradient => {
  const first = points[0] ?? [0, 0];
  const last = points[points.length - 1] ?? first;
  let [x0, y0, x1, y1] = [first[0], first[1], last[0], last[1]];
  if (Math.hypot(x1 - x0, y1 - y0) < 10) {
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    [x0, y0, x1, y1] = [
      Math.min(...xs),
      Math.min(...ys),
      Math.max(...xs) + 1,
      Math.max(...ys) + 1,
    ];
  }
  const g = context.createLinearGradient(x0, y0, x1, y1);
  RAINBOW.forEach((c, i) => g.addColorStop(i / (RAINBOW.length - 1), c));
  return g;
};
