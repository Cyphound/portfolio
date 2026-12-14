"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowDown, ArrowUpRight, MapPin, MessageSquare } from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries/es";
import { useLoaded } from "@/lib/hooks";
import Magnetic from "./Magnetic";
import HiddenFox from "./egg/HiddenFox";
import { useEgg } from "./egg/EggProvider";
import { scrollToId } from "./SmoothScroll";

const EASE = [0.16, 1, 0.3, 1] as const;

function RotatingWord({ words, run, night }: { words: string[]; run: boolean; night: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setI((v) => v + 1), 2800);
    return () => clearInterval(id);
  }, [run]);
  const word = words[i % words.length];
  const from = night ? "#8fe0cf" : "#2f7a6b";
  const to = night ? "#e8894a" : "#b5562b";
  return (
    <span className="relative inline-block whitespace-nowrap">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={word} className="inline-block italic" aria-live="polite">
          {word.split("").map((ch, k) => (
            <span key={k} className="mask-y inline-block pb-[0.12em] align-baseline">
              <motion.span
                className="inline-block"
                initial={{ y: "105%", color: from }}
                animate={{ y: 0, color: to }}
                exit={{ y: "110%", transition: { duration: 0.35, ease: [0.7, 0, 0.84, 0], delay: k * 0.012 } }}
                transition={{
                  y: { duration: 0.75, ease: EASE, delay: k * 0.03 },
                  color: { duration: 1.6, ease: "easeOut", delay: 0.3 + k * 0.03 },
                }}
              >
                {ch === " " ? "\u00a0" : ch}
              </motion.span>
            </span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function Hero({ d }: { d: Dictionary["hero"] }) {
  const loaded = useLoaded();
  const { night } = useEgg();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yHead = useTransform(scrollYProgress, [0, 1], ["0%", "-18%"]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  const [before, after] = d.intro.split(d.introStrong);

  return (
    <section id="top" ref={ref} className="relative z-10 flex min-h-[100svh] flex-col justify-center px-[var(--pad)] pb-10 pt-32">
      <motion.div
        className="mb-[3vh] flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs text-mut"
        initial={{ opacity: 0, y: 10 }}
        animate={loaded ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
      >
        <MapPin size={14} className="text-cu" />
        <span>22°27′S 68°55′W</span>
        <span className="hidden sm:inline">{d.place}</span>
      </motion.div>

      <motion.h1
        style={{ y: yHead }}
        className="font-serif text-[clamp(3.4rem,11.2vw,12.5rem)] font-normal leading-[0.86] tracking-[-0.035em]"
      >
        {d.lead.map((w, i) => (
          <span key={i} className="mask-y block pb-[0.1em] -mb-[0.08em]">
            <motion.span
              className="inline-block"
              initial={{ y: "110%" }}
              animate={loaded ? { y: 0 } : {}}
              transition={{ duration: 1.2, ease: EASE, delay: 0.15 + i * 0.1 }}
            >
              {w}
              {i === d.lead.length - 1 && (
                <>
                  {" "}
                  <RotatingWord words={night ? d.rotatingNight : d.rotating} run={loaded} night={night} />
                </>
              )}
            </motion.span>
          </span>
        ))}
      </motion.h1>

      <motion.div
        style={{ opacity: fade }}
        className="mt-[5vh] grid items-end gap-10 md:grid-cols-[minmax(0,46ch)_auto] md:justify-between"
      >
        <motion.p
          className="text-[clamp(1rem,1.3vw,1.25rem)] leading-relaxed text-ink/80"
          initial={{ opacity: 0, y: 20 }}
          animate={loaded ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 1, ease: EASE, delay: 0.7 }}
        >
          {before}
          <b className="font-semibold text-ink">{d.introStrong}</b>
          {after}
        </motion.p>
        <motion.div
          className="flex flex-wrap gap-3"
          initial={{ opacity: 0, y: 20 }}
          animate={loaded ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 1, ease: EASE, delay: 0.85 }}
        >
          <Magnetic>
            <button onClick={() => scrollToId("proyectos")} className="btn btn-cu">
              {d.ctaProjects} <ArrowUpRight size={15} />
            </button>
          </Magnetic>
          <Magnetic>
            <button onClick={() => scrollToId("contacto")} className="btn">
              {d.ctaContact} <MessageSquare size={15} />
            </button>
          </Magnetic>
        </motion.div>
      </motion.div>

      <motion.button
        onClick={() => scrollToId("proyectos")}
        className="mono-label absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 text-mut md:flex"
        initial={{ opacity: 0 }}
        animate={loaded ? { opacity: 1 } : {}}
        transition={{ delay: 1.3 }}
        aria-label={d.scroll}
      >
        {d.scroll}
        <span className="relative h-12 w-px overflow-hidden bg-ink/15">
          <motion.span
            className="absolute inset-x-0 top-0 h-1/2 bg-cu"
            animate={{ y: ["-100%", "200%"] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          />
        </span>
        <ArrowDown size={14} />
      </motion.button>
      <HiddenFox id={1} variant="peek" className="absolute bottom-0 right-8 h-9 w-14 translate-y-[35%] md:left-[calc(50%+64px)] md:right-auto" />
    </section>
  );
}
