/**
 * En Android (Capacitor) no existe Electron: acá se arma el mismo `window.tuw` que expone el preload de
 * escritorio, pero sobre el almacenamiento de la app. Así el resto de la interfaz no se entera.
 */
import { App } from "@capacitor/app";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

import {
  WorkspaceError,
  splitRelPath,
} from "../../../desktop/src/workspace/pathsPure";
import {
  argContent,
  argString,
  argVersion,
  toResult,
} from "../../../desktop/src/workspace/result";

import { handleBackButton } from "./backButton";
import { openSharedFiles } from "./openFile";
import { createAndroidUpdater } from "./updater";
import { WORKSPACE_DIR, capacitorFs, ensureWorkspaceRoot } from "./capacitorFs";
import { AndroidWorkspaceStore } from "./workspaceStore";

import type { TuwApi } from "../../../desktop/src/api";
import type {
  ExportRequest,
  FetchedImage,
  Result,
} from "../../../desktop/src/workspace/types";

const ink = registerPlugin<{
  recognizeInk: (o: { lines: number[][][][] }) => Promise<{ text: string[] }>;
}>("TuwNative");

const LAST_SHEET_KEY = "tuw.android.lastSheet";
const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

const safeFileName = (name: string, ext: string) => {
  const base =
    (name || "Hoja")
      // eslint-disable-next-line no-control-regex
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
      .replace(/\.(png|svg|excalidraw|json|pdf)$/i, "")
      .trim()
      .slice(0, 100) || "Hoja";
  return `${base}.${ext}`;
};
const EXT = { png: "png", svg: "svg", json: "excalidraw", pdf: "pdf" } as const;

const bytesToBase64 = (buf: ArrayBuffer) => {
  let bin = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
};

/** Guarda lo exportado en la caché de la app y abre el menú "Compartir" (Drive, Archivos, WhatsApp…). */
const saveExport = async (req: ExportRequest) => {
  const name = safeFileName(req.suggestedName, EXT[req.format]);
  const isText = req.format === "svg" || req.format === "json";
  const written = await Filesystem.writeFile({
    path: `exports/${name}`,
    directory: Directory.Cache,
    data: req.content,
    ...(isText ? { encoding: Encoding.UTF8 } : {}),
    recursive: true,
  });
  try {
    await Share.share({ title: name, files: [written.uri] });
  } catch {
    // cerró el menú sin elegir: no es un error
    return { saved: false as const };
  }
  return { saved: true as const, path: name };
};

const fetchImage = async (url: string): Promise<FetchedImage> => {
  if (typeof url !== "string" || !/^https?:\/\//i.test(url)) {
    throw new WorkspaceError("INVALID_OPERATION", "La dirección no es válida.");
  }
  const res = await fetch(url);
  if (!res.ok) {
    throw new WorkspaceError("IO_ERROR", "No se pudo descargar la imagen.");
  }
  const buf = await res.arrayBuffer();
  if (buf.byteLength > MAX_IMAGE_BYTES) {
    throw new WorkspaceError(
      "INVALID_OPERATION",
      "La imagen es demasiado grande.",
    );
  }
  const mimeType = (res.headers.get("content-type") ?? "").split(";")[0].trim();
  if (!/^image\/(png|jpeg|gif|webp|svg\+xml)$/.test(mimeType)) {
    throw new WorkspaceError(
      "INVALID_OPERATION",
      "Eso no es una imagen compatible.",
    );
  }
  return {
    mimeType,
    base64: bytesToBase64(buf),
    bytes: buf.byteLength,
    name: decodeURIComponent(
      new URL(url).pathname.split("/").pop() || "imagen",
    ),
  };
};

export const installAndroidApi = async () => {
  if (!Capacitor.isNativePlatform() || (window as any).tuw) {
    return;
  }
  await ensureWorkspaceRoot();
  const store = new AndroidWorkspaceStore(capacitorFs);
  await store.init();
  await store.purgeTrash().catch(() => {});

  let lastSheet: string | null = null;
  try {
    lastSheet = localStorage.getItem(LAST_SHEET_KEY);
  } catch {
    // sin almacenamiento
  }

  const beforeClose = new Set<() => Promise<void> | void>();
  const flush = () => Promise.all([...beforeClose].map((cb) => cb()));
  // al minimizar o cambiar de app se guarda lo pendiente (Android puede cerrar la app sin avisar)
  void App.addListener("pause", () => void flush());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      void flush();
    }
  });

  handleBackButton();
  await openSharedFiles(store, flush, (path) => {
    lastSheet = path;
    localStorage.setItem(LAST_SHEET_KEY, path);
  }).catch(() => {});

  const api: TuwApi = {
    getAppInfo: async () => {
      const info = await App.getInfo();
      return {
        name: info.name,
        version: info.version,
        platform: "android",
        isPackaged: true,
      };
    },
    workspace: {
      getInfo: () => toResult(async () => ({ root: WORKSPACE_DIR, lastSheet })),
      chooseRoot: async () => ({ ok: true, value: null } as Result<null>),
      list: () => toResult(() => store.list()),
      createFolder: (p, n) =>
        toResult(() =>
          store.createFolder(argString(p, "parent"), argString(n, "name", 500)),
        ),
      createSheet: (p, n) =>
        toResult(() =>
          store.createSheet(argString(p, "parent"), argString(n, "name", 500)),
        ),
      rename: (p, n) =>
        toResult(() =>
          store.rename(argString(p, "path"), argString(n, "name", 500)),
        ),
      move: (p, d) =>
        toResult(() =>
          store.move(argString(p, "path"), argString(d, "destFolder")),
        ),
      duplicateSheet: (p) =>
        toResult(() => store.duplicateSheet(argString(p, "path"))),
      readSheet: (p) => toResult(() => store.readSheet(argString(p, "path"))),
      writeSheet: (p, content, expected, force) =>
        toResult(() =>
          store.writeSheet(
            argString(p, "path"),
            argContent(content),
            argVersion(expected),
            { force: force === true },
          ),
        ),
      trash: (p) => toResult(() => store.trash(argString(p, "path"))),
      listTrash: () => toResult(() => store.listTrash()),
      restoreTrash: (id) =>
        toResult(() => store.restoreTrash(argString(id, "id", 100))),
      deleteTrashForever: (id) =>
        toResult(async () => {
          await store.deleteTrashForever(argString(id, "id", 100));
          return null;
        }),
      setLastSheet: (p) =>
        toResult(async () => {
          if (p !== null) {
            splitRelPath(argString(p, "path"));
          }
          lastSheet = p;
          try {
            if (p === null) {
              localStorage.removeItem(LAST_SHEET_KEY);
            } else {
              localStorage.setItem(LAST_SHEET_KEY, p);
            }
          } catch {
            // sin almacenamiento
          }
          return null;
        }),
    },
    fetchImage: (url) => toResult(() => fetchImage(url)),
    saveExport: (req) => toResult(() => saveExport(req)),
    recognizeHandwriting: (lines) =>
      toResult(async () => {
        try {
          return (await ink.recognizeInk({ lines })).text;
        } catch (e: any) {
          throw new WorkspaceError("INVALID_OPERATION", e.message);
        }
      }),
    updater: createAndroidUpdater(),
    onBeforeClose: (cb) => {
      beforeClose.add(cb);
      return () => beforeClose.delete(cb);
    },
  };
  (window as any).tuw = api;
};
