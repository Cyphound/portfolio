"use client";

import { useRef } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import {
  Atom,
  BarChart3,
  Bot,
  Braces,
  Code2,
  Cpu,
  Database,
  Flame,
  GitBranch,
  Layers,
  MonitorCog,
  Smartphone,
  Terminal,
  Wind,
  type LucideIcon,
} from "lucide-react";

const ROW_A: [LucideIcon, string][] = [
  [Layers, "Next.js"],
  [Atom, "React"],
  [Braces, "TypeScript"],
  [Wind, "Tailwind"],
  [Flame, "Firebase"],
  [Smartphone, "Flutter"],
  [Cpu, "Kotlin"],
  [Bot, "Gemini API"],
];
const ROW_B: [LucideIcon, string][] = [
  [Code2, "Python"],
  [Database, "MySQL"],
  [BarChart3, "Power BI"],
  [Terminal, "Linux"],
  [MonitorCog, "Windows"],
  [Smartphone, "Android ROMs"],
  [GitBranch, "GitHub Flow"],
  [Layers, "UI / UX"],
];

const wrap = (min: number, max: number, v: number) => {
  const r = max - min;
  return ((((v - min) % r) + r) % r) + min;
};

function Row({ items, base, dark }: { items: [LucideIcon, string][]; base: number; dark?: boolean }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const { scrollY } = useScroll();
  const vel = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(vel, [-1500, 0, 1500], [-4, 0, 4], { clamp: false });
  const skew = useTransform(vel, [-2500, 2500], [6, -6]);
  const dir = useRef(1);
  const pct = useTransform(x, (v) => `${wrap(-50, 0, v)}%`);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    let move = dir.current * base * (delta / 1000);
    const f = factor.get();
    if (f < 0) dir.current = -1;
    else if (f > 0) dir.current = 1;
    move += dir.current * move * f;
    x.set(x.get() + move);
  });

  const list = [...items, ...items, ...items, ...items];
  return (
    <div className={`overflow-hidden ${dark ? "bg-ink text-sand" : "bg-sand text-ink"}`}>
      <motion.div style={{ x: pct, skewX: skew }} className="flex w-max gap-12 py-4 will-change-transform">
        {list.map(([Icon, label], i) => (
          <span key={i} className="mono-label flex items-center gap-3 text-sm">
            <Icon size={16} className={dark ? "text-cu-2" : "text-cu"} />
            {label}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

export default function Marquee() {
  return (
    <div className="relative z-10 -rotate-1 border-y-[1.5px] border-ink" aria-label="Stack">
      <Row items={ROW_A} base={-2.2} dark />
      <div className="border-t-[1.5px] border-ink">
        <Row items={ROW_B} base={1.8} />
      </div>
    </div>
  );
}
