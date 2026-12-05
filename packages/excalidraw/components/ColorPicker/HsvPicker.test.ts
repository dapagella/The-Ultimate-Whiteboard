import { applyDarkModeFilter, fromDisplayColor } from "@excalidraw/common";

import { hexToHsv, hsvToHex } from "./HsvPicker";

describe("selector de cualquier color", () => {
  it.each(["#ffffff", "#000000", "#ff0000", "#1971c2", "#c08040", "#abc"])(
    "ida y vuelta %s",
    (hex) => {
      const full = hex.length === 4 ? hex.replace(/\w/g, "$&$&") : hex;
      expect(hsvToHex(hexToHsv(hex))).toBe(full);
    },
  );

  it("en el tema oscuro se guarda el color que se ve igual al elegido", () => {
    const stored = fromDisplayColor("#c08040", true);
    const shown = applyDarkModeFilter(stored);
    for (const i of [1, 3, 5]) {
      expect(
        Math.abs(
          parseInt(shown.slice(i, i + 2), 16) -
            parseInt("#c08040".slice(i, i + 2), 16),
        ),
      ).toBeLessThanOrEqual(2);
    }
    expect(fromDisplayColor("#123456", false)).toBe("#123456");
    // los primarios del trazo no se invierten
    expect(fromDisplayColor("#FF0000", true, "stroke")).toBe("#ff0000");
  });
});
