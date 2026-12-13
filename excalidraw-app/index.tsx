import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";

import ExcalidrawApp from "./App";
import { installAndroidApi } from "./tuw/android/installAndroid";
import { loadCustomFonts } from "./tuw/fonts/customFonts";
import "./tuw/pen/nativePenButton";

// the entry's JavaScript and CSS loaded and ran (`scripts/stats/perf.mjs`)
performance.mark("excalidraw:app-start");

window.__EXCALIDRAW_SHA__ = import.meta.env.VITE_APP_GIT_SHA;
const rootElement = document.getElementById("root")!;
const root = createRoot(rootElement);
// La app de escritorio sirve todo desde el disco: no necesita service worker.
if (import.meta.env.VITE_TUW_DESKTOP !== "true") {
  registerSW();
}
// En Android se arma `window.tuw` (hojas en archivos) ANTES de dibujar la app
void loadCustomFonts().catch(() => {});
void installAndroidApi()
  .catch(() => {})
  .then(() =>
    root.render(
      <StrictMode>
        <ExcalidrawApp />
      </StrictMode>,
    ),
  );
