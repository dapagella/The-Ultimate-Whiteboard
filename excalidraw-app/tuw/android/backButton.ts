/** Botón/gesto "Atrás" de Android: cierra lo que esté abierto; si no hay nada, manda la app al fondo. */
import { App } from "@capacitor/app";

const last = (selector: string) => {
  const all = document.querySelectorAll<HTMLElement>(selector);
  return all[all.length - 1] ?? null;
};

const escape = (target: Element) =>
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );

/** true si cerró algo. */
export const closeTopmost = (): boolean => {
  const modal = last(".Modal__content");
  if (modal) {
    escape(modal);
    return true;
  }
  const popup = last(
    '[data-testid="dropdown-menu"], .context-menu, [data-radix-popper-content-wrapper]',
  );
  if (popup) {
    escape(popup);
    return true;
  }
  const button =
    (last(".tuw-decor") && last('[data-testid="tuw-decor-open"]')) ||
    last('[data-testid="sidebar-close"]');
  if (button) {
    button.click();
    return true;
  }
  return false;
};

export const handleBackButton = () => {
  void App.addListener("backButton", () => {
    if (!closeTopmost()) {
      void App.minimizeApp();
    }
  });
};
