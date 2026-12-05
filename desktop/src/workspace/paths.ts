/**
 * Rutas del espacio de trabajo para el proceso principal de Electron (usa `node:path`).
 * Todo lo demás vive en `pathsPure.ts` y se re-exporta acá.
 */
import path from "node:path";

import { WorkspaceError, splitRelPath } from "./pathsPure";

export * from "./pathsPure";

/** Ruta relativa → ruta absoluta DENTRO de `root`. Lanza si intenta salir. */
export const resolveInWorkspace = (
  root: string,
  rel: string,
  opts: { allowInternal?: boolean } = {},
): string => {
  const segments = splitRelPath(rel, opts);
  const absRoot = path.resolve(root);
  const abs = path.resolve(absRoot, ...segments);
  if (abs !== absRoot && !abs.startsWith(absRoot + path.sep)) {
    throw new WorkspaceError(
      "OUTSIDE_WORKSPACE",
      "La ruta está fuera del espacio de trabajo.",
    );
  }
  return abs;
};
