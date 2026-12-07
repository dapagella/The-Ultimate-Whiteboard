import { getDefaultAppState } from "@excalidraw/excalidraw/appState";

import {
  flushEditorState,
  loadEditorState,
  loadView,
  rememberEditorState,
} from "../editorState";

describe("volver como lo dejaste", () => {
  it("guarda herramientas y la posición de cada hoja, no lo del archivo", () => {
    const base = getDefaultAppState() as any;
    rememberEditorState("a", {
      ...base,
      currentItemStrokeColor: "#ffffff",
      viewBackgroundColor: "#123456",
      scrollX: 100,
      scrollY: -50,
    });
    rememberEditorState("b", { ...base, scrollX: 7, scrollY: 8 });
    flushEditorState();

    expect(loadView("a")).toMatchObject({ scrollX: 100, scrollY: -50 });
    expect(loadView("b")).toMatchObject({ scrollX: 7, scrollY: 8 });
    expect(loadView("nueva")).toBe(null);
    expect(loadEditorState()).toMatchObject({ scrollX: 7 });
    expect(loadEditorState()).not.toHaveProperty("viewBackgroundColor");
  });
});
