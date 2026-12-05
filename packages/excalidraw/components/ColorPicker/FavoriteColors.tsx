import clsx from "clsx";
import { useRef, useState } from "react";

import { THEME, toDisplayColor } from "@excalidraw/common";

import type { ColorRole } from "@excalidraw/common";

import type { Theme } from "@excalidraw/element/types";

import {
  getFavoriteColors,
  isFavorite,
  moveFavorite,
  setFavoriteColors,
  toggleFavorite,
  useFavoriteColors,
} from "../../scene/favoriteColors";

import PickerHeading from "./PickerHeading";

const LONG_PRESS_MS = 550;

/**
 * Clic derecho (PC) o mantener apretado (tablet) sobre un color con `data-color`:
 * - si no es favorito, lo agrega;
 * - si es uno de la fila de favoritos, abre el menú para quitarlo o moverlo.
 */
export const useFavoriteGestures = (
  onFavoriteMenu: (color: string) => void,
) => {
  const timer = useRef(0);
  const swallowClick = useRef(false);

  const act = (target: EventTarget | null) => {
    const el = (target as HTMLElement | null)?.closest?.<HTMLElement>(
      "[data-color]",
    );
    const color = el?.dataset.color;
    if (!el || !color) {
      return false;
    }
    if (el.dataset.fav) {
      onFavoriteMenu(color);
    } else {
      setFavoriteColors(toggleFavorite(getFavoriteColors(), color));
    }
    return true;
  };

  return {
    onContextMenu: (e: React.MouseEvent) => {
      if (act(e.target)) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") {
        return;
      }
      const target = e.target;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        if (act(target)) {
          swallowClick.current = true;
        }
      }, LONG_PRESS_MS);
    },
    onPointerUp: () => window.clearTimeout(timer.current),
    onPointerCancel: () => window.clearTimeout(timer.current),
    onPointerMove: (e: React.PointerEvent) => {
      // si el dedo se corre, ya no es "mantener apretado"
      if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) {
        window.clearTimeout(timer.current);
      }
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (swallowClick.current) {
        swallowClick.current = false;
        e.preventDefault();
        e.stopPropagation();
      }
    },
  };
};

export const FavoriteColorsSection = ({
  color,
  theme,
  onChange,
  menuFor,
  closeMenu,
  role = "fill",
}: {
  color: string | null;
  theme: Theme;
  onChange: (color: string) => void;
  menuFor: string | null;
  closeMenu: () => void;
  role?: ColorRole;
}) => {
  const favorites = useFavoriteColors();
  const canSave =
    !!color && color.startsWith("#") && !isFavorite(favorites, color);

  return (
    <div className="tuw-fav" data-testid="tuw-fav">
      <PickerHeading>Favoritos</PickerHeading>
      {favorites.length > 0 && (
        <div className="color-picker-content--default">
          {favorites.map((c) => (
            <button
              key={c}
              type="button"
              tabIndex={-1}
              data-color={c}
              data-fav="1"
              data-testid={`tuw-fav-${c}`}
              title={`${c} — clic derecho o mantener apretado para quitar o mover`}
              className={clsx(
                "color-picker__button color-picker__button--large has-outline",
                { active: color?.toLowerCase() === c },
              )}
              style={{
                "--swatch-color": toDisplayColor(c, theme === THEME.DARK, role),
              }}
              onClick={() => onChange(c)}
            >
              <div className="color-picker__button-outline" />
            </button>
          ))}
        </div>
      )}
      {menuFor && (
        <div className="tuw-fav__menu" role="menu">
          <button
            type="button"
            onClick={() => {
              setFavoriteColors(moveFavorite(favorites, menuFor, -1));
            }}
          >
            ◀ Mover
          </button>
          <button
            type="button"
            onClick={() => {
              setFavoriteColors(moveFavorite(favorites, menuFor, 1));
            }}
          >
            Mover ▶
          </button>
          <button
            type="button"
            onClick={() => {
              setFavoriteColors(toggleFavorite(favorites, menuFor));
              closeMenu();
            }}
          >
            Quitar
          </button>
          <button type="button" onClick={closeMenu}>
            Listo
          </button>
        </div>
      )}
      <button
        type="button"
        className="tuw-fav__save"
        data-testid="tuw-fav-save"
        disabled={!canSave}
        onClick={() =>
          color && setFavoriteColors(toggleFavorite(favorites, color))
        }
      >
        ★ Guardar este color
      </button>
    </div>
  );
};

/** Estado del menú de la fila de favoritos + los gestos, listo para usar en un contenedor. */
export const useFavoritePicker = () => {
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const gestures = useFavoriteGestures(setMenuFor);
  return { menuFor, closeMenu: () => setMenuFor(null), gestures };
};
