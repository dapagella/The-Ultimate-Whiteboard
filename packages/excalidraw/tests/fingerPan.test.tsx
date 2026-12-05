import { Excalidraw } from "../index";

import { API } from "./helpers/api";
import { act, fireEvent, GlobalTestState, render } from "./test-utils";

const { h } = window;

describe("modo lápiz: el dedo mueve la hoja", () => {
  beforeEach(async () => {
    await render(<Excalidraw handleKeyboardGlobally={true} />);
  });

  const drag = (pointerType: string) => {
    const canvas = GlobalTestState.interactiveCanvas;
    fireEvent.pointerDown(canvas, {
      clientX: 100,
      clientY: 100,
      button: 0,
      pointerId: 7,
      pointerType,
    });
    for (const x of [130, 160, 200]) {
      fireEvent.pointerMove(canvas, {
        clientX: x,
        clientY: 100,
        pointerId: 7,
        pointerType,
      });
      fireEvent.pointerMove(window, {
        clientX: x,
        clientY: 100,
        pointerId: 7,
        pointerType,
      });
    }
    fireEvent.pointerUp(canvas, {
      clientX: 200,
      clientY: 100,
      pointerId: 7,
      pointerType,
    });
    fireEvent.pointerUp(window, {
      clientX: 200,
      clientY: 100,
      pointerId: 7,
      pointerType,
    });
  };

  it("con un dedo se mueve y no dibuja", () => {
    act(() => {
      API.setAppState({ penMode: true });
      h.app.setActiveTool({ type: "freedraw" });
    });
    const before = h.state.scrollX;
    drag("touch");
    expect(h.state.scrollX).toBeGreaterThan(before);
    expect(h.elements.length).toBe(0);
  });

  it("con el lápiz dibuja y no mueve", () => {
    act(() => {
      API.setAppState({ penMode: true });
      h.app.setActiveTool({ type: "freedraw" });
    });
    const before = h.state.scrollX;
    drag("pen");
    expect(h.state.scrollX).toBe(before);
    expect(h.elements.filter((e) => e.type === "freedraw").length).toBe(1);
  });
});
