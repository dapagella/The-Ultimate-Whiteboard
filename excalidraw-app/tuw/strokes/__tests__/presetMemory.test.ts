import {
  BUILTIN_PRESETS,
  changedValues,
  currentValues,
  loadBuiltinPresets,
  presetFromCurrent,
  presetToAppState,
  saveBuiltinPresets,
  updatePreset,
} from "../presets";

const state = {
  currentItemStrokeColor: "#ffffff",
  currentItemBackgroundColor: "transparent",
  currentItemOpacity: 100,
  currentItemStrokeVariability: "constant" as const,
  currentItemStrokeWidthKey: "medium" as const,
};

describe("los presets quedan como los dejaste", () => {
  it("guarda blanco, sin fondo, grosor medio y sin presión", () => {
    const preset = presetFromCurrent("DAMI", currentValues(state))!;
    expect(presetToAppState(preset)).toMatchObject({
      currentItemStrokeColor: "#ffffff",
      currentItemBackgroundColor: "transparent",
      currentItemStrokeVariability: "constant",
      tuwStroke: { strokeWidth: 1 },
    });
  });

  it("solo guarda lo que cambió", () => {
    const preset = presetFromCurrent("DAMI", currentValues(state))!;
    const red = { ...state, currentItemStrokeColor: "#ff0000" };
    const changes = changedValues(
      currentValues(red),
      currentValues({ ...red, currentItemStrokeWidthKey: "extraBold" as any }),
    );
    expect(updatePreset(preset, changes)).toMatchObject({
      color: "#ffffff",
      strokeWidth: 4,
    });
  });

  it("los de fábrica también", () => {
    const [pencil, ...rest] = BUILTIN_PRESETS;
    saveBuiltinPresets([updatePreset(pencil, { color: "#ffffff" }), ...rest]);
    expect(loadBuiltinPresets()[0]).toMatchObject({
      id: "pencil",
      builtin: true,
      color: "#ffffff",
    });
    localStorage.clear();
  });
});
