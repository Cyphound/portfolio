"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MessagesSquare, PenTool, RefreshCw, Rocket } from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries/es";
import SectionHead from "./SectionHead";
import HiddenFox from "./egg/HiddenFox";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const ICONS = [MessagesSquare, PenTool, RefreshCw, Rocket];

export default function Process({ d }: { d: Dictionary["process"] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const el = track.current!;
        const distance = () => el.scrollWidth - window.innerWidth;
        const tween = gsap.to(el, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: wrap.current,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 1,
            invalidateOnRefresh: true,
          },
        });
        // numerals and progress line ride along with the horizontal tween
        gsap.utils.toArray<HTMLElement>(".step-num").forEach((n) => {
          gsap.fromTo(
            n,
            { yPercent: 40, opacity: 0.2 },
            {
              yPercent: 0,
              opacity: 1,
              ease: "none",
              scrollTrigger: { trigger: n, containerAnimation: tween, start: "left 90%", end: "left 45%", scrub: true },
            },
          );
        });
        gsap.fromTo(".proc-bar", { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: wrap.current, start: "top top", end: () => `+=${distance()}`, scrub: true } });
      });
      return () => mm.revert();
    },
    { scope: wrap },
  );

  return (
    <section id="proceso" className="keep-dark relative z-10 mt-[18vh] bg-ink text-sand">
      <div ref={wrap} className="relative flex h-[100svh] flex-col justify-center overflow-hidden py-[6vh] md:py-[10vh]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: "linear-gradient(#efe6d8 1px, transparent 1px), linear-gradient(90deg, #efe6d8 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />
        <div className="px-[var(--pad)]">
          <SectionHead kicker={d.kicker} title={d.title} dark count="04" />
        </div>
        <div className="proc-scroller">
        <div ref={track} className="flex w-max flex-row gap-4 px-[var(--pad)] pt-6 md:gap-8 md:pt-10">
          {d.steps.map(([title, text], i) => {
            const Icon = ICONS[i];
            return (
              <article
                key={title}
                className="group relative flex h-[min(56svh,520px)] w-[78vw] max-w-[560px] flex-col justify-between border-[1.5px] border-sand/25 p-6 transition-colors duration-500 hover:border-cu-2 md:p-7 min-[900px]:w-[38vw]"
              >
                <div className="flex items-start justify-between">
                  <span className="step-num font-serif text-[clamp(5rem,10vw,10rem)] leading-[0.8] text-cu-2">0{i + 1}</span>
                  <Icon size={28} className="text-sand/60 transition-all duration-500 group-hover:rotate-12 group-hover:text-cu-2" />
                </div>
                <div>
                  <h3 className="font-serif text-[clamp(2.2rem,3.6vw,3.6rem)] leading-none">{title}</h3>
                  <p className="mt-4 max-w-[40ch] leading-relaxed text-sand/75">{text}</p>
                </div>
              </article>
            );
          })}
          <div className="flex w-[40vw] items-center justify-center min-[900px]:w-[22vw]">
            <HiddenFox id={4} variant="eyes" className="h-6 w-16" />
          </div>
        </div>
        </div>
        <div className="mx-[var(--pad)] mt-8 h-px bg-sand/15 md:mt-10">
          <div className="proc-bar h-px origin-left bg-cu-2" />
        </div>
      </div>
    </section>
  );
}
