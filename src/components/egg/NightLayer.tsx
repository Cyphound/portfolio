"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { TopoFox } from "../FoxMark";

/* ---------------- sky ---------------- */

function Sky() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const cx = cv.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0,
      H = 0,
      dpr = 1;
    let band: HTMLCanvasElement;
    type Star = { x: number; y: number; r: number; a: number; s: number };
    let stars: Star[] = [];
    let shoot: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
    let nextShoot = performance.now() + 2500;

    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.round((W * H) / 5200) }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() < 0.08 ? 1.6 : Math.random() * 1 + 0.3,
        a: Math.random() * 0.6 + 0.3,
        s: Math.random() * 2 + 0.5,
      }));
      // the Milky Way, painted once: soft glow plus dense dust along a diagonal
      band = document.createElement("canvas");
      band.width = W * dpr;
      band.height = H * dpr;
      const b = band.getContext("2d")!;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      const ang = -0.55;
      b.translate(W / 2, H / 2);
      b.rotate(ang);
      const len = Math.hypot(W, H);
      for (let i = 0; i < 26; i++) {
        const x = (Math.random() - 0.5) * len;
        const y = gauss() * H * 0.06;
        const r = 60 + Math.random() * 160;
        const g = b.createRadialGradient(x, y, 0, x, y, r);
        const warm = Math.random() < 0.3;
        g.addColorStop(0, warm ? "rgba(242,167,102,0.07)" : "rgba(170,190,255,0.08)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        b.fillStyle = g;
        b.beginPath();
        b.arc(x, y, r, 0, Math.PI * 2);
        b.fill();
      }
      for (let i = 0; i < 2600; i++) {
        const x = (Math.random() - 0.5) * len;
        const y = gauss() * H * 0.09;
        b.fillStyle = `rgba(230,226,239,${Math.random() * 0.5 + 0.1})`;
        b.fillRect(x, y, Math.random() * 1.1 + 0.2, Math.random() * 1.1 + 0.2);
      }
      // dark dust lane
      b.fillStyle = "rgba(8,12,24,0.35)";
      for (let i = 0; i < 40; i++) {
        b.beginPath();
        b.ellipse((Math.random() - 0.5) * len, gauss() * H * 0.02, 50 + Math.random() * 90, 6 + Math.random() * 10, 0, 0, Math.PI * 2);
        b.fill();
      }
    };
    build();

    let raf = 0,
      last = 0;
    const draw = (now: number) => {
      cx.clearRect(0, 0, W, H);
      cx.drawImage(band, 0, 0, W, H);
      const t = now / 1000;
      for (const s of stars) {
        cx.globalAlpha = reduce ? s.a : s.a * (0.65 + 0.35 * Math.sin(t * s.s + s.x));
        cx.fillStyle = "#e6e2ef";
        cx.beginPath();
        cx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        cx.fill();
      }
      cx.globalAlpha = 1;
      // the warm glow of Calama on the horizon
      const g = cx.createLinearGradient(0, H, 0, H * 0.7);
      g.addColorStop(0, "rgba(232,137,74,0.16)");
      g.addColorStop(1, "rgba(232,137,74,0)");
      cx.fillStyle = g;
      cx.fillRect(0, H * 0.7, W, H * 0.3);

      if (!reduce) {
        if (!shoot && now > nextShoot) {
          shoot = { x: Math.random() * W * 0.7 + W * 0.2, y: Math.random() * H * 0.3, vx: -9, vy: 4, life: 1 };
          nextShoot = now + 5000 + Math.random() * 6000;
        }
        if (shoot) {
          const sg = cx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * 12, shoot.y - shoot.vy * 12);
          sg.addColorStop(0, `rgba(255,255,255,${shoot.life})`);
          sg.addColorStop(1, "rgba(255,255,255,0)");
          cx.strokeStyle = sg;
          cx.lineWidth = 1.6;
          cx.beginPath();
          cx.moveTo(shoot.x, shoot.y);
          cx.lineTo(shoot.x - shoot.vx * 12, shoot.y - shoot.vy * 12);
          cx.stroke();
          shoot.x += shoot.vx;
          shoot.y += shoot.vy;
          shoot.life -= 0.02;
          if (shoot.life <= 0) shoot = null;
        }
      }
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return;
      last = now;
      draw(now);
    };
    const onResize = () => build();
    window.addEventListener("resize", onResize);
    if (reduce) draw(performance.now());
    else raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}

/* ---------------- running fox (side view, origami) ---------------- */

export function RunningFoxArt({ className }: { className?: string }) {
  const leg = (x: number, delay: number, back?: boolean) => (
    <g style={{ transformBox: "fill-box", transformOrigin: "50% 0%", animation: `fox-leg 0.32s ${delay}s ease-in-out infinite alternate` }}>
      <polygon points={`${x},44 ${x + 6},44 ${x + 4},62 ${x},62`} fill={back ? "#8f3f1c" : "#b5562b"} />
      <polygon points={`${x - 1},62 ${x + 5},62 ${x + 5},65 ${x - 2},65`} fill="#1b1512" />
    </g>
  );
  return (
    <svg viewBox="0 0 120 70" className={className} aria-hidden>
      <g style={{ transformBox: "fill-box", transformOrigin: "100% 50%", animation: "wag 0.6s ease-in-out infinite" }}>
        <polygon points="4,26 34,32 28,46" fill="#d9773f" />
        <polygon points="4,26 14,27 9,33" fill="#f6efe3" />
      </g>
      {leg(36, 0.16, true)}
      {leg(70, 0, true)}
      <polygon points="26,32 80,27 86,44 32,48" fill="#b5562b" />
      <polygon points="42,46 78,42 72,48 46,50" fill="#f6efe3" />
      {leg(42, 0)}
      {leg(76, 0.16)}
      <polygon points="78,25 100,21 114,33 94,40 82,38" fill="#d9773f" />
      <polygon points="94,40 114,33 100,38" fill="#f6efe3" />
      <polygon points="84,23 88,6 97,21" fill="#8f3f1c" />
      <polygon points="87,20 89,11 93,20" fill="#1b1512" fillOpacity=".8" />
      <polygon points="111,31 115,33 111,35" fill="#1b1512" />
      <circle cx="99" cy="27" r="1.8" fill="#1b1512" />
    </svg>
  );
}

function RunningFox() {
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const first = setTimeout(() => setRun(1), 1300);
    const id = setInterval(() => setRun((r) => r + 1), 22000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  if (!run) return null;
  return (
    <motion.div
      key={run}
      aria-hidden
      className="pointer-events-none fixed bottom-[9vh] left-0 z-[44] w-[clamp(90px,11vw,150px)]"
      initial={{ x: "-20vw" }}
      animate={{ x: "115vw" }}
      transition={{ duration: 4.2, ease: "linear" }}
    >
      <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 0.32, repeat: Infinity }}>
        <RunningFoxArt className="w-full drop-shadow-[0_6px_10px_rgba(0,0,0,0.4)]" />
      </motion.div>
    </motion.div>
  );
}

/* ---------------- footprints that follow your scroll ---------------- */

type Paw = { id: number; x: number; y: number; rot: number };

function Footprints() {
  const [paws, setPaws] = useState<Paw[]>([]);
  useEffect(() => {
    let last = window.scrollY;
    let acc = 0;
    let n = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - last;
      last = y;
      acc += Math.abs(dy);
      if (acc < 110) return;
      acc = 0;
      const id = ++n;
      const down = dy > 0;
      const side = id % 2 ? -1 : 1;
      const lane = window.innerWidth < 768 ? 14 : Math.max(26, window.innerWidth * 0.025);
      const paw: Paw = {
        id,
        x: lane + side * 9,
        y: y + window.innerHeight * (down ? 0.72 : 0.28),
        rot: (down ? 180 : 0) + side * 8,
      };
      setPaws((p) => [...p.slice(-28), paw]);
      timers.push(setTimeout(() => setPaws((p) => p.filter((q) => q.id !== id)), 5200));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute left-0 top-0 z-[5] h-0 w-full">
      {paws.map((p) => (
        <svg
          key={p.id}
          viewBox="0 0 20 22"
          className="absolute h-5 w-5 text-cu-2"
          style={{
            left: p.x,
            top: p.y,
            ["--paw-t" as string]: `translate(-50%,-50%) rotate(${p.rot}deg)`,
            animation: "paw-in 5.2s ease-out forwards",
          }}
        >
          <ellipse cx="10" cy="15" rx="5.2" ry="4.4" fill="currentColor" />
          <ellipse cx="4" cy="8.5" rx="2" ry="2.6" fill="currentColor" />
          <ellipse cx="8" cy="4.5" rx="2" ry="2.6" fill="currentColor" />
          <ellipse cx="12" cy="4.5" rx="2" ry="2.6" fill="currentColor" />
          <ellipse cx="16" cy="8.5" rx="2" ry="2.6" fill="currentColor" />
        </svg>
      ))}
    </div>
  );
}

/* ---------------- moon ---------------- */

function Moon() {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed right-[6vw] top-[16vh] z-0 h-[clamp(70px,9vw,130px)] w-[clamp(70px,9vw,130px)]"
      initial={{ opacity: 0, scale: 0.6, y: 40 }}
      animate={{ opacity: 1, scale: 1, y: [0, -10, 0] }}
      transition={{ opacity: { duration: 1.2, delay: 0.6 }, scale: { duration: 1.2, delay: 0.6 }, y: { duration: 8, repeat: Infinity, ease: "easeInOut" } }}
    >
      <div className="absolute inset-[-60%] rounded-full bg-[radial-gradient(circle,rgba(232,137,74,0.28),rgba(232,137,74,0)_65%)]" />
      <TopoFox className="relative h-full w-full" light />
    </motion.div>
  );
}

export default function NightLayer() {
  return (
    <>
      <Sky />
      <Moon />
      <RunningFox />
      <Footprints />
    </>
  );
}
