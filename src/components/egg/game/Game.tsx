"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { TopoFox } from "../../FoxMark";
import { useEgg } from "../EggProvider";
import { GameAudio } from "./audio";
import { Runner } from "./engine";

type Phase = "loading" | "failed" | "ready" | "running" | "paused" | "over";

const store = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};

const isJump = (e: KeyboardEvent) => e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW";
const isDuck = (e: KeyboardEvent) => e.code === "ArrowDown" || e.code === "KeyS";

export default function Game() {
  const { d } = useI18n();
  const t = d.egg.game;
  const { closeGame } = useEgg();
  const canvas = useRef<HTMLCanvasElement>(null);
  const runner = useRef<Runner | null>(null);
  const audio = useRef<GameAudio | null>(null);
  const touchY = useRef<number | null>(null);
  const stage = useRef(0);
  const [phase, setPhase] = useState<Phase>("loading");
  const [progress, setProgress] = useState(0);
  const [last, setLast] = useState<{ score: number; best: number; record: boolean } | null>(null);
  const [muted, setMuted] = useState(false);

  // mount: engine, art, sound, scroll lock and saved preferences
  useEffect(() => {
    let alive = true;
    const snd = new GameAudio();
    const r: Runner = new Runner(
      canvas.current!,
      {
        onSound: (s, n) => {
          snd.sfx(s, n);
          if (s === "hit") snd.hush();
        },
        onStage: (s) => {
          stage.current = s;
          snd.play(s);
        },
        onOver: (score, record) => {
          if (record) store.set("zorro-best", String(score));
          setLast({ score, best: r.best, record });
          setPhase("over");
        },
      },
      t.stages,
    );
    r.best = Number(store.get("zorro-best")) || 0;
    r.calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    runner.current = r;
    audio.current = snd;
    const m = store.get("zorro-muted") === "1";
    snd.setMuted(m);

    // the first stage opens the game, the rest load while playing
    void (async () => {
      setMuted(m);
      try {
        await r.assets.load(0, (p) => alive && setProgress(p));
        if (!alive) return;
        setPhase("ready");
      } catch {
        if (alive) setPhase("failed");
        return;
      }
      for (const s of [1, 2, 3]) {
        for (let tries = 0; alive && tries < 4 && !r.assets.ready[s]; tries++) {
          try {
            await r.assets.load(s);
          } catch {
            await new Promise((ok) => setTimeout(ok, 3000));
          }
        }
      }
    })();

    // ?zorro-debug exposes the engine in the console: __zorro.jumpTo(2)
    if (new URLSearchParams(window.location.search).has("zorro-debug")) (window as unknown as { __zorro?: Runner }).__zorro = r;

    window.__lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const ro = new ResizeObserver(() => r.resize());
    ro.observe(canvas.current!);
    const away = () => {
      if (!document.hidden || r.state !== "running") return;
      r.pause();
      snd.hush(true);
      setPhase("paused");
    };
    document.addEventListener("visibilitychange", away);
    return () => {
      alive = false;
      r.destroy();
      snd.close();
      ro.disconnect();
      document.removeEventListener("visibilitychange", away);
      document.body.style.overflow = prevOverflow;
      window.__lenis?.start();
    };
    // stage names are kept in sync by the next effect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (runner.current) runner.current.stageNames = t.stages;
  }, [t.stages]);

  const start = useCallback(() => {
    const r = runner.current;
    if (!r || !r.assets.ready[0]) return;
    audio.current?.unlock();
    if (r.state === "paused") {
      r.resume();
      audio.current?.play(stage.current);
    } else if (r.state === "ready" || r.state === "over") r.start();
    else return;
    setPhase("running");
  }, []);

  const pause = useCallback(() => {
    const r = runner.current;
    if (r?.state !== "running") return;
    r.pause();
    audio.current?.hush(true);
    setPhase("paused");
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const r = runner.current;
      if (e.key === "Escape") return closeGame();
      if (!r) return;
      if (e.code === "KeyP") {
        if (r.state === "running") pause();
        else if (r.state === "paused") start();
        return;
      }
      if (isDuck(e)) {
        e.preventDefault();
        r.duck(true);
        return;
      }
      // Enter on a focused button already clicks it
      const onButton = (e.target as HTMLElement).closest("button");
      if (!isJump(e) && !(e.key === "Enter" && !onButton)) return;
      e.preventDefault();
      if (e.repeat) return;
      if (r.state === "running") r.press();
      else start();
    };
    const up = (e: KeyboardEvent) => {
      if (isJump(e)) {
        // Space would also click whatever button still has the focus
        e.preventDefault();
        runner.current?.release();
      }
      if (isDuck(e)) runner.current?.duck(false);
    };
    const blur = () => {
      runner.current?.release();
      runner.current?.duck(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [closeGame, pause, start]);

  // tap to jump, slide the finger down to duck
  const lift = () => {
    touchY.current = null;
    runner.current?.release();
    runner.current?.duck(false);
  };
  const touch = {
    onPointerDown: (e: PointerEvent) => {
      e.preventDefault();
      if (runner.current?.state !== "running") return;
      touchY.current = e.clientY;
      runner.current.press();
    },
    onPointerMove: (e: PointerEvent) => {
      if (touchY.current !== null && e.clientY - touchY.current > 26) runner.current?.duck(true);
    },
    onPointerUp: lift,
    onPointerCancel: lift,
    onPointerLeave: lift,
  };

  const toggleMute = () => {
    const m = !muted;
    setMuted(m);
    audio.current?.setMuted(m);
    store.set("zorro-muted", m ? "1" : "0");
  };

  const iconBtn = "rounded-full p-2 transition-colors hover:bg-[#efe6d8]/10";

  return (
    <motion.div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0c0a09]/85 p-2 backdrop-blur-md lg:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      role="dialog"
      aria-modal
      aria-label={t.title}
    >
      <motion.div
        className="flex w-full max-w-[calc((100dvh-4.5rem)*2)] flex-col overflow-hidden border-[1.5px] border-[#efe6d8]/30 bg-[#1b1512] text-[#efe6d8] lg:max-w-[min(1320px,calc((100dvh-6.5rem)*2))]"
        initial={{ scale: 0.92, y: 30 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 22 }}
      >
        <header className="flex items-center justify-between gap-3 px-4 py-2">
          <div className="flex items-center gap-3">
            <TopoFox className="h-8 w-8" light />
            <h2 className="font-serif text-2xl">{t.title}</h2>
          </div>
          <div className="flex items-center gap-1">
            {phase === "running" && (
              <button onClick={pause} onKeyDown={(e) => e.key === " " && e.preventDefault()} className={iconBtn} aria-label={t.pause}>
                <Pause size={18} />
              </button>
            )}
            <button onClick={toggleMute} className={iconBtn} aria-label={t.sound} aria-pressed={!muted}>
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <button onClick={closeGame} className={iconBtn} aria-label={t.close}>
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="relative aspect-[4/3] w-full touch-none select-none overflow-hidden bg-[#3a1f2c] sm:aspect-[2/1]">
          <canvas ref={canvas} className="absolute inset-0 h-full w-full" {...touch} />

          <AnimatePresence>
            {phase !== "running" && (
              <motion.div
                key={phase}
                className="absolute inset-0 flex items-center justify-center p-4 text-center"
                style={{ background: "radial-gradient(ellipse at 50% 42%, rgb(30 10 24 / 0.72), rgb(30 10 24 / 0.28) 75%)" }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                {phase === "loading" ? (
                  <div className="w-44" role="status">
                    <p className="mono-label">{t.loading}</p>
                    <div className="mt-3 h-[3px] overflow-hidden rounded-full bg-[#efe6d8]/20">
                      <div className="h-full origin-left bg-[#f2a766] transition-transform duration-200" style={{ transform: `scaleX(${progress})` }} />
                    </div>
                  </div>
                ) : phase === "failed" ? (
                  <p className="max-w-[32ch]" role="alert">
                    {t.failed}
                  </p>
                ) : phase === "over" && last ? (
                  <div>
                    <p className="font-serif text-2xl italic sm:text-4xl">{last.record ? t.record : t.over}</p>
                    <p className="font-serif text-7xl leading-none tabular-nums sm:text-9xl">{last.score}</p>
                    {!last.record && (
                      <p className="mono-label mt-2 text-[#efe6d8]/80">
                        {t.best} {last.best}
                      </p>
                    )}
                    <button onClick={start} className="btn btn-cu mt-4 sm:mt-7" autoFocus>
                      <RotateCcw size={14} /> {t.retry}
                    </button>
                  </div>
                ) : (
                  <div className="max-w-[560px]">
                    <h3 className="font-serif text-4xl leading-none sm:text-7xl">{phase === "paused" ? t.paused : t.title}</h3>
                    {phase === "ready" && <p className="mx-auto mt-3 max-w-[44ch] text-sm text-[#efe6d8]/90 max-sm:hidden sm:text-base">{t.tagline}</p>}
                    <button onClick={start} className="btn btn-cu mt-4 sm:mt-6" autoFocus>
                      <Play size={14} /> {phase === "paused" ? t.resume : t.start}
                    </button>
                    <p className="mt-4 text-xs leading-relaxed text-[#efe6d8]/85 sm:mt-6 sm:text-sm pointer-coarse:hidden">{t.controls}</p>
                    <p className="mt-4 hidden text-xs leading-relaxed text-[#efe6d8]/85 pointer-coarse:block">{t.controlsTouch}</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
