"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import type { Dictionary } from "@/app/[lang]/dictionaries/es";
import SectionHead from "./SectionHead";
import HiddenFox from "./egg/HiddenFox";
import FoxMark from "./FoxMark";

type Fam = "front" | "mobile" | "back" | "sys";

const ELEMENTS: { s: string; n: string; f: Fam; es: string; en: string }[] = [
  { s: "Nx", n: "Next.js", f: "front", es: "CobreWash, NuamTax", en: "CobreWash, NuamTax" },
  { s: "Re", n: "React", f: "front", es: "CobreWash, NuamTax", en: "CobreWash, NuamTax" },
  { s: "Ts", n: "TypeScript", f: "front", es: "NuamTax", en: "NuamTax" },
  { s: "Tw", n: "Tailwind", f: "front", es: "NuamTax", en: "NuamTax" },
  { s: "Fm", n: "Framer Motion", f: "front", es: "Animaciones de NuamTax", en: "NuamTax animations" },
  { s: "Ux", n: "UI / UX", f: "front", es: "Mi especialidad", en: "My specialty" },
  { s: "Fl", n: "Flutter", f: "mobile", es: "ACG", en: "ACG" },
  { s: "Dt", n: "Dart", f: "mobile", es: "ACG", en: "ACG" },
  { s: "Kt", n: "Kotlin", f: "mobile", es: "App Android de CobreWash", en: "CobreWash Android app" },
  { s: "Ad", n: "Android", f: "mobile", es: "Custom ROMs", en: "Custom ROMs" },
  { s: "Fb", n: "Firebase", f: "back", es: "CobreWash, NuamTax", en: "CobreWash, NuamTax" },
  { s: "Gq", n: "GraphQL", f: "back", es: "Data Connect en CobreWash", en: "Data Connect in CobreWash" },
  { s: "Fk", n: "Flask", f: "back", es: "Integración en ACG", en: "Integrated in ACG" },
  { s: "Py", n: "Python", f: "back", es: "Datos y scripts", en: "Data and scripts" },
  { s: "Sq", n: "MySQL", f: "back", es: "Modelado OLTP y OLAP", en: "OLTP and OLAP modeling" },
  { s: "Pb", n: "Power BI", f: "back", es: "Dashboards de BI", en: "BI dashboards" },
  { s: "Ai", n: "Gemini API", f: "back", es: "Asistente de NuamTax", en: "NuamTax assistant" },
  { s: "Lx", n: "Linux", f: "sys", es: "CachyOS, Arch, Hyprland", en: "CachyOS, Arch, Hyprland" },
  { s: "Wn", n: "Windows", f: "sys", es: "Soporte TI", en: "IT support" },
  { s: "Gt", n: "Git", f: "sys", es: "GitHub Flow", en: "GitHub Flow" },
  { s: "Vc", n: "Vercel", f: "sys", es: "Deploys", en: "Deploys" },
  { s: "Sc", n: "Scrum", f: "sys", es: "Todos mis proyectos", en: "Every project" },
];

const FAM: Record<Fam, string> = {
  front: "bg-cu text-sand border-cu",
  mobile: "bg-verd text-sand border-verd",
  back: "bg-ink text-sand border-ink",
  sys: "bg-sand-2 text-ink border-ink",
};

function Word({ children, range, progress }: { children: string; range: [number, number]; progress: MotionValue<number> }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return (
    <span className="relative mr-[0.25em] inline-block">
      <motion.span style={{ opacity }}>{children}</motion.span>
    </span>
  );
}

function Statement({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 1", "end 0.88"] });
  const words = text.split(" ");
  return (
    <p ref={ref} className="font-serif text-[clamp(2rem,4.4vw,4.4rem)] leading-[1.05] tracking-[-0.02em]">
      {words.map((w, i) => (
        <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
          {w}
        </Word>
      ))}
    </p>
  );
}

export default function About({ d, lang }: { d: Dictionary["about"]; lang: "es" | "en" }) {
  return (
    <section id="sobre-mi" className="relative z-10 px-[var(--pad)] pt-[18vh]">
      <SectionHead kicker={d.kicker} title={d.title} />

      <div className="grid gap-12 pt-8 lg:grid-cols-[1.6fr_1fr] lg:gap-20">
        <div>
          <Statement text={d.statement} />
          <div className="mt-10 grid gap-6 text-[1.05rem] leading-relaxed text-ink/80 md:grid-cols-2">
            {d.body.map((p, i) => (
              <motion.p
                key={i}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.9, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
              >
                {p}
              </motion.p>
            ))}
          </div>
        </div>

        <motion.aside
          className="h-fit border-[1.5px] border-ink bg-sand/90 backdrop-blur-sm lg:sticky lg:top-28"
          initial={{ opacity: 0, rotate: 2, y: 40 }}
          whileInView={{ opacity: 1, rotate: 0, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex items-center justify-between border-b-[1.5px] border-ink px-4 py-3">
            <span className="mono-label">Bayron Gómez</span>
            <span className="mono-label text-cu">cyphound</span>
          </div>
          <div className="flex items-center gap-5 border-b-[1.5px] border-ink p-5">
            <FoxMark className="h-20 w-20 shrink-0" />
            <p className="font-serif text-2xl leading-tight">
              Frontend
              <br />
              <span className="italic text-cu">&amp; UI/UX</span>
            </p>
          </div>
          <dl className="divide-y divide-ink/15">
            {d.card.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
                <dt className="mono-label pt-0.5 text-mut">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </motion.aside>
      </div>

      {/* Periodic table */}
      <div className="pt-[14vh]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="flex items-end gap-3">
              <h3 className="font-serif text-[clamp(2.4rem,5vw,4.5rem)] leading-none tracking-[-0.02em]">{d.tableTitle}</h3>
              <HiddenFox id={3} variant="sit" className="mb-1 h-12 w-11" />
            </div>
            <p className="mt-3 max-w-[48ch] text-ink/70">{d.tableSub}</p>
          </div>
          <ul className="flex flex-wrap gap-4">
            {(Object.keys(FAM) as Fam[]).map((f) => (
              <li key={f} className="mono-label flex items-center gap-2">
                <span className={`h-3 w-3 border ${FAM[f]}`} />
                {d.families[f]}
              </li>
            ))}
          </ul>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-11">
          {ELEMENTS.map((e, i) => (
            <motion.div
              key={e.s}
              tabIndex={0}
              className="el aspect-[5/6]"
              initial={{ opacity: 0, y: 40, rotateX: -60 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.8, delay: (i % 11) * 0.04 + Math.floor(i / 11) * 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="el-inner">
                <div className={`el-face flex flex-col justify-between border-[1.5px] p-2 ${FAM[e.f]}`}>
                  <span className="font-mono text-[10px] opacity-80">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-center font-serif text-[clamp(2rem,3.2vw,3rem)] leading-none">{e.s}</span>
                  <span className="truncate font-mono text-[10px]">{e.n}</span>
                </div>
                <div className="el-face el-back flex flex-col justify-between border-[1.5px] border-ink bg-sand p-2 text-ink">
                  <span className="font-mono text-[10px] text-cu">{e.s}</span>
                  <span className="font-sans text-xs leading-snug">{lang === "es" ? e.es : e.en}</span>
                  <span className="font-mono text-[10px] text-mut">{e.n}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
