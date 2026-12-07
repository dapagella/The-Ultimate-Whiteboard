/** "Buscar actualizaciones" en Android: mira el último Release de GitHub, baja el APK y abre el instalador. */
import { App } from "@capacitor/app";

import { TuwNative } from "./native";

import type { TuwApi, UpdateStatus } from "../../../desktop/src/api";

const LATEST =
  "https://api.github.com/repos/dapagella/The-Ultimate-Whiteboard/releases/latest";

export const isNewer = (candidate: string, current: string) => {
  const a = candidate.split(".").map(Number);
  const b = current.split(".").map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff !== 0) {
      return diff > 0;
    }
  }
  return false;
};

export const createAndroidUpdater = (): TuwApi["updater"] => {
  let status: UpdateStatus = { state: "idle" };
  let apkUrl = "";

  const found = (version: string, message?: string): UpdateStatus => ({
    state: "ready",
    version,
    message: message ?? `Hay una versión nueva: ${version}.`,
  });

  return {
    getStatus: async () => status,
    check: async () => {
      if (status.state === "downloading") {
        return status;
      }
      status = { state: "checking" };
      try {
        const res = await fetch(LATEST);
        if (!res.ok) {
          throw new Error(String(res.status));
        }
        const release = await res.json();
        const version = String(release.tag_name ?? "").replace(/^v/, "");
        const apk = release.assets?.find((a: any) => a.name?.endsWith(".apk"));
        if (apk && isNewer(version, (await App.getInfo()).version)) {
          apkUrl = apk.browser_download_url;
          status = found(version);
        } else {
          status = { state: "up-to-date" };
        }
      } catch {
        status = {
          state: "error",
          message:
            "No se pudo buscar actualizaciones. Revisá tu conexión a internet.",
        };
      }
      return status;
    },
    install: async () => {
      if (status.state !== "ready") {
        return;
      }
      const version = status.version!;
      status = { state: "downloading", version, percent: 0 };
      const progress = await TuwNative.addListener("progress", (e) => {
        status = { state: "downloading", version, percent: e.percent };
      });
      try {
        await TuwNative.installApk({ url: apkUrl });
        // si se cancela el instalador, el botón sigue ahí para reintentar
        status = found(
          version,
          'Tocá "Instalar" en la ventana de Android. Si la cerraste, tocá Actualizar otra vez.',
        );
      } catch (error: any) {
        status = found(version, error?.message);
      } finally {
        void progress.remove();
      }
    },
  };
};

/** ☰ → Actualizar: busca y, si hay versión nueva, la baja y abre el instalador, sin más botones. */
export const updateNow = async (
  updater: TuwApi["updater"],
  notify: (message: string, sticky?: boolean) => void,
) => {
  notify("Buscando actualizaciones…", true);
  const found = await updater.check();
  if (found.state !== "ready") {
    notify(
      found.state === "up-to-date"
        ? "Ya tenés la última versión."
        : found.message ?? "Ya se está descargando la actualización.",
    );
    return;
  }
  const label = `Descargando la versión ${found.version}`;
  notify(`${label}…`, true);
  const timer = window.setInterval(async () => {
    const s = await updater.getStatus();
    if (s.state === "downloading") {
      notify(`${label} (${s.percent ?? 0} %)…`, true);
    }
  }, 700);
  try {
    await updater.install();
  } finally {
    window.clearInterval(timer);
  }
  notify((await updater.getStatus()).message ?? "");
};
