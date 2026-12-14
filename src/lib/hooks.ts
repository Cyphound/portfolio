"use client";

import { useSyncExternalStore } from "react";
import { PRELOADER_EVENT, preloaderDone } from "./site";

const subscribeLoaded = (cb: () => void) => {
  window.addEventListener(PRELOADER_EVENT, cb);
  return () => window.removeEventListener(PRELOADER_EVENT, cb);
};

/** True once the intro curtain has lifted (or immediately on repeat visits). */
export function useLoaded() {
  return useSyncExternalStore(subscribeLoaded, preloaderDone, () => false);
}
