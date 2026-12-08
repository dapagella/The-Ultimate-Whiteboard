import { glyphScaleFor } from "../fonts/Fonts";

it("solo corrige las letras desmedidas", () => {
  expect(glyphScaleFor(1)).toBe(1);
  expect(glyphScaleFor(0)).toBe(1); // no se pudo medir
  expect(glyphScaleFor(2)).toBe(0.5);
  expect(glyphScaleFor(0.5)).toBe(2);
  expect(glyphScaleFor(10)).toBe(0.3);
});
