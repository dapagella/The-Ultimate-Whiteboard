import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { getTuw } from "../workspace/desktopApi";
import { parseScene } from "../workspace/sceneFile";
import { getSheetSession } from "../workspace/session";

import { buildSheetsPdf } from "./exportSheet";

import type { SheetData } from "./exportSheet";

/** Lee las hojas elegidas y las guarda como un solo PDF. false = se canceló al guardar. */
export const exportSheetsAsPdf = async (
  paths: string[],
  api: ExcalidrawImperativeAPI,
): Promise<boolean> => {
  const tuw = getTuw()!;
  await getSheetSession()?.flush();
  const dark = api.getAppState().theme === "dark";
  const sheets: SheetData[] = [];
  for (const path of paths) {
    const read = await tuw.workspace.readSheet(path);
    if (!read.ok) {
      throw new Error(read.error.message);
    }
    const data = parseScene(read.value.content);
    sheets.push({
      elements: data.elements ?? [],
      appState: data.appState ?? {},
      files: data.files ?? {},
      dark,
    });
  }
  const first = paths[0]
    .split("/")
    .pop()!
    .replace(/\.excalidraw$/i, "");
  const res = await tuw.saveExport({
    suggestedName:
      paths.length > 1 ? `${first} y ${paths.length - 1} más` : first,
    format: "pdf",
    content: await buildSheetsPdf(sheets),
  });
  if (!res.ok) {
    throw new Error(res.error.message);
  }
  return res.value.saved;
};
