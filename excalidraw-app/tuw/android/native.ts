import { registerPlugin } from "@capacitor/core";

import type { PluginListenerHandle } from "@capacitor/core";

/** android/app/src/main/java/app/theultimatewhiteboard/TuwNativePlugin.java */
export const TuwNative = registerPlugin<{
  installApk: (o: { url: string }) => Promise<void>;
  readSharedFile: (o: {
    uri: string;
  }) => Promise<{ name: string; content: string }>;
  addListener: (
    event: "progress",
    cb: (e: { percent: number }) => void,
  ) => Promise<PluginListenerHandle>;
}>("TuwNative");
