import clsx from "clsx";
import { createContext, useContext, useRef, useState } from "react";

import {
  COLOR_TOP_PICKS_SLOTS,
  THEME,
  toDisplayColor,
} from "@excalidraw/common";

import type { ColorRole } from "@excalidraw/common";

import type { Theme } from "@excalidraw/element/types";

import {
  isFavorite,
  moveFavorite,
  setFavoriteColors,
  toggleFavorite,
  useFavoriteColors,
} from "../../scene/favoriteColors";

import PickerHeading from "./PickerHeading";

const LONG_PRESS_MS = 550;

/** Los colores fijados en la barra (null donde la barra no se puede cambiar). */
export const PinnedColorsContext = createContext<{
  picks: readonly string[];
  setPicks: (picks: readonly string[]) => void;
} | null>(null);

/**
 * Clic derecho (PC) o mantener apretado (tablet) sobre un color con `data-color`: abre el menú
 * para guardarlo como favorito, fijarlo en la barra, moverlo o quitarlo.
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
    onFavoriteMenu(color);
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
  const pinned = useContext(PinnedColorsContext);
  const menuIsFavorite = !!menuFor && isFavorite(favorites, menuFor);
  const isPinned = !!menuFor && !!pinned?.picks.includes(menuFor);
  const isFull = !!pinned && pinned.picks.length >= COLOR_TOP_PICKS_SLOTS;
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
        <div
          className="tuw-fav__menu"
          role="menu"
          // el color apretado puede estar abajo: que el menú quede a la vista
          ref={(el) => el?.scrollIntoView?.({ block: "nearest" })}
        >
          <span
            className="tuw-fav__swatch"
            style={{ background: menuFor }}
            title={menuFor}
          />
          {menuIsFavorite ? (
            <>
              <button
                type="button"
                onClick={() =>
                  setFavoriteColors(moveFavorite(favorites, menuFor, -1))
                }
              >
                ◀ Mover
              </button>
              <button
                type="button"
                onClick={() =>
                  setFavoriteColors(moveFavorite(favorites, menuFor, 1))
                }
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
                Quitar de favoritos
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={!menuFor.startsWith("#")}
              onClick={() => {
                setFavoriteColors(toggleFavorite(favorites, menuFor));
                closeMenu();
              }}
            >
              ★ Favorito
            </button>
          )}
          {pinned && (
            <button
              type="button"
              disabled={isPinned || isFull}
              onClick={() => {
                pinned.setPicks([...pinned.picks, menuFor]);
                closeMenu();
              }}
            >
              {isPinned
                ? "📌 Ya está fijado"
                : isFull
                ? "📌 Barra llena: sacá uno"
                : "📌 Fijar en la barra"}
            </button>
          )}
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
