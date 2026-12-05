import { useState } from "react";

import { THEME, fromDisplayColor } from "@excalidraw/common";
import {
  FavoriteColorsSection,
  useFavoritePicker,
} from "@excalidraw/excalidraw/components/ColorPicker/FavoriteColors";
import { HsvPicker } from "@excalidraw/excalidraw/components/ColorPicker/HsvPicker";

import type { Theme } from "@excalidraw/element/types";

/**
 * Elegir un color: los de siempre, cualquiera personalizado y los favoritos
 * (clic derecho en PC o mantener apretado en tablet para guardar/quitar/mover).
 * Cada cuadrito se ve igual que como va a quedar en la hoja, también en el tema oscuro.
 */
export const ColorField = ({
  value,
  onChange,
  swatches,
  theme,
  label,
}: {
  value: string;
  onChange: (color: string) => void;
  swatches: readonly string[];
  theme: Theme;
  label: string;
}) => {
  const fav = useFavoritePicker();
  const [showCustom, setShowCustom] = useState(false);
  const dark = theme === THEME.DARK;
  // el fondo y sus líneas se ven tal cual se eligen, en los dos temas
  const role = "paper";
  return (
    <div className="tuw-colorfield" {...fav.gestures}>
      <div className="tuw-bg__swatches">
        {swatches.map((c) => {
          const stored = fromDisplayColor(c, dark, role);
          return (
            <button
              key={c}
              type="button"
              data-color={stored}
              className={`tuw-bg__swatch${
                stored.toLowerCase() === value.toLowerCase() ? " is-on" : ""
              }`}
              style={{ background: c }}
              title={c}
              aria-label={`${label} ${c}`}
              onClick={() => onChange(stored)}
            />
          );
        })}
        <button
          type="button"
          className="tuw-bg__custom"
          title="Elegir cualquier color"
          aria-expanded={showCustom}
          onClick={() => setShowCustom((v) => !v)}
        >
          🎨 Otro…
        </button>
      </div>
      {showCustom && (
        <HsvPicker color={value} onChange={onChange} dark={dark} role={role} />
      )}
      <FavoriteColorsSection
        color={value}
        theme={theme}
        onChange={onChange}
        menuFor={fav.menuFor}
        closeMenu={fav.closeMenu}
        role={role}
      />
    </div>
  );
};
