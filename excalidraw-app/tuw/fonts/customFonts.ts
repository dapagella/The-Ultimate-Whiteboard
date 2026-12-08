/**
 * Letras que carga cada persona desde un archivo (.ttf / .otf). Se guardan en este equipo y no se
 * reparten con la app: así se pueden usar las que son "solo para uso personal".
 */
import { Fonts } from "@excalidraw/excalidraw";
import { createStore, entries, set } from "idb-keyval";

const MAX_BYTES = 10 * 1024 * 1024;
const store = () => createStore("tuw-fonts", "files");

/** "MilkyMatcha-PersonalUse.ttf" → "Milky Matcha": un nombre que sirva como `font-family`. */
export const fontNameFromFile = (fileName: string) =>
  fileName
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(
      /\b(personal use( only)?|free for personal use|demo|regular)\b/gi,
      " ",
    )
    .split(/[^\p{L}\p{N}]+/u)
    // cada palabra tiene que empezar con letra para valer sin comillas
    .filter((word) => /^\p{L}/u.test(word))
    .join(" ")
    .replace(/\b(personal use( only)?)\b/gi, "")
    .trim()
    .slice(0, 40) || "Mi letra";

const readDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const importFiles = async (files: File[]) => {
  const added: string[] = [];
  const failed: string[] = [];
  for (const file of files) {
    const name = fontNameFromFile(file.name);
    try {
      if (file.size > MAX_BYTES) {
        throw new Error("demasiado grande");
      }
      const dataUrl = await readDataUrl(file);
      await Fonts.addFromFile(name, dataUrl);
      await set(name, dataUrl, store());
      added.push(name);
    } catch {
      failed.push(file.name);
    }
  }
  return { added, failed };
};

export const pickFontFiles = (
  onDone: (message: string) => void = (message) => window.alert(message),
) => {
  const input = document.createElement("input");
  input.type = "file";
  input.multiple = true;
  input.onchange = async () => {
    const { added, failed } = await importFiles(Array.from(input.files ?? []));
    onDone(
      [
        added.length && `Letras agregadas: ${added.join(", ")}.`,
        failed.length &&
          `No son letras (.ttf u .otf; si es un .zip, descomprimilo antes): ${failed.join(
            ", ",
          )}.`,
      ]
        .filter(Boolean)
        .join("\n"),
    );
  };
  input.click();
};

/** Al abrir la app: vuelve a registrar las letras guardadas. */
export const loadCustomFonts = async () => {
  Fonts.requestImport = () => pickFontFiles();
  // que el sistema no borre las letras guardadas si falta espacio
  navigator.storage?.persist?.().catch(() => {});
  for (const [name, dataUrl] of await entries<string, string>(store())) {
    await Fonts.addFromFile(name, dataUrl).catch(() => {});
  }
};
