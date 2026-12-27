import { useCallback, useSyncExternalStore } from "react";
import type { Bag } from "@/lib/types";

const KEY = "bag-favorites-v1";
const EMPTY: Bag[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; bags: Bag[] } = { raw: null, bags: EMPTY };

function read(): Bag[] {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // ストレージが使えない環境では、このタブの間だけ覚えておく
    return cache.bags;
  }
  if (raw !== cache.raw) {
    let bags = EMPTY;
    try {
      const parsed: unknown = JSON.parse(raw ?? "[]");
      if (Array.isArray(parsed)) bags = parsed;
    } catch {}
    cache = { raw, bags };
  }
  return cache.bags;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useFavorites() {
  const favorites = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((bag: Bag) => {
    const current = read();
    const next = current.some((b) => b.id === bag.id)
      ? current.filter((b) => b.id !== bag.id)
      : [bag, ...current];
    const raw = JSON.stringify(next);
    cache = { raw, bags: next };
    try {
      localStorage.setItem(KEY, raw);
    } catch {}
    listeners.forEach((l) => l());
  }, []);
  return { favorites, toggle };
}
