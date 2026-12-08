import { ContextMenu } from "radix-ui";
import { useState } from "react";

import { useExcalidrawContainer, useExcalidrawSetAppState } from "../App";

import type { ReactElement } from "react";

/**
 * right-click context menu of a customizable top-picks strip, resetting it
 * to its default picks. Renders the strip as-is when not customizable.
 */
export const TopPicksContextMenu = ({
  children,
  onReset,
  isCustomized,
  resetLabel,
  pickItems,
}: {
  /** the strip (must accept a ref — used as the menu trigger) */
  children: ReactElement;
  /** present when the strip is user-customizable */
  onReset?: () => void;
  /** whether custom picks are currently applied (enables the reset item) */
  isCustomized: boolean;
  resetLabel: string;
  /** acciones sobre el color o letra que se mantuvo apretado */
  pickItems?: (index: number) => {
    label: string;
    disabled?: boolean;
    onSelect: () => void;
  }[];
}) => {
  const { container } = useExcalidrawContainer();
  const setAppState = useExcalidrawSetAppState();
  const [index, setIndex] = useState<number | null>(null);
  const remember = (event: { target: EventTarget }) => {
    const pick = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-top-pick-index]",
    );
    setIndex(pick ? Number(pick.dataset.topPickIndex) : null);
  };

  if (!onReset) {
    return children;
  }

  return (
    <ContextMenu.Root
      // que el menú no quede encima de otro desplegable abierto
      onOpenChange={(open) => open && setAppState({ openPopup: null })}
    >
      <ContextMenu.Trigger
        asChild
        onPointerDownCapture={remember}
        onContextMenuCapture={remember}
      >
        {children}
      </ContextMenu.Trigger>
      <ContextMenu.Portal container={container}>
        <ContextMenu.Content
          className="top-picks-dnd__context-menu"
          style={{ zIndex: "var(--zIndex-ui-styles-popup)" }}
        >
          {index !== null &&
            pickItems?.(index).map((item) => (
              <ContextMenu.Item
                key={item.label}
                className="top-picks-dnd__context-menu-item"
                disabled={item.disabled}
                onSelect={item.onSelect}
              >
                {item.label}
              </ContextMenu.Item>
            ))}
          <ContextMenu.Item
            className="top-picks-dnd__context-menu-item"
            disabled={!isCustomized}
            onSelect={onReset}
          >
            {resetLabel}
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
};
