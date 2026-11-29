import clsx from "clsx";

import {
  applyDarkModeFilter,
  applyStrokeDarkModeFilter,
  COLOR_OUTLINE_CONTRAST_THRESHOLD,
  DEFAULT_CANVAS_BACKGROUND_PICKS,
  DEFAULT_ELEMENT_BACKGROUND_PICKS,
  DEFAULT_ELEMENT_STROKE_PICKS,
  isColorDark,
  THEME,
} from "@excalidraw/common";

import type { Theme } from "@excalidraw/element/types";

import { useUIAppState } from "../../context/ui-appState";
import { t } from "../../i18n";
import { TopPicksContextMenu } from "../TopPicksDnD/TopPicksContextMenu";
import {
  getTopPickReorderOffset,
  TopPicksDnDOutline,
} from "../TopPicksDnD/topPicksDnD";

import { useExcalidrawSetAppState } from "../App";

import { useColorPickerDnD } from "./colorTopPicksDnD";

import type { ColorPickerType } from "./colorPickerUtils";

interface TopPicksProps {
  theme: Theme;
  onChange: (color: string) => void;
  type: ColorPickerType;
  activeColor: string | null;
  topPicks?: readonly string[];
  /** present when the strip is user-customizable — enables the right-click
   * context menu resetting the strip to its default picks */
  onReset?: () => void;
  /** whether custom picks are currently applied (enables the reset item) */
  isCustomized?: boolean;
}

export const TopPicks = ({
  theme,
  onChange,
  type,
  activeColor,
  topPicks,
  onReset,
  isCustomized,
}: TopPicksProps) => {
  const dnd = useColorPickerDnD();
  const dragState = dnd?.dragState ?? null;
  const uiAppState = useUIAppState();
  const setAppState = useExcalidrawSetAppState();
  // TUW: color multicolor (arcoíris) para el dibujo libre
  const showRainbow =
    type === "elementStroke" && uiAppState.activeTool.type === "freedraw";
  const rainbowOn = showRainbow && !!uiAppState.tuwStroke?.rainbow;

  let colors;
  if (type === "elementStroke") {
    colors = DEFAULT_ELEMENT_STROKE_PICKS;
  }

  if (type === "elementBackground") {
    colors = DEFAULT_ELEMENT_BACKGROUND_PICKS;
  }

  if (type === "canvasBackground") {
    colors = DEFAULT_CANVAS_BACKGROUND_PICKS;
  }

  // this one can overwrite defaults
  if (topPicks) {
    colors = topPicks;
  }

  if (!colors) {
    console.error("Invalid type for TopPicks");
    return null;
  }

  return (
    <TopPicksContextMenu
      onReset={onReset}
      isCustomized={!!isCustomized}
      resetLabel={t("colorPicker.resetTopPicks")}
    >
      <div
        className={clsx("color-picker__top-picks top-picks-dnd", {
          "is-dnd-active": !!dragState,
        })}
        ref={dnd?.setStripEl}
      >
        {dragState && <TopPicksDnDOutline />}
        {colors.map((color: string, index: number) => {
          const reorderOffset = getTopPickReorderOffset(dragState, index);
          const displayColor = (
            type === "elementStroke"
              ? applyStrokeDarkModeFilter
              : applyDarkModeFilter
          )(color, theme === THEME.DARK);
          return (
            <button
              className={clsx("color-picker__button top-picks-dnd__pick", {
                active: color === activeColor,
                "is-transparent": color === "transparent" || !color,
                "has-outline": !isColorDark(
                  color,
                  COLOR_OUTLINE_CONTRAST_THRESHOLD,
                ),
                "is-dnd-source":
                  dragState?.origin.kind === "pick" &&
                  dragState.origin.index === index,
                "is-dnd-target":
                  dragState?.origin.kind === "source" &&
                  dragState.overIndex === index,
                "is-dnd-duplicate": dragState?.duplicateIndex === index,
              })}
              style={{
                "--swatch-color": displayColor,
                transform: reorderOffset
                  ? `translateX(${reorderOffset}px)`
                  : undefined,
              }}
              key={color}
              type="button"
              title={color}
              onClick={() => {
                onChange(color);
                // después del cambio de color (que reescribe el estado): se apaga el arcoíris
                if (type === "elementStroke" && uiAppState.tuwStroke?.rainbow) {
                  setAppState((s) => ({
                    tuwStroke: { ...s.tuwStroke, rainbow: false },
                  }));
                }
              }}
              onPointerDown={
                dnd
                  ? (event) => dnd.startPickDrag(event, index, color)
                  : undefined
              }
              data-testid={`color-top-pick-${color}`}
              data-top-pick-index={index}
            >
              <div className="color-picker__button-outline" />
            </button>
          );
        })}
        {showRainbow && (
          <button
            className={clsx("color-picker__button tuw-rainbow-pick", {
              active: rainbowOn,
            })}
            type="button"
            title="Multicolor (arcoíris)"
            aria-label="Multicolor (arcoíris)"
            aria-pressed={rainbowOn}
            data-testid="color-top-pick-rainbow"
            onClick={() =>
              setAppState((s) => ({
                tuwStroke: { ...s.tuwStroke, rainbow: !s.tuwStroke.rainbow },
              }))
            }
          >
            <div className="color-picker__button-outline" />
          </button>
        )}
      </div>
    </TopPicksContextMenu>
  );
};
