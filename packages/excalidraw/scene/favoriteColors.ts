/**
 * TUW — Colores favoritos (predeterminados o personalizados), guardados en esta PC/tablet.
 * Lógica pura + un almacén mínimo para React (`useSyncExternalStore`).
 */
import { useSyncExternalStore } from "react";

const KEY = "tuw.colors.favorites";
export const MAX_FAVORITE_COLORS = 24;
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export const normalizeFavorites = (raw: unknown): string[] => {
  if (!Array.isArray(raw)) {
    return [];
  }
  const out: string[] = [];
  for (const c of raw) {
    if (typeof c === "string" && HEX.test(c)) {
      const v = c.toLowerCase();
      if (!out.includes(v)) {
        out.push(v);
      }
    }
  }
  return out.slice(0, MAX_FAVORITE_COLORS);
};

export const isFavorite = (list: readonly string[], color: string) =>
  list.includes(color.toLowerCase());

/** Agrega el color si no está; lo saca si ya estaba. Un color que no es #hex se ignora. */
export const toggleFavorite = (
  list: readonly string[],
  color: string,
): string[] => {
  if (!HEX.test(color)) {
    return [...list];
  }
  const c = color.toLowerCase();
  return list.includes(c)
    ? list.filter((x) => x !== c)
    : normalizeFavorites([...list, c]);
};

/** Mueve el favorito `dir` lugares (-1 = a la izquierda, 1 = a la derecha). */
export const moveFavorite = (
  list: readonly string[],
  color: string,
  dir: -1 | 1,
): string[] => {
  const i = list.indexOf(color.toLowerCase());
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) {
    return [...list];
  }
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

// --- almacén -----------------------------------------------------------------------------------

const read = (): string[] => {
  try {
    return normalizeFavorites(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return [];
  }
};

let current: string[] = read();
const listeners = new Set<() => void>();

export const getFavoriteColors = () => current;

export const setFavoriteColors = (next: readonly string[]) => {
  current = normalizeFavorites(next);
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // sin almacenamiento: vale solo para esta sesión
  }
  listeners.forEach((l) => l());
};

export const useFavoriteColors = (): readonly string[] =>
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getFavoriteColors,
    getFavoriteColors,
  );
