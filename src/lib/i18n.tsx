"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries/es";

export type Lang = "es" | "en";

type Ctx = {
  lang: Lang;
  d: Dictionary;
  /** True while the curtain covers the page during a language swap. */
  switching: boolean;
  switchLang: () => void;
};

const I18n = createContext<Ctx | null>(null);

export function useI18n() {
  const c = useContext(I18n);
  if (!c) throw new Error("useI18n outside provider");
  return c;
}

/**
 * Holds both dictionaries on the client so switching language is instant:
 * no navigation, no scroll jump. The URL is kept in sync with replaceState,
 * so /es and /en still exist as real, indexable pages.
 */
export function I18nProvider({ dicts, initial, children }: { dicts: Record<Lang, Dictionary>; initial: Lang; children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initial);
  const [switching, setSwitching] = useState(false);
  const busy = useRef(false);

  const apply = useCallback(
    (next: Lang) => {
      setLang(next);
      const url = `/${next}${window.location.search}${window.location.hash}`;
      window.history.replaceState(window.history.state, "", url);
      document.documentElement.lang = next;
      document.title = dicts[next].meta.title;
      // layout widths change with the text, so let the pinned sections re-measure
      requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
    },
    [dicts],
  );

  const switchLang = useCallback(() => {
    if (busy.current) return;
    const next: Lang = lang === "es" ? "en" : "es";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply(next);
      return;
    }
    busy.current = true;
    setSwitching(true);
    // swap the text while the curtain fully covers the page, then lift it
    setTimeout(() => apply(next), 520);
    setTimeout(() => {
      setSwitching(false);
      busy.current = false;
    }, 640);
  }, [lang, apply]);

  return <I18n.Provider value={{ lang, d: dicts[lang], switching, switchLang }}>{children}</I18n.Provider>;
}
