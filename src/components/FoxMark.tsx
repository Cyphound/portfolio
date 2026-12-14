"use client";

import { motion, type Variants } from "motion/react";

/** Facets of the origami fox (viewBox 0 0 100 100). Same geometry as public/icon.svg. */
export const FACETS: { p: string; fill: string; o?: number }[] = [
  { p: "16,8 40,32 12,46", fill: "#8f3f1c" },
  { p: "84,8 60,32 88,46", fill: "#b5562b" },
  { p: "20,17 33,30 17,37", fill: "#1b1512", o: 0.85 },
  { p: "80,17 67,30 83,37", fill: "#1b1512", o: 0.85 },
  { p: "40,32 60,32 50,56", fill: "#e9a06a" },
  { p: "12,46 40,32 50,56", fill: "#d9773f" },
  { p: "88,46 60,32 50,56", fill: "#b5562b" },
  { p: "12,46 50,56 33,70", fill: "#f6efe3" },
  { p: "88,46 50,56 67,70", fill: "#e3d5bf" },
  { p: "33,70 50,56 50,92", fill: "#d9773f" },
  { p: "67,70 50,56 50,92", fill: "#b5562b" },
  { p: "44,85 56,85 50,93", fill: "#1b1512" },
  { p: "33,48 43,50 36,53", fill: "#1b1512" },
  { p: "67,48 57,50 64,53", fill: "#1b1512" },
];

const centroid = (p: string) => {
  const pts = p.split(" ").map((xy) => xy.split(",").map(Number));
  return [pts.reduce((a, b) => a + b[0], 0) / pts.length, pts.reduce((a, b) => a + b[1], 0) / pts.length];
};

const facetVariants: Variants = {
  rest: { x: 0, y: 0, rotate: 0, opacity: 1 },
  unfold: (i: number) => {
    const [cx, cy] = centroid(FACETS[i].p);
    return { x: (cx - 50) * 0.12, y: (cy - 52) * 0.12, rotate: (i % 2 ? 1 : -1) * 4, opacity: 1 };
  },
  scattered: (i: number) => {
    const [cx, cy] = centroid(FACETS[i].p);
    return { x: (cx - 50) * 1.6, y: (cy - 52) * 1.6 + 30, rotate: (i % 2 ? 1 : -1) * 70, opacity: 0 };
  },
};

type Mode = "static" | "hover" | "assemble";

/**
 * Origami fox mark. `hover` unfolds the facets slightly when the parent is hovered
 * (wrap it in a motion element with whileHover="unfold"); `assemble` flies the
 * facets in from scattered positions, used by the preloader.
 */
export default function FoxMark({ className, mode = "static", title }: { className?: string; mode?: Mode; title?: string }) {
  if (mode === "static") {
    return (
      <svg viewBox="0 0 100 100" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
        {title && <title>{title}</title>}
        {FACETS.map((f, i) => (
          <polygon key={i} points={f.p} fill={f.fill} fillOpacity={f.o} />
        ))}
      </svg>
    );
  }
  return (
    <motion.svg
      viewBox="0 0 100 100"
      className={`overflow-visible ${className ?? ""}`}
      aria-hidden
      initial={mode === "assemble" ? "scattered" : "rest"}
      animate="rest"
      variants={{ rest: {}, unfold: {}, scattered: {} }}
    >
      {FACETS.map((f, i) => (
        <motion.polygon
          key={i}
          points={f.p}
          fill={f.fill}
          custom={i}
          variants={facetVariants}
          fillOpacity={f.o}
          style={{ originX: "50%", originY: "50%", transformBox: "fill-box" }}
          transition={
            mode === "assemble"
              ? { type: "spring", stiffness: 120, damping: 14, delay: 0.1 + i * 0.05 }
              : { type: "spring", stiffness: 300, damping: 18 }
          }
        />
      ))}
    </motion.svg>
  );
}

/** Contour-line fox used as the night emblem (option 02). */
export function TopoFox({ className, light }: { className?: string; light?: boolean }) {
  const pts = [
    [16, 8],
    [40, 30],
    [60, 30],
    [84, 8],
    [89, 46],
    [67, 71],
    [50, 93],
    [33, 71],
    [11, 46],
  ];
  const levels = [1, 0.8, 0.61, 0.43, 0.26];
  const minor = light ? "#cfc8df" : "#1b1512";
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {levels.map((s, i) => {
        const d = pts.map(([x, y], k) => `${k ? "L" : "M"}${(50 + (x - 50) * s).toFixed(2)} ${(64 + (y - 64) * s).toFixed(2)}`).join(" ") + "Z";
        const major = i % 2 === 0;
        return (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={major ? "#e8894a" : minor}
            strokeWidth={major ? 3.4 : 2}
            strokeLinejoin="round"
            opacity={major ? 1 : 0.75}
          />
        );
      })}
      <circle cx="50" cy="64" r="3.2" fill="#e8894a" />
    </svg>
  );
}
