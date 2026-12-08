import type { CapacitorConfig } from "@capacitor/cli";

/** Android: la misma app web (build de excalidraw-app) dentro de un WebView. */
const config: CapacitorConfig = {
  appId: "app.theultimatewhiteboard",
  appName: "The Ultimate Whiteboard",
  webDir: "excalidraw-app/build",
  android: { allowMixedContent: false },
  plugins: {
    // los márgenes de las barras del sistema los aplica MainActivity
    SystemBars: { insetsHandling: "disable" },
    // las imágenes "desde URL" se bajan sin las restricciones CORS del WebView
    CapacitorHttp: { enabled: true },
  },
};

export default config;
