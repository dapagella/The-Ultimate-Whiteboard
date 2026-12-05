import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";

import type { AndroidFs, FsEntry } from "./workspaceStore";

/** Carpeta de la app donde viven las hojas (dentro del almacenamiento propio de la app). */
export const WORKSPACE_DIR = "TheUltimateWhiteboard";

const full = (p: string) => (p ? `${WORKSPACE_DIR}/${p}` : WORKSPACE_DIR);
const opts = (p: string) => ({ path: full(p), directory: Directory.Data });

const isMissing = (e: unknown) =>
  /does not exist|not exist|no such file|not found/i.test(
    String((e as { message?: string })?.message ?? e),
  );

/** El almacenamiento de la app (no hace falta pedir permisos en ninguna versión de Android). */
export const capacitorFs: AndroidFs = {
  async stat(p) {
    try {
      const s = await Filesystem.stat(opts(p));
      return {
        name: p.split("/").pop() ?? "",
        type: s.type === "directory" ? "dir" : "file",
        size: s.size,
        mtimeMs: s.mtime,
      };
    } catch (e) {
      if (isMissing(e)) {
        return null;
      }
      throw e;
    }
  },
  async readdir(p) {
    const res = await Filesystem.readdir(opts(p));
    return res.files.map(
      (f): FsEntry => ({
        name: f.name,
        type: f.type === "directory" ? "dir" : "file",
        size: f.size,
        mtimeMs: f.mtime,
      }),
    );
  },
  async readText(p) {
    const res = await Filesystem.readFile({
      ...opts(p),
      encoding: Encoding.UTF8,
    });
    return typeof res.data === "string" ? res.data : await res.data.text();
  },
  async writeText(p, data) {
    await Filesystem.writeFile({
      ...opts(p),
      data,
      encoding: Encoding.UTF8,
      recursive: true,
    });
  },
  async mkdir(p) {
    await Filesystem.mkdir({ ...opts(p), recursive: true });
  },
  async rename(from, to) {
    await Filesystem.rename({
      from: full(from),
      to: full(to),
      directory: Directory.Data,
      toDirectory: Directory.Data,
    });
  },
  async rm(p) {
    const st = await capacitorFs.stat(p);
    if (!st) {
      return;
    }
    if (st.type === "dir") {
      await Filesystem.rmdir({ ...opts(p), recursive: true });
    } else {
      await Filesystem.deleteFile(opts(p));
    }
  },
};

export const ensureWorkspaceRoot = async () => {
  try {
    await Filesystem.mkdir({
      path: WORKSPACE_DIR,
      directory: Directory.Data,
      recursive: true,
    });
  } catch {
    // ya existía
  }
};
