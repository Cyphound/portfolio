"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Gamepad2, Lightbulb, Moon, PawPrint, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import FoxMark, { TopoFox } from "../FoxMark";
import { TOTAL_FOXES, useEgg } from "./EggProvider";

export default function EggHud() {
  const { d } = useI18n();
  const t = d.egg;
  const { ready, found, unlocked, night, setNight, openGame, toast } = useEgg();
  const [hint, setHint] = useState(false);

  const nextId = Array.from({ length: TOTAL_FOXES }, (_, i) => i + 1).find((id) => !found.includes(id));

  return (
    <>
      {/* toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            className="pointer-events-none fixed left-1/2 top-24 z-[65] flex -translate-x-1/2 items-center gap-3 border-[1.5px] border-ink bg-sand px-4 py-3 shadow-[6px_6px_0_var(--color-cu)]"
            initial={{ y: -30, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
          >
            {toast.kind === "all" ? <TopoFox className="h-10 w-10" light={night} /> : <FoxMark className="h-9 w-9" />}
            <div>
              <div className="font-serif text-xl leading-tight">{toast.kind === "all" ? t.allFound : t.caught}</div>
              {toast.kind === "found" && (
                <div className="mono-label text-mut">
                  {toast.count}/{TOTAL_FOXES} {t.counter}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* collection pill */}
      <AnimatePresence>
        {ready && found.length > 0 && (
          <motion.div
            className="fixed bottom-4 left-4 z-[45] flex flex-col items-start gap-2"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 22 }}
          >
            <AnimatePresence>
              {hint && !unlocked && nextId && (
                <motion.p
                  className="max-w-[260px] border-[1.5px] border-ink bg-sand p-3 text-sm leading-snug"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                >
                  <span className="mono-label mb-1 block text-cu">{t.hintLabel}</span>
                  {t.hints[nextId - 1]}
                </motion.p>
              )}
            </AnimatePresence>

            {!unlocked ? (
              <button
                onClick={() => setHint((v) => !v)}
                className="flex items-center gap-3 rounded-full border-[1.5px] border-ink bg-sand/90 py-1.5 pl-1.5 pr-4 backdrop-blur"
                aria-expanded={hint}
              >
                <FoxMark className="h-8 w-8" />
                <span className="flex gap-1">
                  {Array.from({ length: TOTAL_FOXES }, (_, i) => (
                    <PawPrint key={i} size={14} className={found.includes(i + 1) ? "text-cu" : "text-ink/20"} />
                  ))}
                </span>
                <span className="mono-label tabular-nums">
                  {found.length}/{TOTAL_FOXES}
                </span>
                <Lightbulb size={14} className="text-mut" />
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-full border-[1.5px] border-ink bg-sand/90 p-1.5 backdrop-blur">
                <TopoFox className="h-8 w-8" light={night} />
                <button
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    setNight(!night, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
                  }}
                  className="mono-label flex items-center gap-2 rounded-full px-3 py-1.5 transition-colors hover:bg-ink hover:text-sand"
                >
                  {night ? <Sun size={14} /> : <Moon size={14} />}
                  {night ? t.day : t.night}
                </button>
                <button onClick={openGame} className="mono-label flex items-center gap-2 rounded-full bg-cu px-3 py-1.5 text-sand transition-transform hover:scale-105">
                  <Gamepad2 size={14} />
                  {t.play}
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
