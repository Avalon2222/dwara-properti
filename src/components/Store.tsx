"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { units } from "@/content/units";

/** Jumlah unit paling banyak yang bisa dibandingkan sekaligus. */
export const MAKS_BANDING = 3;

type Store = {
  favs: string[];
  compare: string[];
  ready: boolean;
  toggleFav: (slug: string) => void;
  toggleCompare: (slug: string) => boolean;
  clearCompare: () => void;
};

const Context = createContext<Store>({ favs: [], compare: [], ready: false, toggleFav: () => {}, toggleCompare: () => false, clearCompare: () => {} });
const KEY = "dwara:simpan";
const known = new Set(units.map((unit) => unit.slug));
const clean = (value: unknown, max: number) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && known.has(item)).slice(0, max) : []);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [favs, setFavs] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(KEY) || "{}");
      setFavs(clean(saved.favs, 50));
      setCompare(clean(saved.compare, MAKS_BANDING));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ favs, compare }));
    } catch {}
  }, [favs, compare, ready]);

  const toggleFav = useCallback((slug: string) => setFavs((list) => (list.includes(slug) ? list.filter((item) => item !== slug) : [...list, slug])), []);
  const toggleCompare = useCallback(
    (slug: string) => {
      if (compare.includes(slug)) {
        setCompare(compare.filter((item) => item !== slug));
        return true;
      }
      if (compare.length >= MAKS_BANDING) return false;
      setCompare([...compare, slug]);
      return true;
    },
    [compare],
  );
  const clearCompare = useCallback(() => setCompare([]), []);

  const value = useMemo(() => ({ favs, compare, ready, toggleFav, toggleCompare, clearCompare }), [favs, compare, ready, toggleFav, toggleCompare, clearCompare]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useStore() {
  return useContext(Context);
}
