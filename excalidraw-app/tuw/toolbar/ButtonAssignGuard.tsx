import { Capacitor } from "@capacitor/core";
import {
  findAssignment,
  getHostToolbarItem,
  getToolbarAssignments,
  getToolbarState,
  isNativeToolId,
  useExcalidrawAPI,
} from "@excalidraw/excalidraw";
import { useEffect } from "react";

const ON_CANVAS = "canvas.interactive";
const SELF = Symbol("tuw-assigned-button");

/**
 * Botones del lápiz/mouse asignados a funciones de la barra (clic derecho sobre el botón → «Asignar un
 * botón…»). Si la función es una herramienta (p. ej. la manito) se activa mientras el botón está apretado
 * y al soltarlo se vuelve a la herramienta anterior; el editor hace el resto como siempre.
 * Si es otra cosa (eje, fórmula…), se ejecuta una vez al apretar.
 */
export const ButtonAssignGuard = () => {
  const api = useExcalidrawAPI();

  useEffect(() => {
    if (!api) {
      return;
    }
    // la app de PC se comporta como siempre: esto es para el S Pen
    const android = Capacitor.isNativePlatform();
    let prevTool: string | null = null;
    let firedFor: number | null = null; // pointerId de una acción de un solo toque ya ejecutada

    const onCanvas = (e: Event) =>
      !!(e.target as HTMLElement | null)?.closest?.(ON_CANVAS);

    const hasContact = (e: PointerEvent) =>
      e.pointerType === "pen" ? (e.buttons & 1) !== 0 || e.pressure > 0 : true;

    const switchTo = (tool: any) => {
      const current = api.getAppState().activeTool.type;
      if (current === tool) {
        return false;
      }
      prevTool ??= current;
      api.setActiveTool({ type: tool });
      return true;
    };

    const asPrimary = (e: PointerEvent) => {
      const copy = new PointerEvent("pointerdown", {
        bubbles: true,
        cancelable: true,
        composed: true,
        clientX: e.clientX,
        clientY: e.clientY,
        screenX: e.screenX,
        screenY: e.screenY,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        isPrimary: e.isPrimary,
        pressure: e.pressure,
        button: 0,
        buttons: 1,
      });
      (copy as any)[SELF] = true;
      return copy;
    };

    const restore = () => {
      if (prevTool !== null) {
        const t = prevTool;
        prevTool = null;
        // después de que el editor procese el pointerup
        window.setTimeout(() => api.setActiveTool({ type: t as any }), 0);
      }
    };

    const onPointer = (ev: Event) => {
      const e = ev as PointerEvent;
      // mientras se elige un botón, el toque es para el cartel de asignación
      if ((e as any)[SELF] || getToolbarState().assigning) {
        return;
      }
      const hit = findAssignment(getToolbarAssignments(), e);

      // soltó el botón en el aire: el próximo apretón vuelve a disparar la función
      if (android && !hit && firedFor === e.pointerId) {
        firedFor = null;
      }

      // Apoyar con un botón asignado: primero se cambia de herramienta. Si además llega como clic
      // derecho/medio, se repite como principal (el editor solo dibuja o borra con ese).
      if (
        android &&
        hit &&
        e.type === "pointerdown" &&
        isNativeToolId(hit.itemId) &&
        onCanvas(e)
      ) {
        const switching = switchTo(hit.itemId);
        if (!switching && e.button <= 0) {
          return;
        }
        e.stopImmediatePropagation();
        e.preventDefault();
        const target = e.target as EventTarget;
        const copy = asPrimary(e);
        if (switching) {
          // cuando termina de cambiar de herramienta
          window.setTimeout(() => target.dispatchEvent(copy), 0);
        } else {
          target.dispatchEvent(copy);
        }
        return;
      }

      if (prevTool !== null) {
        // soltó el botón y no hay punta apoyada, o (mouse / tableta que manda el botón como mouse)
        // levantó o soltó el botón: vuelve la herramienta anterior
        if (
          e.type === "pointercancel" ||
          (e.type === "pointerup" && e.pointerType !== "pen") ||
          (!hit && (e.pointerType !== "pen" || !hasContact(e)))
        ) {
          restore();
        }
        return;
      }

      if (e.type === "pointerup" || e.type === "pointercancel") {
        if (firedFor === e.pointerId) {
          firedFor = null;
        }
        return;
      }
      if (
        !hit ||
        (e.type !== "pointerdown" && e.type !== "pointermove") ||
        !onCanvas(e)
      ) {
        return;
      }

      if (isNativeToolId(hit.itemId)) {
        const current = api.getAppState().activeTool.type;
        if (current !== hit.itemId) {
          prevTool = current;
          api.setActiveTool({ type: hit.itemId });
          // botón que llega como clic derecho/medio del mouse: el editor solo dibuja con el principal,
          // así que se repite el toque ya con el botón principal cuando termina de cambiar de herramienta
          if (
            e.type === "pointerdown" &&
            e.pointerType !== "pen" &&
            e.button > 0
          ) {
            e.stopImmediatePropagation();
            e.preventDefault();
            window.setTimeout(() => {
              const c = new PointerEvent("pointerdown", {
                bubbles: true,
                cancelable: true,
                composed: true,
                clientX: e.clientX,
                clientY: e.clientY,
                screenX: e.screenX,
                screenY: e.screenY,
                pointerId: e.pointerId,
                pointerType: e.pointerType,
                isPrimary: e.isPrimary,
                button: 0,
                buttons: 1,
              });
              (c as any)[SELF] = true;
              (e.target as EventTarget).dispatchEvent(c);
            }, 0);
          }
        }
        return;
      }

      // acción de un solo toque (ejes, fórmula…)
      e.stopImmediatePropagation();
      e.preventDefault();
      if (firedFor !== e.pointerId) {
        firedFor = e.pointerId;
        getHostToolbarItem(hit.itemId)?.onSelect();
      }
    };

    // el botón del costado también dispara "contextmenu": se tapa si está asignado
    const onContextMenu = (e: Event) => {
      const pe = e as PointerEvent;
      if (
        onCanvas(e) &&
        (prevTool !== null ||
          (pe.pointerType === "pen" &&
            Object.keys(getToolbarAssignments()).includes("pen:2")))
      ) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    };

    const types = [
      "pointerdown",
      "pointermove",
      "pointerup",
      "pointercancel",
    ] as const;
    types.forEach((t) => window.addEventListener(t, onPointer, true));
    window.addEventListener("contextmenu", onContextMenu, true);
    return () => {
      types.forEach((t) => window.removeEventListener(t, onPointer, true));
      window.removeEventListener("contextmenu", onContextMenu, true);
      prevTool = null;
    };
  }, [api]);

  return null;
};
