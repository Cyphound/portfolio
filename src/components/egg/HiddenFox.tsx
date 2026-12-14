"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FACETS } from "../FoxMark";
import { useEgg } from "./EggProvider";

type Variant = "peek" | "sit" | "eyes" | "tail";

const EARS = new Set([0, 2]);

function Head({ twitch }: { twitch?: boolean }) {
  return (
    <>
      <g style={twitch ? { transformBox: "fill-box", transformOrigin: "100% 100%", animation: "twitch 4.5s ease-in-out infinite" } : undefined}>
        {FACETS.filter((_, i) => EARS.has(i)).map((f, i) => (
          <polygon key={i} points={f.p} fill={f.fill} fillOpacity={f.o} />
        ))}
      </g>
      {FACETS.filter((_, i) => !EARS.has(i)).map((f, i) => (
        <polygon key={i} points={f.p} fill={f.fill} fillOpacity={f.o} />
      ))}
    </>
  );
}

function Art({ variant }: { variant: Variant }) {
  switch (variant) {
    case "peek":
      // only the top of the head shows, as if hiding behind the edge
      return (
        <svg viewBox="8 4 84 50" className="h-full w-full overflow-visible">
          <Head twitch />
        </svg>
      );
    case "sit":
      return (
        <svg viewBox="0 0 64 72" className="h-full w-full overflow-visible">
          <g style={{ transformBox: "fill-box", transformOrigin: "0% 100%", animation: "wag 2.6s ease-in-out infinite" }}>
            <path d="M44 71 C 56 70, 64 60, 62 46 C 58 56, 52 62, 42 64 Z" fill="#d9773f" />
            <path d="M62 46 C 64 52, 62 57, 58 59 C 59 54, 60 50, 62 46 Z" fill="#f6efe3" />
          </g>
          <polygon points="14,71 50,71 42,38 22,38" fill="#b5562b" />
          <polygon points="22,38 32,38 26,71 14,71" fill="#8f3f1c" />
          <polygon points="26,71 38,71 32,44" fill="#f6efe3" />
          <rect x="21" y="68" width="7" height="3" fill="#1b1512" />
          <rect x="36" y="68" width="7" height="3" fill="#1b1512" />
          <svg x="8" y="0" width="48" height="48" viewBox="0 0 100 100">
            <Head twitch />
          </svg>
        </svg>
      );
    case "eyes":
      return (
        <svg viewBox="0 0 64 22" className="h-full w-full overflow-visible">
          <g style={{ transformBox: "fill-box", transformOrigin: "50% 50%", animation: "blink-eyes 3.8s infinite" }}>
            <path d="M6 12 Q16 2 26 12 Q16 18 6 12Z" fill="#f2c14e" />
            <path d="M38 12 Q48 2 58 12 Q48 18 38 12Z" fill="#f2c14e" />
            <ellipse cx="16" cy="11" rx="2" ry="4.5" fill="#1b1512" />
            <ellipse cx="48" cy="11" rx="2" ry="4.5" fill="#1b1512" />
          </g>
          <g style={{ filter: "blur(6px)" }} opacity=".55">
            <circle cx="16" cy="11" r="8" fill="#f2c14e" />
            <circle cx="48" cy="11" r="8" fill="#f2c14e" />
          </g>
        </svg>
      );
    case "tail":
      return (
        <svg viewBox="0 0 70 60" className="h-full w-full overflow-visible">
          <g style={{ transformBox: "fill-box", transformOrigin: "0% 100%", animation: "wag 1.8s ease-in-out infinite" }}>
            <path d="M2 58 C 6 34, 24 12, 56 6 C 64 16, 58 32, 44 42 C 30 52, 16 58, 2 58 Z" fill="#b5562b" />
            <path d="M2 58 C 12 40, 30 22, 56 6 C 50 24, 36 40, 2 58 Z" fill="#d9773f" />
            <path d="M56 6 C 64 14, 62 26, 52 32 C 52 22, 54 14, 56 6 Z" fill="#f6efe3" />
          </g>
        </svg>
      );
  }
}

/** A fox hiding somewhere on the page. Click it to add it to the collection. */
export default function HiddenFox({ id, variant, className }: { id: number; variant: Variant; className?: string }) {
  const { found, find, ready } = useEgg();
  const ref = useRef<HTMLButtonElement>(null);
  const [leaving, setLeaving] = useState(false);
  const gone = found.includes(id) && !leaving;

  return (
    <AnimatePresence>
      {ready && !gone && (
        <motion.button
          ref={ref}
          type="button"
          data-cursor="?"
          aria-label="?"
          className={`z-20 block ${className ?? ""}`}
          initial={{ opacity: 0, y: 10 }}
          animate={leaving ? { y: -60, scale: 1.4, rotate: -12, opacity: 0 } : { opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          whileHover={leaving ? undefined : { scale: 1.15, y: -3 }}
          transition={leaving ? { duration: 0.7, ease: [0.16, 1, 0.3, 1] } : { type: "spring", stiffness: 300, damping: 18 }}
          onClick={(e) => {
            e.stopPropagation();
            if (leaving) return;
            setLeaving(true);
            find(id, ref.current);
          }}
          onAnimationComplete={() => leaving && setLeaving(false)}
        >
          <Art variant={variant} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
