/**
 * Dedo y S Pen como el mouse en PC: mantener apretado abre las opciones (clic derecho) y, si en vez
 * de soltar se mueve, arrastra lo que sea arrastrable (barra de funciones, hojas y carpetas).
 */
export const LONG_PRESS_MS = 450;
const SLOP_PX = 10;
/** Con estas herramientas mantener el lápiz quieto no dibuja nada: ahí sí abre el menú. */
const PEN_MENU_TOOLS = new Set(["selection", "lasso", "hand"]);

const TEXT_ENTRY = "input, textarea, select, [contenteditable='true']";

export const installLongPress = (getTool: () => string) => {
  let press: {
    id: number;
    x: number;
    y: number;
    target: Element;
    timer: number;
    armed: boolean;
    drag: { source: Element; data: DataTransfer; over: Element | null } | null;
  } | null = null;
  let lastTouchAt = -Infinity;
  let swallowClickUntil = 0;

  const mouse = (target: Element, type: string, x: number, y: number) =>
    target.dispatchEvent(
      new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
        button: 2,
      }),
    );

  const dragEvent = (
    target: Element,
    type: string,
    data: DataTransfer,
    x: number,
    y: number,
  ) =>
    target.dispatchEvent(
      new DragEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
        dataTransfer: data,
      }),
    );

  const reset = () => {
    if (press) {
      window.clearTimeout(press.timer);
      press = null;
    }
  };

  const onDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse") {
      return;
    }
    lastTouchAt = performance.now();
    // un toque nuevo (p. ej. elegir en el menú) nunca se traga
    swallowClickUntil = 0;
    const second = !!press;
    reset();
    const target = e.target as Element;
    // dos dedos = zoom, no es un "mantener apretado"
    if (second || !e.isPrimary || target.closest(TEXT_ENTRY)) {
      return;
    }
    if (
      e.pointerType === "pen" &&
      target.closest("canvas") &&
      !PEN_MENU_TOOLS.has(getTool())
    ) {
      return;
    }
    press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      target,
      armed: false,
      drag: null,
      timer: window.setTimeout(() => {
        if (!press) {
          return;
        }
        press.armed = true;
        navigator.vibrate?.(15);
        // lo que no se puede arrastrar abre el menú ya, sin esperar a soltar
        if (!press.target.closest("[draggable='true']")) {
          mouse(press.target, "contextmenu", press.x, press.y);
          swallowClickUntil = performance.now() + 700;
          press = null;
        }
      }, LONG_PRESS_MS),
    };
  };

  const onMove = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) {
      return;
    }
    const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y);
    if (!press.armed) {
      if (moved > SLOP_PX) {
        reset();
      }
      return;
    }
    if (!press.drag) {
      if (moved <= SLOP_PX) {
        return;
      }
      const source = press.target.closest("[draggable='true']")!;
      const data = new DataTransfer();
      dragEvent(source, "dragstart", data, press.x, press.y);
      press.drag = { source, data, over: null };
    }
    const over = document.elementFromPoint(e.clientX, e.clientY);
    press.drag.over = over;
    if (over) {
      dragEvent(over, "dragover", press.drag.data, e.clientX, e.clientY);
    }
  };

  const onUp = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) {
      return;
    }
    const { armed, drag, target, x, y } = press;
    reset();
    if (!armed) {
      return;
    }
    swallowClickUntil = performance.now() + 700;
    if (!drag) {
      mouse(target, "contextmenu", x, y);
      return;
    }
    if (drag.over && e.type === "pointerup") {
      dragEvent(drag.over, "drop", drag.data, e.clientX, e.clientY);
    }
    dragEvent(drag.source, "dragend", drag.data, e.clientX, e.clientY);
  };

  // el menú y el arrastre propios del sistema se pisarían con los de arriba
  const onNative = (e: Event) => {
    if (
      e.isTrusted &&
      performance.now() - lastTouchAt < 3000 &&
      !(e.target as Element).closest?.(TEXT_ENTRY)
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  };
  const onClick = (e: Event) => {
    if (performance.now() < swallowClickUntil) {
      swallowClickUntil = 0;
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  };
  // mientras se arrastra, la lista de abajo no se desplaza
  const onTouchMove = (e: Event) => {
    if (press?.armed) {
      e.preventDefault();
    }
  };

  const listeners: [string, (e: any) => void][] = [
    ["pointerdown", onDown],
    ["pointermove", onMove],
    ["pointerup", onUp],
    ["pointercancel", onUp],
    ["contextmenu", onNative],
    ["dragstart", onNative],
    ["click", onClick],
  ];
  listeners.forEach(([t, l]) => window.addEventListener(t, l, true));
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  return () => {
    reset();
    listeners.forEach(([t, l]) => window.removeEventListener(t, l, true));
    window.removeEventListener("touchmove", onTouchMove);
  };
};
