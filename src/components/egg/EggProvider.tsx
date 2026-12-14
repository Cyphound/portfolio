"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";

export const TOTAL_FOXES = 5;

type Toast = { id: number; kind: "found" | "all"; count: number };

type Ctx = {
  ready: boolean;
  found: number[];
  unlocked: boolean;
  night: boolean;
  gameOpen: boolean;
  toast: Toast | null;
  find: (id: number, el?: HTMLElement | null) => void;
  setNight: (v: boolean, origin?: { x: number; y: number }) => void;
  openGame: () => void;
  closeGame: () => void;
  logoTap: () => void;
};

const Egg = createContext<Ctx | null>(null);

export function useEgg() {
  const c = useContext(Egg);
  if (!c) throw new Error("useEgg outside provider");
  return c;
}

const read = <T,>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

const centerOf = (el?: HTMLElement | null) => {
  if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/**
 * Easter egg state: five hidden foxes unlock the desert night and the game.
 * Shortcuts for those in the know: type "zorro" (or "fox"), or tap the logo five times.
 */
export function EggProvider({ children }: { children: ReactNode }) {
  const [found, setFound] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const [night, setNightState] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const taps = useRef<number[]>([]);
  const foundRef = useRef<number[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // restore progress after mount (localStorage is client-only)
  useEffect(() => {
    const f = read<number[]>("zorros", []);
    const n = document.documentElement.dataset.theme === "night";
    foundRef.current = f;
    const id = requestAnimationFrame(() => {
      setFound(f);
      setNightState(n);
      setReady(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const showToast = useCallback((t: Omit<Toast, "id">) => {
    clearTimeout(toastTimer.current);
    setToast({ ...t, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), t.kind === "all" ? 4200 : 2200);
  }, []);

  const setNight = useCallback((v: boolean, origin?: { x: number; y: number }) => {
    const root = document.documentElement;
    const o = origin ?? { x: window.innerWidth - 60, y: window.innerHeight - 60 };
    root.style.setProperty("--vt-x", `${o.x}px`);
    root.style.setProperty("--vt-y", `${o.y}px`);
    const run = () => {
      flushSync(() => setNightState(v));
      root.dataset.theme = v ? "night" : "day";
      write("noche", v);
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !reduce) doc.startViewTransition(run);
    else run();
  }, []);

  const unlockAll = useCallback(
    (origin?: { x: number; y: number }) => {
      const all = Array.from({ length: TOTAL_FOXES }, (_, i) => i + 1);
      foundRef.current = all;
      setFound(all);
      write("zorros", all);
      showToast({ kind: "all", count: TOTAL_FOXES });
      setTimeout(() => setNight(true, origin), 500);
    },
    [setNight, showToast],
  );

  const find = useCallback(
    (id: number, el?: HTMLElement | null) => {
      const prev = foundRef.current;
      if (prev.includes(id)) return;
      const next = [...prev, id].sort((a, b) => a - b);
      foundRef.current = next;
      setFound(next);
      write("zorros", next);
      if (next.length === TOTAL_FOXES) {
        const origin = centerOf(el);
        showToast({ kind: "all", count: next.length });
        setTimeout(() => setNight(true, origin), 900);
      } else {
        showToast({ kind: "found", count: next.length });
      }
    },
    [setNight, showToast],
  );

  const logoTap = useCallback(() => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2500), now];
    if (taps.current.length >= 5) {
      taps.current = [];
      unlockAll({ x: 40, y: 40 });
    }
  }, [unlockAll]);

  // secret words
  useEffect(() => {
    let buf = "";
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [contenteditable]") || e.key.length !== 1) return;
      buf = (buf + e.key.toLowerCase()).slice(-5);
      if (buf.endsWith("zorro") || buf.endsWith("fox")) {
        buf = "";
        unlockAll();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [unlockAll]);

  const openGame = useCallback(() => setGameOpen(true), []);
  const closeGame = useCallback(() => setGameOpen(false), []);

  return (
    <Egg.Provider
      value={{ ready, found, unlocked: found.length >= TOTAL_FOXES, night, gameOpen, toast, find, setNight, openGame, closeGame, logoTap }}
    >
      {children}
    </Egg.Provider>
  );
}
