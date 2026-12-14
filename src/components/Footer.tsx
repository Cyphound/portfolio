"use client";

import { motion } from "motion/react";
import { ArrowUp } from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries/es";
import { scrollToId } from "./SmoothScroll";
import HiddenFox from "./egg/HiddenFox";

export default function Footer({ d }: { d: Dictionary["footer"] }) {
  return (
    <footer className="keep-dark relative z-10 overflow-hidden border-t-[1.5px] border-ink bg-ink px-[var(--pad)] pt-10 text-sand">
      <div className="mono-label flex flex-wrap items-center justify-between gap-4 text-sand/70">
        <span>22°27′S 68°55′W</span>
        <button onClick={() => scrollToId("top")} className="link-draw flex items-center gap-2 text-sand">
          {d.top} <ArrowUp size={14} />
        </button>
      </div>
      <motion.div className="relative mt-10 overflow-hidden" initial="hidden" whileInView="shown" viewport={{ once: true, amount: 0.3 }}>
        <motion.p
          aria-hidden
          className="whitespace-nowrap font-serif text-[clamp(4rem,18.5vw,22rem)] leading-[0.78] tracking-[-0.045em]"
          variants={{ hidden: { y: "70%" }, shown: { y: "12%" } }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        >
          Bayron <span className="italic text-cu-2">Gómez</span>
        </motion.p>
        <HiddenFox id={5} variant="tail" className="absolute bottom-2 right-[4%] h-14 w-16 md:h-20 md:w-24" />
      </motion.div>
      <div className="mono-label flex justify-between border-t border-sand/15 py-4 text-sand/50">
        <span>© 2026 {d.rights}</span>
        <span>cyphound</span>
      </div>
    </footer>
  );
}
