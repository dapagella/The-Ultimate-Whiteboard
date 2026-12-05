import { useEffect, useRef, useState } from "react";

import { fromDisplayColor, toDisplayColor } from "@excalidraw/common";

import type { ColorRole } from "@excalidraw/common";

type Hsv = { h: number; s: number; v: number };

const HEX6 = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i;

export const hexToHsv = (hex: string): Hsv => {
  let m = hex.replace("#", "");
  if (m.length === 3) {
    m = m.replace(/./g, "$&$&");
  }
  const n = parseInt(m.slice(0, 6), 16) || 0;
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    h =
      max === r
        ? ((g - b) / d) % 6
        : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  }
  return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
};

export const hsvToHex = ({ h, s, v }: Hsv): string => {
  const f = (k: number) => {
    const x = (k + h / 60) % 6;
    return Math.round((v - v * s * Math.max(0, Math.min(x, 4 - x, 1))) * 255);
  };
  return `#${[f(5), f(3), f(1)]
    .map((c) => c.toString(16).padStart(2, "0"))
    .join("")}`;
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Arrastre con mouse, dedo o lápiz: llama a `onMove(x, y)` con valores 0..1 y `onEnd` al soltar. */
const useDrag = (onMove: (x: number, y: number) => void, onEnd: () => void) => {
  const at = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onMove(
      clamp01((e.clientX - r.left) / r.width),
      clamp01((e.clientY - r.top) / r.height),
    );
  };
  return {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      at(e);
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        at(e);
      }
    },
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
        onEnd();
      }
    },
  };
};

/**
 * TUW: selector de cualquier color (cuadro de saturación/brillo + tono + código),
 * igual en PC y en tablet. Se elige el color TAL CUAL se va a ver en pantalla;
 * en el tema oscuro se guarda el color que, al invertirse, da justo ese.
 */
export const HsvPicker = ({
  color,
  onChange,
  dark,
  role = "fill",
}: {
  /** color guardado (el que va al dibujo) */
  color: string | null;
  onChange: (color: string) => void;
  dark: boolean;
  role?: ColorRole;
}) => {
  const shownOf = (c: string | null) =>
    c && c !== "transparent" ? toDisplayColor(c, dark, role) : "#ffffff";
  const [hsv, setHsv] = useState(() => hexToHsv(shownOf(color)));
  const [text, setText] = useState(() => hsvToHex(hsv));
  const dragging = useRef(false);

  // si el color cambia desde afuera (otro cuadrito, favoritos), el selector lo sigue
  useEffect(() => {
    if (dragging.current) {
      return;
    }
    const shown = shownOf(color);
    if (shown.slice(0, 7).toLowerCase() !== hsvToHex(hsv)) {
      const next = hexToHsv(shown);
      setHsv(next);
      setText(hsvToHex(next));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color, dark]);

  const preview = (next: Hsv) => {
    dragging.current = true;
    setHsv(next);
    setText(hsvToHex(next));
  };
  const commit = (shown: string) => {
    dragging.current = false;
    onChange(fromDisplayColor(shown, dark, role));
  };
  const hex = hsvToHex(hsv);

  const area = useDrag(
    (x, y) => preview({ h: hsv.h, s: x, v: 1 - y }),
    () => commit(hex),
  );
  const hue = useDrag(
    (x) => preview({ ...hsv, h: Math.min(359.9, x * 360) }),
    () => commit(hex),
  );

  const applyText = () => {
    const t = text.trim();
    if (HEX6.test(t)) {
      const full = hsvToHex(hexToHsv(t.startsWith("#") ? t : `#${t}`));
      setHsv(hexToHsv(full));
      setText(full);
      commit(full);
    } else {
      setText(hex);
    }
  };

  return (
    <div className="tuw-hsv">
      <div
        className="tuw-hsv__area"
        style={{ backgroundColor: hsvToHex({ h: hsv.h, s: 1, v: 1 }) }}
        role="slider"
        aria-label="Saturación y brillo"
        aria-valuenow={Math.round(hsv.s * 100)}
        {...area}
      >
        <div
          className="tuw-hsv__knob"
          style={{
            left: `${hsv.s * 100}%`,
            top: `${(1 - hsv.v) * 100}%`,
            background: hex,
          }}
        />
      </div>
      <div
        className="tuw-hsv__hue"
        role="slider"
        aria-label="Tono"
        aria-valuenow={Math.round(hsv.h)}
        {...hue}
      >
        <div
          className="tuw-hsv__knob"
          style={{
            left: `${(hsv.h / 360) * 100}%`,
            background: hsvToHex({ h: hsv.h, s: 1, v: 1 }),
          }}
        />
      </div>
      <div className="tuw-hsv__row">
        <span className="tuw-hsv__preview" style={{ background: hex }} />
        <input
          className="tuw-hsv__hex"
          value={text}
          spellCheck={false}
          aria-label="Código del color"
          onChange={(e) => setText(e.target.value)}
          onBlur={applyText}
          onKeyDown={(e) => {
            // que las teclas no disparen atajos del dibujo ni del selector
            e.stopPropagation();
            if (e.key === "Enter") {
              applyText();
            }
          }}
        />
      </div>
    </div>
  );
};
