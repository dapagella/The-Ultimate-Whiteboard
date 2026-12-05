import {
  FavoriteColorsSection,
  useFavoritePicker,
} from "@excalidraw/excalidraw/components/ColorPicker/FavoriteColors";

import type { Theme } from "@excalidraw/element/types";

const HEX6 = /^#[0-9a-f]{6}$/i;

/**
 * Elegir un color: los de siempre, cualquiera personalizado y los favoritos
 * (clic derecho en PC o mantener apretado en tablet para guardar/quitar/mover).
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
  return (
    <div className="tuw-colorfield" {...fav.gestures}>
      <div className="tuw-bg__swatches">
        {swatches.map((c) => (
          <button
            key={c}
            type="button"
            data-color={c}
            className={`tuw-bg__swatch${
              c.toLowerCase() === value.toLowerCase() ? " is-on" : ""
            }`}
            style={{ background: c }}
            title={c}
            aria-label={`${label} ${c}`}
            onClick={() => onChange(c)}
          />
        ))}
        <label className="tuw-bg__custom" title="Elegir cualquier color">
          <input
            type="color"
            value={HEX6.test(value) ? value : "#ffffff"}
            aria-label={`${label} personalizado`}
            onChange={(e) => onChange(e.target.value)}
          />
          <span>Otro…</span>
        </label>
      </div>
      <FavoriteColorsSection
        color={value}
        theme={theme}
        onChange={onChange}
        menuFor={fav.menuFor}
        closeMenu={fav.closeMenu}
      />
    </div>
  );
};
