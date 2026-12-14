"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PRELOADER_EVENT } from "@/lib/site";
import FoxMark from "./FoxMark";

/**
 * Intro curtain: the origami fox folds itself together facet by facet while a
 * counter runs to 100, then the panel lifts. Shown once per session.
 */
export default function Preloader({ label }: { label: string }) {
  const [show, setShow] = useState(true);
  const [n, setN] = useState(0);

  useEffect(() => {
    const finish = () => {
      (window as unknown as { __pl?: boolean }).__pl = true;
      window.dispatchEvent(new Event(PRELOADER_EVENT));
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try {
      seen = sessionStorage.getItem("bg-intro") === "1";
      sessionStorage.setItem("bg-intro", "1");
    } catch {}
    if (seen || reduce) {
      const id = requestAnimationFrame(() => {
        setShow(false);
        finish();
      });
      return () => cancelAnimationFrame(id);
    }
    const start = performance.now();
    const DUR = 1900;
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / DUR);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(eased * 100));
      if (p < 1) raf = requestAnimationFrame(step);
      else
        setTimeout(() => {
          setShow(false);
          setTimeout(finish, 350);
        }, 250);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="pl"
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-sand"
          initial={{ clipPath: "inset(0 0 0% 0)" }}
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 1, ease: [0.7, 0, 0.2, 1] }}
        >
          <div className="relative h-36 w-36">
            <FoxMark mode="assemble" className="h-full w-full" />
          </div>
          <div className="mt-5 font-serif text-3xl">
            Bayron <span className="italic text-cu">Gómez</span>
          </div>
          <div className="mt-3 flex items-center gap-4 font-mono text-xs uppercase tracking-[0.2em] text-mut">
            <span>{label}</span>
            <span className="w-10 tabular-nums text-ink">{String(n).padStart(3, "0")}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
