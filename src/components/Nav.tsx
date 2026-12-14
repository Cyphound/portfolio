"use client";

import { useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { Languages, Menu, X } from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries/es";
import { scrollToId } from "./SmoothScroll";
import { useLoaded } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { useEgg } from "./egg/EggProvider";
import FoxMark from "./FoxMark";

export default function Nav({ d, lang }: { d: Dictionary["nav"]; lang: string }) {
  const loaded = useLoaded();
  const { switchLang } = useI18n();
  const { logoTap } = useEgg();
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (v) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(v > prev && v > 200 && !open);
    setSolid(v > 40);
  });

  const other = lang === "es" ? "EN" : "ES";
  const links: [string, string][] = [
    ["proyectos", d.projects],
    ["sobre-mi", d.about],
    ["proceso", d.process],
    ["contacto", d.contact],
  ];

  const go = (id: string) => {
    setOpen(false);
    scrollToId(id);
  };

  const langButton = (dark?: boolean) => (
    <button
      onClick={() => {
        setOpen(false);
        switchLang();
      }}
      className={`mono-label flex items-center gap-2 rounded-full border-[1.5px] px-3 py-1.5 transition-colors ${
        dark ? "border-sand/40" : "border-ink hover:bg-ink hover:text-sand"
      }`}
      aria-label={d.switchTo}
    >
      <Languages size={14} />
      {other}
    </button>
  );

  return (
    <>
      <motion.header
        className="fixed inset-x-0 top-0 z-50"
        initial={{ y: -100 }}
        animate={{ y: loaded && !hidden ? 0 : -110 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      >
        <div
          className={`mx-auto flex items-center justify-between px-[var(--pad)] py-3 transition-[background,backdrop-filter] duration-500 ${
            solid ? "bg-sand/70 backdrop-blur-md" : ""
          }`}
        >
          <motion.button
            onClick={() => {
              logoTap();
              go("top");
            }}
            aria-label="Bayron Gómez"
            className="flex items-center gap-3"
            initial="rest"
            whileHover="unfold"
            whileTap={{ scale: 0.9 }}
          >
            <FoxMark mode="hover" className="h-12 w-12" />
            <span className="hidden font-serif text-xl leading-none sm:block">
              Bayron <span className="italic text-cu">Gómez</span>
            </span>
          </motion.button>

          <nav className="hidden items-center gap-8 md:flex">
            {links.map(([id, label]) => (
              <button key={id} onClick={() => go(id)} className="link-draw mono-label">
                {label}
              </button>
            ))}
            {langButton()}
          </nav>

          <button className="mono-label flex items-center gap-2 md:hidden" onClick={() => setOpen(true)} aria-expanded={open}>
            <Menu size={18} /> {d.menu}
          </button>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="keep-dark fixed inset-0 z-[55] flex flex-col bg-ink px-[var(--pad)] py-6 text-sand"
            initial={{ clipPath: "circle(0% at 100% 0%)" }}
            animate={{ clipPath: "circle(150% at 100% 0%)" }}
            exit={{ clipPath: "circle(0% at 100% 0%)" }}
            transition={{ duration: 0.7, ease: [0.7, 0, 0.2, 1] }}
          >
            <div className="flex items-center justify-between">
              <FoxMark className="h-10 w-10" />
              <button className="mono-label flex items-center gap-2" onClick={() => setOpen(false)}>
                <X size={18} /> {d.close}
              </button>
            </div>
            <ul className="mt-auto space-y-2">
              {links.map(([id, label], i) => (
                <li key={id} className="mask-y">
                  <motion.button
                    onClick={() => go(id)}
                    className="font-serif text-6xl leading-tight"
                    initial={{ y: "110%" }}
                    animate={{ y: 0 }}
                    transition={{ delay: 0.25 + i * 0.07, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <span className="mr-4 font-mono text-sm text-cu-2">0{i + 1}</span>
                    {label}
                  </motion.button>
                </li>
              ))}
            </ul>
            <div className="mt-10 flex justify-end">
              {langButton(true)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
