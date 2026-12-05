/**
 * Almacén del espacio de trabajo para Android: mismas reglas que `desktop/src/workspace/store.ts`
 * (carpetas = directorios, hojas = archivos .excalidraw, papelera de 15 días, copia de seguridad),
 * pero sobre una capa de archivos mínima (`AndroidFs`) en vez de `node:fs`. Así se prueba sin teléfono.
 * Todas las rutas son relativas a la raíz, con "/" como separador.
 *
 * shortcut: la hoja se escribe directo (sin archivo temporal + rename como en escritorio) porque el
 * rename sobre un archivo existente no es fiable en Android; hay copia de seguridad de la versión anterior.
 */
import {
  INTERNAL_DIR,
  SHEET_EXT,
  WorkspaceError,
  assertValidName,
  baseName,
  isSameOrInside,
  isSheetFile,
  joinRel,
  parentRel,
  sheetDisplayName,
  splitRelPath,
  uniqueName,
} from "../../../desktop/src/workspace/pathsPure";

import type {
  SheetVersion,
  TrashEntry,
  TreeNode,
  WriteResult,
} from "../../../desktop/src/workspace/types";

export type FsEntry = {
  name: string;
  type: "file" | "dir";
  size: number;
  mtimeMs: number;
};

/** Lo mínimo que el almacén necesita del sistema de archivos (rutas relativas a la raíz). */
export interface AndroidFs {
  /** `null` si no existe. */
  stat(path: string): Promise<FsEntry | null>;
  readdir(path: string): Promise<FsEntry[]>;
  readText(path: string): Promise<string>;
  writeText(path: string, data: string): Promise<void>;
  mkdir(path: string): Promise<void>;
  rename(from: string, to: string): Promise<void>;
  /** Borra un archivo o una carpeta entera. */
  rm(path: string): Promise<void>;
}

export const TRASH_RETENTION_MS = 15 * 24 * 60 * 60 * 1000;
const BACKUP_MIN_INTERVAL_MS = 5 * 60 * 1000;
const TRASH_ID_RE = /^\d+-[a-f0-9]{8}$/;

const collator = new Intl.Collator("es", {
  numeric: true,
  sensitivity: "base",
});
const byName = (a: { name: string }, b: { name: string }) =>
  collator.compare(a.name, b.name);

export const sha256Hex = async (text: string): Promise<string> => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};

export const defaultSheetContent = () =>
  JSON.stringify(
    {
      type: "excalidraw",
      version: 2,
      source: "the-ultimate-whiteboard",
      elements: [],
      appState: {},
      files: {},
    },
    null,
    2,
  );

const randomHex8 = () =>
  [...crypto.getRandomValues(new Uint8Array(4))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

export class AndroidWorkspaceStore {
  private lastBackupAt = new Map<string, number>();

  constructor(private fs: AndroidFs, private now: () => number = Date.now) {}

  async init() {
    await this.ensureDir(INTERNAL_DIR);
    await this.ensureDir(`${INTERNAL_DIR}/trash`);
    await this.ensureDir(`${INTERNAL_DIR}/bak`);
  }

  private async ensureDir(p: string) {
    const st = await this.fs.stat(p);
    if (!st) {
      await this.fs.mkdir(p);
    }
  }

  private async assertDir(rel: string) {
    splitRelPath(rel);
    if (rel === "") {
      return;
    }
    const st = await this.fs.stat(rel);
    if (!st || st.type !== "dir") {
      throw new WorkspaceError("NOT_FOUND", "La carpeta no existe.");
    }
  }

  private async childNames(rel: string): Promise<string[]> {
    return (await this.fs.readdir(rel))
      .map((e) => e.name)
      .filter((n) => !n.startsWith("."));
  }

  // --- árbol ----------------------------------------------------------------------------------
  async list(): Promise<TreeNode[]> {
    return this.listDir("");
  }

  private async listDir(rel: string): Promise<TreeNode[]> {
    const folders: TreeNode[] = [];
    const sheets: TreeNode[] = [];
    for (const e of await this.fs.readdir(rel)) {
      if (e.name.startsWith(".")) {
        continue;
      }
      const childRel = joinRel(rel, e.name);
      if (e.type === "dir") {
        folders.push({
          type: "folder",
          name: e.name,
          path: childRel,
          children: await this.listDir(childRel),
        });
      } else if (isSheetFile(e.name)) {
        sheets.push({
          type: "sheet",
          name: sheetDisplayName(e.name),
          path: childRel,
          mtimeMs: e.mtimeMs,
          size: e.size,
        });
      }
    }
    folders.sort(byName);
    sheets.sort(byName);
    return [...folders, ...sheets];
  }

  // --- carpetas y hojas -----------------------------------------------------------------------
  async createFolder(parent: string, name: string): Promise<string> {
    const clean = assertValidName(name);
    await this.assertDir(parent);
    if (
      (await this.childNames(parent)).some(
        (n) => n.toLowerCase() === clean.toLowerCase(),
      )
    ) {
      throw new WorkspaceError("EXISTS", `Ya existe "${clean}".`);
    }
    const rel = joinRel(parent, clean);
    await this.fs.mkdir(rel);
    return rel;
  }

  async createSheet(
    parent: string,
    name: string,
    content = defaultSheetContent(),
  ): Promise<{ path: string; version: SheetVersion }> {
    const clean = assertValidName(name);
    await this.assertDir(parent);
    const fileName = uniqueName(
      await this.childNames(parent),
      clean,
      SHEET_EXT,
    );
    const rel = joinRel(parent, fileName);
    const res = await this.writeSheet(rel, content, null);
    if (!res.ok) {
      throw new WorkspaceError("CONFLICT", "La hoja ya existe.");
    }
    return { path: rel, version: res.version };
  }

  async rename(rel: string, newName: string): Promise<string> {
    if (!splitRelPath(rel).length) {
      throw new WorkspaceError(
        "INVALID_OPERATION",
        "No se puede renombrar la raíz.",
      );
    }
    const clean = assertValidName(newName);
    const st = await this.fs.stat(rel);
    if (!st) {
      throw new WorkspaceError("NOT_FOUND", "No existe.");
    }
    const newFile = st.type === "file" ? clean + SHEET_EXT : clean;
    const parent = parentRel(rel);
    const taken = (await this.childNames(parent)).filter(
      (n) => n.toLowerCase() !== baseName(rel).toLowerCase(),
    );
    if (taken.some((n) => n.toLowerCase() === newFile.toLowerCase())) {
      throw new WorkspaceError("EXISTS", `Ya existe "${clean}".`);
    }
    const newRel = joinRel(parent, newFile);
    await this.fs.rename(rel, newRel);
    return newRel;
  }

  async move(rel: string, destFolder: string): Promise<string> {
    if (!splitRelPath(rel).length) {
      throw new WorkspaceError(
        "INVALID_OPERATION",
        "No se puede mover la raíz.",
      );
    }
    if (isSameOrInside(rel, destFolder)) {
      throw new WorkspaceError(
        "INVALID_OPERATION",
        "No se puede mover una carpeta dentro de sí misma.",
      );
    }
    const st = await this.fs.stat(rel);
    if (!st) {
      throw new WorkspaceError("NOT_FOUND", "No existe.");
    }
    await this.assertDir(destFolder);
    if (parentRel(rel) === destFolder) {
      return rel;
    }
    const isSheet = st.type === "file";
    const base = isSheet ? sheetDisplayName(baseName(rel)) : baseName(rel);
    const finalName = uniqueName(
      await this.childNames(destFolder),
      base,
      isSheet ? SHEET_EXT : "",
    );
    const newRel = joinRel(destFolder, finalName);
    await this.fs.rename(rel, newRel);
    return newRel;
  }

  async duplicateSheet(rel: string) {
    const { content } = await this.readSheet(rel);
    return this.createSheet(
      parentRel(rel),
      `${sheetDisplayName(baseName(rel))} (copia)`,
      content,
    );
  }

  // --- contenido ------------------------------------------------------------------------------
  private async versionOf(
    rel: string,
    content?: string,
  ): Promise<SheetVersion> {
    const st = await this.fs.stat(rel);
    const text = content ?? (await this.fs.readText(rel));
    return {
      mtimeMs: st?.mtimeMs ?? this.now(),
      size: st?.size ?? text.length,
      hash: await sha256Hex(text),
    };
  }

  async readSheet(
    rel: string,
  ): Promise<{ content: string; version: SheetVersion }> {
    if (!isSheetFile(baseName(rel))) {
      throw new WorkspaceError("INVALID_PATH", "No es una hoja.");
    }
    const st = await this.fs.stat(rel);
    if (!st || st.type !== "file") {
      throw new WorkspaceError("NOT_FOUND", "La hoja no existe.");
    }
    const content = await this.fs.readText(rel);
    return {
      content,
      version: {
        mtimeMs: st.mtimeMs,
        size: st.size,
        hash: await sha256Hex(content),
      },
    };
  }

  /** Guarda con control de cambios externos, igual que en escritorio (`expected` null = hoja nueva). */
  async writeSheet(
    rel: string,
    content: string,
    expected: SheetVersion | null,
    opts: { force?: boolean } = {},
  ): Promise<WriteResult> {
    if (!isSheetFile(baseName(rel))) {
      throw new WorkspaceError("INVALID_PATH", "No es una hoja.");
    }
    const st = await this.fs.stat(rel);
    if (st && st.type !== "file") {
      throw new WorkspaceError("INVALID_PATH", "No es una hoja.");
    }
    if (st && !opts.force) {
      let unchanged = false;
      if (expected) {
        if (st.mtimeMs === expected.mtimeMs && st.size === expected.size) {
          unchanged = true;
        } else {
          const current = await this.versionOf(rel);
          unchanged = current.hash === expected.hash;
          if (!unchanged) {
            return { ok: false, conflict: true, current };
          }
        }
      }
      if (!unchanged) {
        return {
          ok: false,
          conflict: true,
          current: await this.versionOf(rel),
        };
      }
    }
    if (st) {
      await this.backupIfDue(rel);
    }
    await this.fs.writeText(rel, content);
    return { ok: true, version: await this.versionOf(rel, content) };
  }

  private async backupIfDue(rel: string) {
    if (
      this.now() - (this.lastBackupAt.get(rel) ?? 0) <
      BACKUP_MIN_INTERVAL_MS
    ) {
      return;
    }
    try {
      await this.fs.writeText(
        `${INTERNAL_DIR}/bak/${rel.split("/").join("__")}.bak`,
        await this.fs.readText(rel),
      );
      this.lastBackupAt.set(rel, this.now());
    } catch {
      // la copia es "best effort": nunca debe impedir guardar
    }
  }

  // --- papelera -------------------------------------------------------------------------------
  async trash(rel: string): Promise<TrashEntry> {
    if (!splitRelPath(rel).length) {
      throw new WorkspaceError(
        "INVALID_OPERATION",
        "No se puede borrar la raíz.",
      );
    }
    const st = await this.fs.stat(rel);
    if (!st) {
      throw new WorkspaceError("NOT_FOUND", "No existe.");
    }
    const fileName = baseName(rel);
    const entry: TrashEntry = {
      id: `${this.now()}-${randomHex8()}`,
      type: st.type === "dir" ? "folder" : "sheet",
      name: st.type === "dir" ? fileName : sheetDisplayName(fileName),
      originalPath: rel,
      deletedAt: this.now(),
    };
    const dir = `${INTERNAL_DIR}/trash/${entry.id}`;
    await this.fs.mkdir(dir);
    await this.fs.rename(rel, `${dir}/${fileName}`);
    await this.fs.writeText(`${dir}/manifest.json`, JSON.stringify(entry));
    return entry;
  }

  private trashDir(id: string) {
    if (typeof id !== "string" || !TRASH_ID_RE.test(id)) {
      throw new WorkspaceError(
        "INVALID_PATH",
        "Identificador de papelera inválido.",
      );
    }
    return `${INTERNAL_DIR}/trash/${id}`;
  }

  async listTrash(): Promise<TrashEntry[]> {
    let ids: FsEntry[];
    try {
      ids = await this.fs.readdir(`${INTERNAL_DIR}/trash`);
    } catch {
      return [];
    }
    const out: TrashEntry[] = [];
    for (const { name } of ids) {
      if (!TRASH_ID_RE.test(name)) {
        continue;
      }
      try {
        out.push(
          JSON.parse(
            await this.fs.readText(
              `${INTERNAL_DIR}/trash/${name}/manifest.json`,
            ),
          ) as TrashEntry,
        );
      } catch {
        // entrada incompleta: la purga la limpia
      }
    }
    return out.sort((a, b) => b.deletedAt - a.deletedAt);
  }

  async restoreTrash(id: string): Promise<string> {
    const dir = this.trashDir(id);
    let entry: TrashEntry;
    try {
      entry = JSON.parse(await this.fs.readText(`${dir}/manifest.json`));
    } catch {
      throw new WorkspaceError("NOT_FOUND", "No está en la papelera.");
    }
    const fileName = baseName(entry.originalPath);
    let destFolder = parentRel(entry.originalPath);
    try {
      await this.assertDir(destFolder);
    } catch {
      destFolder = "";
    }
    const isSheet = entry.type === "sheet";
    const finalName = uniqueName(
      await this.childNames(destFolder),
      isSheet ? sheetDisplayName(fileName) : fileName,
      isSheet ? SHEET_EXT : "",
    );
    const newRel = joinRel(destFolder, finalName);
    await this.fs.rename(`${dir}/${fileName}`, newRel);
    await this.fs.rm(dir);
    return newRel;
  }

  async deleteTrashForever(id: string) {
    await this.fs.rm(this.trashDir(id));
  }

  async purgeTrash(maxAgeMs = TRASH_RETENTION_MS): Promise<number> {
    let ids: FsEntry[];
    try {
      ids = await this.fs.readdir(`${INTERNAL_DIR}/trash`);
    } catch {
      return 0;
    }
    const limit = this.now() - maxAgeMs;
    let purged = 0;
    for (const { name } of ids) {
      if (TRASH_ID_RE.test(name) && Number(name.split("-")[0]) < limit) {
        await this.fs.rm(`${INTERNAL_DIR}/trash/${name}`);
        purged++;
      }
    }
    return purged;
  }
}
