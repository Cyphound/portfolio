"use client";

import { useRef, useSyncExternalStore, type CSSProperties } from "react";
import { motion, useInView, useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { ArrowUpRight, Check, Lock } from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries/es";
import { GithubIcon } from "./BrandIcons";
import { MockACG, MockCobreWash, MockNuamTax } from "./Mocks";
import SectionHead from "./SectionHead";
import HiddenFox from "./egg/HiddenFox";

type Item = Dictionary["projects"]["items"][number];

const LG = "(min-width: 1024px)";
const subLG = (cb: () => void) => {
  const m = window.matchMedia(LG);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

const MOCKS = { cobrewash: MockCobreWash, nuamtax: MockNuamTax, acg: MockACG } as const;

function Card({
  item,
  i,
  n,
  d,
  lang,
  progress,
}: {
  item: Item;
  i: number;
  n: number;
  d: Dictionary["projects"];
  lang: "es" | "en";
  progress: MotionValue<number>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  // stacking (shrink + dim the cards underneath) only on large screens
  const stack = useSyncExternalStore(subLG, () => window.matchMedia(LG).matches, () => false);
  const target = stack ? 1 - (n - 1 - i) * 0.05 : 1;
  const scale = useTransform(progress, [i / n, 1], [1, target]);
  const dim = useTransform(progress, [i / n, 1], [0, stack && i !== n - 1 ? 0.35 : 0]);

  // tilt for the mock
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 150, damping: 18 });
  const sry = useSpring(ry, { stiffness: 150, damping: 18 });

  const Mock = MOCKS[item.slug as keyof typeof MOCKS];

  return (
    <div ref={ref} className="flex items-start py-4 lg:sticky lg:top-0 lg:min-h-[100svh] lg:py-0 lg:pt-[calc(var(--stack-top)+var(--i)*22px)]" style={{ "--i": i } as CSSProperties}>
      <div className="relative w-full">
      {i === n - 1 && <HiddenFox id={2} variant="peek" className="absolute -top-[30px] right-10 h-9 w-14" />}
      <motion.article
        style={{ scale }}
        className="relative w-full origin-top overflow-hidden border-[1.5px] border-ink bg-sand/95 backdrop-blur-sm"
      >
        <motion.div style={{ opacity: dim }} className="pointer-events-none absolute inset-0 z-20 bg-ink" />
        <header className="mono-label flex items-center justify-between border-b-[1.5px] border-ink px-5 py-3">
          <span className="flex items-center gap-4">
            <span className="text-cu">
              {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
            </span>
            <span className="hidden sm:inline">{item.type}</span>
          </span>
          <span>{item.year}</span>
        </header>

        <div className="grid gap-8 p-5 md:p-7 lg:grid-cols-[1fr_1.15fr] lg:gap-10">
          <div className="flex flex-col">
            <h3 className="font-serif text-[clamp(3rem,5.6vw,5rem)] leading-[0.9] tracking-[-0.03em]">{item.name}</h3>
            <p className="mt-4 max-w-[56ch] text-[0.95rem] leading-relaxed text-ink/80">{item.summary}</p>

            <dl className="mt-5 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
              {[
                [d.client, item.client],
                [d.role, item.role],
                [d.team, item.team],
              ].map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="mono-label pt-0.5 text-mut">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>

            <ul className="mt-5 space-y-1.5 text-sm">
              {item.points.map((p) => (
                <li key={p} className="flex gap-3">
                  <Check size={16} className="mt-0.5 shrink-0 text-verd" />
                  {p}
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap gap-2">
              {item.stack.map((s) => (
                <span key={s} className="rounded-full border border-ink/70 px-3 py-1 font-mono text-[11px]">
                  {s}
                </span>
              ))}
            </div>

            <div className="mt-auto flex flex-wrap gap-3 pt-6">
              {item.live && (
                <a href={item.live} target="_blank" rel="noreferrer" className="btn btn-cu" data-cursor={d.view}>
                  {d.live} <ArrowUpRight size={15} />
                </a>
              )}
              {item.repo && (
                <a href={item.repo} target="_blank" rel="noreferrer" className="btn" data-cursor={d.repo}>
                  <GithubIcon size={15} /> {d.repo}
                </a>
              )}
              {!item.live && !item.repo && (
                <span className="mono-label flex items-center gap-2 text-mut">
                  <Lock size={14} /> {d.private}
                </span>
              )}
            </div>
          </div>

          <div
            className="flex items-center [perspective:1200px]"
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              ry.set(((e.clientX - r.left) / r.width - 0.5) * 10);
              rx.set(-((e.clientY - r.top) / r.height - 0.5) * 10);
            }}
            onPointerLeave={() => {
              rx.set(0);
              ry.set(0);
            }}
          >
            <motion.div style={{ rotateX: srx, rotateY: sry }} className="w-full">
              <Mock lang={lang} active={inView} />
            </motion.div>
          </div>
        </div>
      </motion.article>
      </div>
    </div>
  );
}

export default function Projects({ d, lang }: { d: Dictionary["projects"]; lang: "es" | "en" }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const n = d.items.length;
  return (
    <section id="proyectos" className="relative z-10 px-[var(--pad)] pt-[16vh] [--stack-top:5.5rem]">
      <SectionHead kicker={d.kicker} title={d.title} count={`${String(n).padStart(2, "0")}`} />
      <div ref={ref} className="relative">
        {d.items.map((item, i) => (
          <Card key={item.slug} item={item} i={i} n={n} d={d} lang={lang} progress={scrollYProgress} />
        ))}
      </div>
    </section>
  );
}
