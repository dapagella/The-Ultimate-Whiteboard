/**
 * TUW — Trazo activo del lápiz (presets tipo Impress: lápiz, lapicera, fibra, resaltador).
 * Se aplica a los trazos NUEVOS; no se guarda en el archivo de la hoja (cada trazo guarda lo suyo).
 */
export type TuwStroke = {
  /** Id del preset elegido (null = ninguno). */
  preset: string | null;
  /** Grosor propio del preset (escala de trazo libre); null = el de la barra de propiedades. */
  strokeWidth: number | null;
  /** `multiply` = se mezcla con lo de abajo (resaltador). */
  blendMode: "normal" | "multiply";
  /** Trazo multicolor: los colores del arcoíris a lo largo del trazo. */
  rainbow: boolean;
  /** Tema del resaltador: color fuerte para la letra que quede debajo. */
  ink?: string;
};

export const DEFAULT_TUW_STROKE: TuwStroke = {
  preset: null,
  strokeWidth: null,
  blendMode: "normal",
  rainbow: false,
};

export const MIN_TUW_STROKE_WIDTH = 0.1;
export const MAX_TUW_STROKE_WIDTH = 40;

// ancho en pantalla / strokeWidth, según cómo dibuja cada tipo de punta
const WIDTH_FACTOR = { variable: 6, constant: 2.8 };
// nivel 1 = 0,8 px; nivel 70 = 48 px (2 cuadraditos de 24); nivel 100 ≈ 98 px
const MIN_PX = 0.8;
const PX_AT_70 = 48;

export const strokeWidthFromLevel = (
  level: number,
  variability: "variable" | "constant",
) =>
  (MIN_PX + (PX_AT_70 - MIN_PX) * ((level - 1) / 69) ** 2) /
  WIDTH_FACTOR[variability];

export const levelFromStrokeWidth = (
  strokeWidth: number,
  variability: "variable" | "constant",
) => {
  const px = strokeWidth * WIDTH_FACTOR[variability];
  const level =
    1 + 69 * Math.sqrt(Math.max(0, px - MIN_PX) / (PX_AT_70 - MIN_PX));
  return Math.min(100, Math.max(1, Math.round(level)));
};

export const normalizeTuwStroke = (value: unknown): TuwStroke => {
  const v = (value && typeof value === "object" ? value : {}) as Record<
    string,
    unknown
  >;
  const w = typeof v.strokeWidth === "number" ? v.strokeWidth : NaN;
  return {
    preset:
      typeof v.preset === "string" && v.preset.length <= 64 ? v.preset : null,
    strokeWidth: Number.isFinite(w)
      ? Math.min(MAX_TUW_STROKE_WIDTH, Math.max(MIN_TUW_STROKE_WIDTH, w))
      : null,
    blendMode: v.blendMode === "multiply" ? "multiply" : "normal",
    rainbow: v.rainbow === true,
    ...(typeof v.ink === "string" && /^#[0-9a-f]{6}$/i.test(v.ink)
      ? { ink: v.ink }
      : {}),
  };
};
