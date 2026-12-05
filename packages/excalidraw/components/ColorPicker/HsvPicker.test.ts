import { fromDisplayColor, toDisplayColor } from "@excalidraw/common";

import { hexToHsv, hsvToHex } from "./HsvPicker";

describe("selector de cualquier color", () => {
  it.each(["#ffffff", "#000000", "#ff0000", "#1971c2", "#c08040", "#abc"])(
    "ida y vuelta %s",
    (hex) => {
      const full = hex.length === 4 ? hex.replace(/\w/g, "$&$&") : hex;
      expect(hsvToHex(hexToHsv(hex))).toBe(full);
    },
  );

  it.each(["fill", "stroke", "paper"] as const)(
    "lo elegido se ve igual en los dos temas y no se deforma (%s)",
    (role) => {
      for (const dark of [false, true]) {
        for (const shown of [
          "#ffffff",
          "#1e1e1e",
          "#000000",
          "#fbf3e4",
          "#336699",
        ]) {
          const first = fromDisplayColor(shown, dark, role);
          let stored = first;
          // volver a elegir lo que se ve, muchas veces, no lo va corriendo
          for (let i = 0; i < 5; i++) {
            stored = fromDisplayColor(
              toDisplayColor(stored, dark, role),
              dark,
              role,
            );
          }
          expect(stored).toBe(first);
          // se ve como se eligió (negro/blanco elegidos: a 1 tono de los de fábrica)
          const seen = toDisplayColor(stored, dark, role);
          for (const i of [1, 3, 5]) {
            expect(
              Math.abs(
                parseInt(seen.slice(i, i + 2), 16) -
                  parseInt(shown.slice(i, i + 2), 16),
              ),
            ).toBeLessThanOrEqual(1);
          }
        }
      }
    },
  );

  it("solo la tinta y el papel de fábrica cambian con el tema", () => {
    expect(toDisplayColor("#1e1e1e", true, "stroke")).not.toBe("#1e1e1e");
    expect(toDisplayColor("#ffffff", true, "paper")).not.toBe("#ffffff");
    expect(toDisplayColor("#336699", true, "fill")).toBe("#336699");
    expect(toDisplayColor("#ffffff", true, "fill")).toBe("#ffffff");
  });
});
