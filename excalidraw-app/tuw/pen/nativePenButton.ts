/**
 * En Android el botón del S Pen lo lee MainActivity (`window.__tuwPenButton`), porque el WebView no lo
 * informa. Acá se agrega al evento como el "botón del costado" de siempre (`buttons & 2`), así lo ven
 * todos: la asignación de botones, las acciones del barril y "Detectar botón".
 */
export const addPenButton = (e: {
  type: string;
  pointerType: string;
  button: number;
  buttons: number;
}) => {
  if (e.pointerType !== "pen" || e.buttons & 2) {
    return;
  }
  const buttons = e.buttons | 2;
  Object.defineProperty(e, "buttons", { get: () => buttons });
  if (e.type === "pointerdown") {
    Object.defineProperty(e, "button", { get: () => 2 });
  }
  // marca: el navegador no lo sabía, así que tampoco va a abrir el menú solo
  Object.defineProperty(e, "tuwPenButton", { value: true });
};

// se registra al cargar la app, antes que los demás guardianes del lápiz
["pointerdown", "pointermove", "pointerup"].forEach((type) =>
  window.addEventListener(
    type,
    (e) => {
      if ((window as any).__tuwPenButton && e.isTrusted) {
        addPenButton(e as PointerEvent);
      }
    },
    true,
  ),
);
