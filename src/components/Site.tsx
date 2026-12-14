"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Dictionary } from "@/app/[lang]/dictionaries/es";
import { I18nProvider, useI18n, type Lang } from "@/lib/i18n";
import { EggProvider, useEgg } from "./egg/EggProvider";
import EggHud from "./egg/EggHud";
import Cursor from "./Cursor";
import Nav from "./Nav";
import Hero from "./Hero";
import Marquee from "./Marquee";
import Projects from "./Projects";
import About from "./About";
import Process from "./Process";
import Contact from "./Contact";
import Footer from "./Footer";
import FoxMark from "./FoxMark";

// the night scene and the game only load once someone unlocks them
const NightLayer = dynamic(() => import("./egg/NightLayer"), { ssr: false });
const Game = dynamic(() => import("./egg/game/Game"), { ssr: false });

function LangCurtain() {
  const { switching, d } = useI18n();
  return (
    <AnimatePresence>
      {switching && <CurtainPanel label={d.nav.switchTo} />}
    </AnimatePresence>
  );
}

function CurtainPanel({ label }: { label: string }) {
  // keep the target language name even after the dictionary swaps underneath
  const [text] = useState(label);
  return (
    <motion.div
      className="fixed inset-0 z-[75] flex items-center justify-center gap-6 bg-cu text-sand"
      initial={{ clipPath: "inset(0 100% 0 0)" }}
      animate={{ clipPath: "inset(0 0% 0 0)" }}
      exit={{ clipPath: "inset(0 0 0 100%)" }}
      transition={{ duration: 0.5, ease: [0.7, 0, 0.2, 1] }}
    >
      <motion.div initial={{ rotate: -20, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14 }}>
        <FoxMark className="h-20 w-20 drop-shadow-lg" />
      </motion.div>
      <span className="font-serif text-6xl italic md:text-8xl">{text}</span>
    </motion.div>
  );
}

function Inner() {
  const { d, lang } = useI18n();
  const { night, gameOpen } = useEgg();
  return (
    <>
      <Cursor />
      <Nav d={d.nav} lang={lang} />
      <main className="relative">
        <Hero d={d.hero} />
        <Marquee />
        <Projects d={d.projects} lang={lang} />
        <About d={d.about} lang={lang} />
        <Process d={d.process} />
        <Contact d={d.contact} lang={lang} />
      </main>
      <Footer d={d.footer} />
      <LangCurtain />
      <EggHud />
      {night && <NightLayer />}
      {gameOpen && <Game />}
    </>
  );
}

export default function Site({ dicts, initial }: { dicts: Record<Lang, Dictionary>; initial: Lang }) {
  return (
    <I18nProvider dicts={dicts} initial={initial}>
      <EggProvider>
        <Inner />
      </EggProvider>
    </I18nProvider>
  );
}
