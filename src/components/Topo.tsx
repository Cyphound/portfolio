"use client";

import { useEffect, useRef } from "react";

/**
 * Animated topographic map of the Atacama: contour lines traced with marching
 * squares over drifting gradient noise. The cursor raises a soft hill.
 * Runs at ~30fps, pauses when the tab is hidden, and draws a single frame
 * when the visitor prefers reduced motion.
 */
export default function Topo() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const cx = cv.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 768px)").matches;
    const S = mobile ? 18 : 15;
    let W = 0,
      H = 0,
      cols = 0,
      rows = 0,
      dpr = 1;
    let field = new Float32Array(0);

    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(W / S) + 1;
      rows = Math.ceil(H / S) + 1;
      field = new Float32Array(cols * rows);
    };
    size();

    // Perlin noise
    const P = new Uint8Array(512);
    {
      const p = Array.from({ length: 256 }, (_, i) => i);
      let seed = 29;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 255; i > 0; i--) {
        const j = (rnd() * (i + 1)) | 0;
        [p[i], p[j]] = [p[j], p[i]];
      }
      for (let i = 0; i < 512; i++) P[i] = p[i & 255];
    }
    const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const grad = (h: number, x: number, y: number, z: number) => {
      const u = h < 8 ? x : y;
      const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
      return (h & 1 ? -u : u) + (h & 2 ? -v : v);
    };
    const noise = (x: number, y: number, z: number) => {
      const X = Math.floor(x) & 255,
        Y = Math.floor(y) & 255,
        Z = Math.floor(z) & 255;
      x -= Math.floor(x);
      y -= Math.floor(y);
      z -= Math.floor(z);
      const u = fade(x),
        v = fade(y),
        w = fade(z);
      const A = P[X] + Y,
        AA = P[A] + Z,
        AB = P[A + 1] + Z,
        B = P[X + 1] + Y,
        BA = P[B] + Z,
        BB = P[B + 1] + Z;
      return lerp(
        lerp(lerp(grad(P[AA] & 15, x, y, z), grad(P[BA] & 15, x - 1, y, z), u), lerp(grad(P[AB] & 15, x, y - 1, z), grad(P[BB] & 15, x - 1, y - 1, z), u), v),
        lerp(
          lerp(grad(P[AA + 1] & 15, x, y, z - 1), grad(P[BA + 1] & 15, x - 1, y, z - 1), u),
          lerp(grad(P[AB + 1] & 15, x, y - 1, z - 1), grad(P[BB + 1] & 15, x - 1, y - 1, z - 1), u),
          v,
        ),
        w,
      );
    };

    let mx = W * 0.7,
      my = H * 0.4,
      pmx = mx,
      pmy = my,
      scrollY = window.scrollY;
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };
    const onScroll = () => (scrollY = window.scrollY);

    let t = 0;
    let raf = 0;
    let last = 0;
    const LEVELS = 14;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 33) return;
      last = now;
      draw();
    };

    const draw = () => {
      t += 0.0035;
      pmx += (mx - pmx) * 0.08;
      pmy += (my - pmy) * 0.08;
      const off = scrollY * 0.12; // terrain slides gently with scroll
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const x = i * S,
            y = j * S;
          const dx = (x - pmx) / 240,
            dy = (y - pmy) / 240;
          field[j * cols + i] =
            noise(x * 0.0026, (y + off) * 0.0026, t) * 1.1 + noise(x * 0.007, (y + off) * 0.007, t * 1.7) * 0.22 + Math.exp(-(dx * dx + dy * dy)) * 0.32;
        }
      cx.clearRect(0, 0, W, H);
      const night = document.documentElement.dataset.theme === "night";
      for (let l = 0; l < LEVELS; l++) {
        const th = -0.6 + l * (1.3 / LEVELS);
        const major = l % 4 === 0;
        cx.beginPath();
        cx.strokeStyle = night
          ? major
            ? "rgba(143,224,207,.32)"
            : "rgba(190,195,230,.1)"
          : major
            ? "rgba(181,86,43,.5)"
            : "rgba(109,97,87,.2)";
        cx.lineWidth = major ? 1.15 : 0.75;
        for (let j = 0; j < rows - 1; j++)
          for (let i = 0; i < cols - 1; i++) {
            const a = field[j * cols + i],
              b = field[j * cols + i + 1],
              c = field[(j + 1) * cols + i + 1],
              d = field[(j + 1) * cols + i];
            const k = (a > th ? 8 : 0) | (b > th ? 4 : 0) | (c > th ? 2 : 0) | (d > th ? 1 : 0);
            if (k === 0 || k === 15) continue;
            const x = i * S,
              y = j * S;
            const e0x = x + (S * (th - a)) / (b - a),
              e1y = y + (S * (th - b)) / (c - b),
              e2x = x + (S * (th - d)) / (c - d),
              e3y = y + (S * (th - a)) / (d - a);
            const seg = (x1: number, y1: number, x2: number, y2: number) => {
              cx.moveTo(x1, y1);
              cx.lineTo(x2, y2);
            };
            switch (k) {
              case 1:
              case 14:
                seg(x, e3y, e2x, y + S);
                break;
              case 2:
              case 13:
                seg(e2x, y + S, x + S, e1y);
                break;
              case 3:
              case 12:
                seg(x, e3y, x + S, e1y);
                break;
              case 4:
              case 11:
                seg(e0x, y, x + S, e1y);
                break;
              case 5:
                seg(x, e3y, e0x, y);
                seg(e2x, y + S, x + S, e1y);
                break;
              case 6:
              case 9:
                seg(e0x, y, e2x, y + S);
                break;
              case 7:
              case 8:
                seg(x, e3y, e0x, y);
                break;
              case 10:
                seg(x, e3y, e2x, y + S);
                seg(e0x, y, x + S, e1y);
                break;
            }
          }
        cx.stroke();
      }
    };

    const onResize = () => {
      size();
      if (reduce) draw();
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) raf = requestAnimationFrame(frame);
    };

    window.addEventListener("resize", onResize);
    if (reduce) draw();
    else {
      window.addEventListener("pointermove", onMove);
      window.addEventListener("scroll", onScroll, { passive: true });
      document.addEventListener("visibilitychange", onVis);
      raf = requestAnimationFrame(frame);
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0 h-full w-full" />;
}
