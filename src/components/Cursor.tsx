"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, useMotionValue, useSpring, AnimatePresence } from "motion/react";
import { useEgg } from "./egg/EggProvider";

/**
 * Copper dot that trails the pointer. Grows into a verdigris disc over anything
 * interactive, and shows a label when the hovered element has data-cursor="Texto".
 */
const MQ = "(pointer: fine)";
const subscribeMQ = (cb: () => void) => {
  const m = window.matchMedia(MQ);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

export default function Cursor() {
  const { night, gameOpen } = useEgg();
  const enabled = useSyncExternalStore(subscribeMQ, () => window.matchMedia(MQ).matches, () => false);
  const [mode, setMode] = useState<"idle" | "hover" | "label">("idle");
  const [label, setLabel] = useState("");
  const [down, setDown] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 500, damping: 40, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 500, damping: 40, mass: 0.4 });
  const visible = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    document.body.classList.add("has-cursor");

    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      visible.current = true;
      const t = (e.target as HTMLElement)?.closest<HTMLElement>("[data-cursor], a, button, input, textarea, [role='button']");
      if (t?.dataset.cursor) {
        setMode("label");
        setLabel(t.dataset.cursor);
      } else if (t) {
        setMode("hover");
      } else {
        setMode("idle");
      }
    };
    const dn = () => setDown(true);
    const up = () => setDown(false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", dn);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", dn);
      window.removeEventListener("pointerup", up);
      document.body.classList.remove("has-cursor");
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  // inside the game the cursor stays a plain dot, with a light ring that reads on any scenery
  const eyes = night && !gameOpen && mode === "idle";
  const size = mode === "label" ? 96 : mode === "hover" ? 56 : eyes ? 34 : 14;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[100] flex items-center justify-center rounded-full"
      style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%", boxShadow: gameOpen ? "0 0 0 2px #efe6d8, 0 2px 10px rgb(0 0 0 / 0.45)" : "none" }}
      animate={{
        width: size,
        height: size,
        scale: down ? 0.8 : 1,
        backgroundColor: eyes
          ? "rgba(0,0,0,0)"
          : mode === "idle"
            ? "rgba(181,86,43,1)"
            : mode === "hover"
              ? night
                ? "rgba(143,224,207,0.25)"
                : "rgba(47,122,107,0.28)"
              : night
                ? "rgba(232,137,74,1)"
                : "rgba(27,21,18,1)",
      }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
    >
      {eyes && (
        <svg viewBox="0 0 64 22" className="h-full w-full overflow-visible" style={{ filter: "drop-shadow(0 0 6px #f2c14e)" }}>
          <g style={{ transformBox: "fill-box", transformOrigin: "50% 50%", animation: "blink-eyes 3.2s infinite" }}>
            <path d="M6 12 Q16 2 26 12 Q16 18 6 12Z" fill="#f2c14e" />
            <path d="M38 12 Q48 2 58 12 Q48 18 38 12Z" fill="#f2c14e" />
            <ellipse cx="16" cy="11" rx="2" ry="4.5" fill="#0c1222" />
            <ellipse cx="48" cy="11" rx="2" ry="4.5" fill="#0c1222" />
          </g>
        </svg>
      )}
      <AnimatePresence>
        {mode === "label" && (
          <motion.span
            key={label}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            className="mono-label text-sand"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
