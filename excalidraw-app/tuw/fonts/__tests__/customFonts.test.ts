import { describe, expect, it } from "vitest";

import { fontNameFromFile } from "../customFonts";

describe("fontNameFromFile", () => {
  it("deja un nombre de letra usable", () => {
    expect(fontNameFromFile("MilkyMatcha-PersonalUse.ttf")).toBe(
      "Milky Matcha",
    );
    expect(fontNameFromFile("212 Baby Girl.otf")).toBe("Baby Girl");
    expect(fontNameFromFile("Simple_Handmade-Regular.ttf")).toBe(
      "Simple Handmade",
    );
    expect(fontNameFromFile("123.ttf")).toBe("Mi letra");
  });
});
