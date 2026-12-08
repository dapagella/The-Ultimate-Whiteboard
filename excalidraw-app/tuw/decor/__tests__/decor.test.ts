import { describe, expect, it } from "vitest";

import {
  STICKER_DESIGNS,
  STICKER_PALETTES,
  buildStickerSvg,
  normalizeStickerText,
  paletteById,
} from "../stickers";
import { designSize } from "../resizeDecor";
import {
  MAX_STAMPS_PER_STROKE,
  clampStampSize,
  stampPositions,
} from "../stamps";

describe("stickers", () => {
  it("todos los diseños con todas las paletas dan un SVG válido con el texto", () => {
    for (const d of STICKER_DESIGNS) {
      for (const p of STICKER_PALETTES) {
        const svg = buildStickerSvg({
          design: d.id,
          palette: p.id,
          text: "Examen",
        });
        expect(svg.startsWith("<svg")).toBe(true);
        expect(svg).toContain("Examen");
        expect(svg).toContain(p.fill);
      }
    }
  });

  it("el texto se escapa y se limita", () => {
    const svg = buildStickerSvg({
      design: "tag",
      palette: "rosa",
      text: "<b>&",
    });
    expect(svg).not.toContain("<b>");
    expect(
      normalizeStickerText("  a   b ".repeat(20)).length,
    ).toBeLessThanOrEqual(24);
  });

  it("una paleta que no existe vuelve a la primera", () => {
    expect(paletteById("nada").id).toBe(STICKER_PALETTES[0].id);
  });
});

describe("pincel de sellos", () => {
  it("reparte los sellos a distancia pareja", () => {
    const pts = stampPositions(
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ],
      25,
    );
    expect(pts.map((p) => p.x)).toEqual([0, 25, 50, 75, 100]);
  });

  it("sigue las esquinas sin perder la distancia", () => {
    const pts = stampPositions(
      [
        { x: 0, y: 0 },
        { x: 30, y: 0 },
        { x: 30, y: 30 },
      ],
      20,
    );
    expect(pts[1]).toEqual({ x: 20, y: 0 });
    expect(pts[2].x).toBeCloseTo(30);
    expect(pts[2].y).toBeCloseTo(10);
  });

  it("un toque da un sello y hay tope", () => {
    expect(stampPositions([{ x: 5, y: 5 }], 20)).toHaveLength(1);
    expect(
      stampPositions(
        [
          { x: 0, y: 0 },
          { x: 100000, y: 0 },
        ],
        1,
      ),
    ).toHaveLength(MAX_STAMPS_PER_STROKE);
    expect(clampStampSize(1000)).toBe(64);
  });
});

describe("cambiar la forma de una decoración", () => {
  it("ensanchar agranda solo el ancho del dibujo", () => {
    const natural = { width: 240, height: 120 };
    expect(designSize(natural, 480, 120)).toEqual({ width: 480, height: 120 });
    expect(designSize(natural, 480, 240)).toEqual(natural);
    const svg = buildStickerSvg(
      { design: "frame", palette: "rosa", text: "Hola" },
      { width: 480, height: 120 },
    );
    expect(svg).toContain('width="480" height="120"');
  });
});
