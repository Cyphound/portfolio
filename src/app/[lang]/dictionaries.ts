import "server-only";
import type { Dictionary } from "./dictionaries/es";

export const locales = ["es", "en"] as const;
export type Locale = (typeof locales)[number];

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  es: () => import("./dictionaries/es").then((m) => m.default),
  en: () => import("./dictionaries/en").then((m) => m.default),
};

export const hasLocale = (l: string): l is Locale => (locales as readonly string[]).includes(l);
export const getDictionary = (l: Locale) => dictionaries[l]();
export type { Dictionary };
