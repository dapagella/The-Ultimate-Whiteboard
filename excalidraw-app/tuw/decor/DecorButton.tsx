import { useRef, useState } from "react";

const KEY = "tuw.decor.position";

type Position = { x: number; y: number };

/** Que no quede fuera de la pantalla (p. ej. al girar la tablet). */
const inScreen = ({ x, y }: Position): Position => ({
  x: Math.max(0, Math.min(x, window.innerWidth - 130)),
  y: Math.max(0, Math.min(y, window.innerHeight - 52)),
});

const load = (): Position | null => {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return Number.isFinite(p?.x) && Number.isFinite(p?.y) ? p : null;
  } catch {
    return null;
  }
};

/** El botón "Decorar": se arrastra a cualquier lado y queda donde lo dejaste. */
export const DecorButton = ({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) => {
  const [position, setPosition] = useState(load);
  const drag = useRef<{
    start: Position;
    from: Position;
    to: Position | null;
  } | null>(null);
  const dragged = useRef(false);

  const place = position && inScreen(position);

  const end = () => {
    const to = drag.current?.to;
    drag.current = null;
    if (to) {
      localStorage.setItem(KEY, JSON.stringify(to));
    }
  };

  return (
    <button
      className="tuw-decor__fab"
      data-testid="tuw-decor-open"
      style={
        place ? { left: place.x, top: place.y, bottom: "auto" } : undefined
      }
      aria-expanded={open}
      title="Decorar los apuntes (arrastralo para moverlo)"
      onPointerDown={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        dragged.current = false;
        drag.current = {
          start: { x: e.clientX, y: e.clientY },
          from: { x: box.left, y: box.top },
          to: null,
        };
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) {
          return;
        }
        const dx = e.clientX - d.start.x;
        const dy = e.clientY - d.start.y;
        if (!d.to && Math.hypot(dx, dy) < 8) {
          return;
        }
        dragged.current = true;
        d.to = inScreen({ x: d.from.x + dx, y: d.from.y + dy });
        setPosition(d.to);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (!dragged.current) {
          onToggle();
        }
      }}
    >
      ✨ Decorar
    </button>
  );
};
