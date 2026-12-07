/** "Abrir con": copia la hoja recibida a Mis hojas y la deja abierta. */
import { App } from "@capacitor/app";

import { parseScene } from "../workspace/sceneFile";

import { TuwNative } from "./native";

import type { AndroidWorkspaceStore } from "./workspaceStore";

const SEEN_KEY = "tuw.android.openedFile";

export const sheetNameFrom = (fileName: string) =>
  fileName
    .replace(/\.(excalidraw|json)$/i, "")
    // eslint-disable-next-line no-control-regex
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/^[.\s]+|[.\s]+$/g, "")
    .slice(0, 100) || "Hoja recibida";

export const importSharedFile = async (
  store: Pick<AndroidWorkspaceStore, "createSheet">,
  uri: string,
) => {
  const file = await TuwNative.readSharedFile({ uri });
  parseScene(file.content); // si no es una hoja, lanza y no se guarda nada
  const created = await store.createSheet(
    "",
    sheetNameFrom(file.name),
    file.content,
  );
  return created.path;
};

export const openSharedFiles = async (
  store: Pick<AndroidWorkspaceStore, "createSheet">,
  flush: () => Promise<unknown>,
  setLastSheet: (path: string) => void,
) => {
  const open = async (uri: string) => {
    if (!uri.startsWith("content:")) {
      return false;
    }
    sessionStorage.setItem(SEEN_KEY, uri);
    try {
      await flush();
      setLastSheet(await importSharedFile(store, uri));
      return true;
    } catch {
      window.alert("Ese archivo no se pudo abrir como hoja.");
      return false;
    }
  };

  // app cerrada: se importa antes de dibujar la pantalla (una sola vez, no en cada recarga)
  const launch = (await App.getLaunchUrl())?.url;
  if (launch && sessionStorage.getItem(SEEN_KEY) !== launch) {
    await open(launch);
  }
  // app ya abierta: se recarga para mostrar la hoja nueva
  void App.addListener("appUrlOpen", async ({ url }) => {
    if (await open(url)) {
      window.location.reload();
    }
  });
};
