import { closeTopmost } from "../backButton";
import { sheetNameFrom } from "../openFile";
import { isNewer } from "../updater";

describe("android", () => {
  it("compara versiones por número", () => {
    expect(isNewer("0.10.0", "0.9.9")).toBe(true);
    expect(isNewer("0.2.1", "0.2.0")).toBe(true);
    expect(isNewer("0.2.0", "0.2.0")).toBe(false);
    expect(isNewer("0.1.9", "0.2.0")).toBe(false);
  });

  it("arma un nombre de hoja seguro", () => {
    expect(sheetNameFrom("Apuntes: mate/1.excalidraw")).toBe("Apuntes_ mate_1");
    expect(sheetNameFrom("..excalidraw")).toBe("Hoja recibida");
  });

  it("Atrás cierra el diálogo antes que el panel", () => {
    document.body.innerHTML =
      '<div class="Modal__content"></div><button data-testid="sidebar-close"></button>';
    const onKey = vi.fn();
    const onClick = vi.fn();
    document.querySelector("div")!.addEventListener("keydown", onKey);
    document.querySelector("button")!.addEventListener("click", onClick);

    expect(closeTopmost()).toBe(true);
    expect(onKey).toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();

    document.querySelector("div")!.remove();
    expect(closeTopmost()).toBe(true);
    expect(onClick).toHaveBeenCalled();

    document.body.innerHTML = "";
    expect(closeTopmost()).toBe(false);
  });
});
