import { LONG_PRESS_MS, installLongPress } from "../longPress";

const pointer = (target: Element, type: string, x = 5) => {
  const e = new MouseEvent(type, { bubbles: true, clientX: x, clientY: 5 });
  Object.assign(e, {});
  Object.defineProperties(e, {
    pointerType: { value: "touch" },
    pointerId: { value: 1 },
    isPrimary: { value: true },
  });
  target.dispatchEvent(e);
};

describe("mantener apretado", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("abre el menú solo si el dedo se queda quieto", () => {
    document.body.innerHTML = "<button>x</button>";
    const button = document.querySelector("button")!;
    const menu = vi.fn();
    button.addEventListener("contextmenu", menu);
    const off = installLongPress(() => "selection");

    pointer(button, "pointerdown");
    pointer(button, "pointermove", 60);
    vi.advanceTimersByTime(LONG_PRESS_MS);
    expect(menu).not.toHaveBeenCalled();

    pointer(button, "pointerdown");
    vi.advanceTimersByTime(LONG_PRESS_MS);
    expect(menu).toHaveBeenCalledTimes(1);
    off();
  });
});
