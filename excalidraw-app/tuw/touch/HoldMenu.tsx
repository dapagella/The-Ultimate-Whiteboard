import { useExcalidrawAPI } from "@excalidraw/excalidraw";
import { useEffect } from "react";

import { installLongPress } from "./longPress";

export const HoldMenu = () => {
  const api = useExcalidrawAPI();
  useEffect(
    () =>
      api
        ? installLongPress(() => api.getAppState().activeTool.type)
        : undefined,
    [api],
  );
  return null;
};
