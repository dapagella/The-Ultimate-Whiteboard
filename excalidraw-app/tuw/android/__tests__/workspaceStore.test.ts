import { describe, expect, it } from "vitest";

import { AndroidWorkspaceStore } from "../workspaceStore";

import type { AndroidFs, FsEntry } from "../workspaceStore";

/** Sistema de archivos en memoria: carpetas = prefijos, archivos = textos. */
const memFs = (): AndroidFs => {
  const files = new Map<string, { data: string; mtimeMs: number }>();
  const dirs = new Set<string>([""]);
  let clock = 1000;
  const parent = (p: string) => p.split("/").slice(0, -1).join("/");
  const name = (p: string) => p.split("/").pop() ?? "";
  return {
    async stat(p): Promise<FsEntry | null> {
      if (dirs.has(p)) {
        return { name: name(p), type: "dir", size: 0, mtimeMs: 0 };
      }
      const f = files.get(p);
      return f
        ? {
            name: name(p),
            type: "file",
            size: f.data.length,
            mtimeMs: f.mtimeMs,
          }
        : null;
    },
    async readdir(p) {
      if (!dirs.has(p)) {
        throw new Error("does not exist");
      }
      const out: FsEntry[] = [];
      for (const d of dirs) {
        if (d && parent(d) === p) {
          out.push({ name: name(d), type: "dir", size: 0, mtimeMs: 0 });
        }
      }
      for (const [f, v] of files) {
        if (parent(f) === p) {
          out.push({
            name: name(f),
            type: "file",
            size: v.data.length,
            mtimeMs: v.mtimeMs,
          });
        }
      }
      return out;
    },
    async readText(p) {
      const f = files.get(p);
      if (!f) {
        throw new Error("does not exist");
      }
      return f.data;
    },
    async writeText(p, data) {
      files.set(p, { data, mtimeMs: ++clock });
    },
    async mkdir(p) {
      dirs.add(p);
    },
    async rename(from, to) {
      if (files.has(from)) {
        files.set(to, files.get(from)!);
        files.delete(from);
        return;
      }
      for (const d of [...dirs]) {
        if (d === from || d.startsWith(`${from}/`)) {
          dirs.delete(d);
          dirs.add(to + d.slice(from.length));
        }
      }
      for (const [f, v] of [...files]) {
        if (f.startsWith(`${from}/`)) {
          files.delete(f);
          files.set(to + f.slice(from.length), v);
        }
      }
    },
    async rm(p) {
      files.delete(p);
      for (const d of [...dirs]) {
        if (d === p || d.startsWith(`${p}/`)) {
          dirs.delete(d);
        }
      }
      for (const f of [...files.keys()]) {
        if (f.startsWith(`${p}/`)) {
          files.delete(f);
        }
      }
    },
  };
};

const make = async () => {
  let t = 1_000_000;
  const store = new AndroidWorkspaceStore(memFs(), () => (t += 10 * 60 * 1000));
  await store.init();
  return store;
};

describe("almacén de Android", () => {
  it("crea carpetas y hojas y las lista ordenadas, sin mostrar lo interno", async () => {
    const s = await make();
    await s.createFolder("", "Mate");
    await s.createSheet("Mate", "Álgebra");
    await s.createSheet("", "Suelta");
    const tree = await s.list();
    expect(tree.map((n) => `${n.type}:${n.name}`)).toEqual([
      "folder:Mate",
      "sheet:Suelta",
    ]);
    const mate = tree[0];
    expect(mate.type === "folder" && mate.children.map((c) => c.name)).toEqual([
      "Álgebra",
    ]);
  });

  it("no pisa nombres repetidos y rechaza nombres inválidos", async () => {
    const s = await make();
    await s.createSheet("", "Hoja");
    expect((await s.createSheet("", "Hoja")).path).toBe("Hoja (2).excalidraw");
    await expect(s.createFolder("", "a/b")).rejects.toMatchObject({
      code: "INVALID_NAME",
    });
    await expect(s.createFolder("", ".tuw")).rejects.toMatchObject({
      code: "INVALID_NAME",
    });
  });

  it("guarda, detecta cambios externos y permite forzar", async () => {
    const s = await make();
    const { path, version } = await s.createSheet("", "A");
    const w1 = await s.writeSheet(path, "uno", version);
    expect(w1.ok).toBe(true);
    // alguien más cambió el archivo: la versión vieja ya no sirve
    const stale = await s.writeSheet(path, "dos", version);
    expect(stale.ok).toBe(false);
    const forced = await s.writeSheet(path, "dos", version, { force: true });
    expect(forced.ok).toBe(true);
    expect((await s.readSheet(path)).content).toBe("dos");
  });

  it("renombra, mueve y duplica", async () => {
    const s = await make();
    await s.createFolder("", "X");
    const { path } = await s.createSheet("", "Hoja");
    const moved = await s.move(path, "X");
    expect(moved).toBe("X/Hoja.excalidraw");
    expect(await s.rename(moved, "Nueva")).toBe("X/Nueva.excalidraw");
    const dup = await s.duplicateSheet("X/Nueva.excalidraw");
    expect(dup.path).toBe("X/Nueva (copia).excalidraw");
    await expect(s.move("X", "X/Sub")).rejects.toBeTruthy();
  });

  it("la papelera guarda, restaura y purga lo viejo", async () => {
    const s = await make();
    const { path } = await s.createSheet("", "Borrame");
    const entry = await s.trash(path);
    expect((await s.list()).length).toBe(0);
    expect((await s.listTrash()).map((e) => e.name)).toEqual(["Borrame"]);
    expect(await s.restoreTrash(entry.id)).toBe("Borrame.excalidraw");
    expect((await s.list()).length).toBe(1);

    const e2 = await s.trash("Borrame.excalidraw");
    await s.deleteTrashForever(e2.id);
    expect(await s.listTrash()).toEqual([]);

    await s.trash((await s.createSheet("", "Vieja")).path);
    expect(await s.purgeTrash(1)).toBe(1);
  });

  it("rechaza rutas que intentan salir", async () => {
    const s = await make();
    await expect(s.readSheet("../x.excalidraw")).rejects.toMatchObject({
      code: "INVALID_PATH",
    });
    await expect(s.restoreTrash("../../x")).rejects.toMatchObject({
      code: "INVALID_PATH",
    });
  });
});
