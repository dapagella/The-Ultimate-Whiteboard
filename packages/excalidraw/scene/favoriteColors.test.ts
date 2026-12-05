import { describe, expect, it } from "vitest";

import {
  MAX_FAVORITE_COLORS,
  isFavorite,
  moveFavorite,
  normalizeFavorites,
  toggleFavorite,
} from "./favoriteColors";

describe("colores favoritos", () => {
  it("descarta lo inválido y los repetidos", () => {
    expect(
      normalizeFavorites(["#FF0000", "#ff0000", "rojo", 3, "#00f"]),
    ).toEqual(["#ff0000", "#00f"]);
    expect(normalizeFavorites("x")).toEqual([]);
  });

  it("toggle agrega y saca; ignora lo que no es #hex", () => {
    let l = toggleFavorite([], "#FF0000");
    expect(l).toEqual(["#ff0000"]);
    expect(isFavorite(l, "#FF0000")).toBe(true);
    l = toggleFavorite(l, "#ff0000");
    expect(l).toEqual([]);
    expect(toggleFavorite(l, "transparent")).toEqual([]);
  });

  it("tiene tope", () => {
    const many = Array.from(
      { length: 40 },
      (_, i) => `#${i.toString(16).padStart(6, "0")}`,
    );
    expect(normalizeFavorites(many)).toHaveLength(MAX_FAVORITE_COLORS);
  });

  it("mover respeta los bordes", () => {
    const l = ["#111111", "#222222", "#333333"];
    expect(moveFavorite(l, "#222222", -1)).toEqual([
      "#222222",
      "#111111",
      "#333333",
    ]);
    expect(moveFavorite(l, "#111111", -1)).toEqual(l);
    expect(moveFavorite(l, "#333333", 1)).toEqual(l);
  });
});
