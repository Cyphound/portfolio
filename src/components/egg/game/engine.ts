import { ANCHOR } from "./anchors";
import { Assets, type SprName } from "./assets";
import { H, Scenery } from "./scenery";

/**
 * "Zorro del Desierto": an endless runner through Calama.
 *   0  the Atacama desert at golden hour
 *   1  Chuquicamata, the open-pit mine
 *   2  the Zorros del Desierto stadium at night
 *   3  the El Tatio geysers, which go on forever with their own day and night
 * Logical units with a fixed height of 400, so the game feels the same on any screen.
 */

export type Sound = "jump" | "double" | "duck" | "land" | "coin" | "power" | "shield" | "hit" | "stage";

export type Events = {
  onStage?: (stage: number) => void;
  onOver?: (score: number, record: boolean) => void;
  onSound?: (s: Sound, n?: number) => void;
};

export const STAGES = 4;
/** meters at which each stage begins */
const STAGE_AT = [0, 700, 1600, 2600];
const PX_PER_M = 12;
const COIN_POINTS = 10;

const FEET = 350;
const G = 2500;
const JUMP_V = 650;
const DOUBLE_V = 610;
const STAND_H = 44;
const DUCK_H = 25;
const MAGNET_TIME = 9;
/** height of the point the fox spins around */
const PIVOT = 26;

type Kind =
  | "rock_a"
  | "rock_b"
  | "cactus"
  | "condor"
  | "ore"
  | "tire"
  | "barrier"
  | "bucket"
  | "cones"
  | "ball"
  | "dummy"
  | "drone"
  | "llareta"
  | "vent"
  | "geyser"
  | "flamingo";

/**
 * box: hit boxes relative to the anchor (left, right, bottom, top; up is positive)
 * y: height of the anchor over the ground, v: extra speed toward the fox
 * high: passes overhead, so the answer is to duck
 */
type Def = { box: [number, number, number, number][]; y?: number; v?: number; high?: boolean };

const DEF: Record<Kind, Def> = {
  rock_a: { box: [[-15, 15, 0, 22]] },
  rock_b: {
    box: [
      [-25, 24, 0, 18],
      [-18, 6, 0, 37],
    ],
  },
  cactus: {
    box: [
      [-6, 6, 0, 60],
      [-15, 15, 22, 44],
    ],
  },
  condor: { box: [[-22, 20, -20, 8]], y: 59, v: 70, high: true },
  ore: {
    box: [
      [-23, 22, 0, 20],
      [-18, 8, 0, 29],
    ],
  },
  tire: {
    box: [
      [-15, 15, -24, 18],
      [-22, 22, -14, 10],
    ],
    y: 26,
    v: 80,
  },
  barrier: { box: [[-21, 21, 0, 33]] },
  bucket: { box: [[-21, 21, 4, 400]], y: 34, high: true },
  cones: { box: [[-19, 19, 0, 20]] },
  ball: { box: [[-10, 10, -10, 10]], y: 14, v: 95 },
  dummy: { box: [[-19, 19, 0, 57]] },
  drone: { box: [[-24, 24, -12, 9]], y: 51, v: 55, high: true },
  llareta: { box: [[-21, 21, 0, 23]] },
  vent: { box: [[-17, 17, 0, 17]] },
  geyser: {
    box: [
      [-15, 20, 0, 24],
      [-7, 7, 0, 84],
    ],
  },
  flamingo: { box: [[-26, 24, -18, 7]], y: 57, v: 60, high: true },
};

const SPAWN: [Kind, number][][] = [
  [
    ["rock_a", 0.34],
    ["rock_b", 0.26],
    ["cactus", 0.2],
    ["condor", 0.2],
  ],
  [
    ["ore", 0.28],
    ["tire", 0.27],
    ["barrier", 0.23],
    ["bucket", 0.22],
  ],
  [
    ["cones", 0.24],
    ["ball", 0.28],
    ["dummy", 0.25],
    ["drone", 0.23],
  ],
  [
    ["llareta", 0.24],
    ["vent", 0.2],
    ["geyser", 0.22],
    ["flamingo", 0.16],
    ["rock_b", 0.1],
    ["condor", 0.08],
  ],
];

type Ob = { kind: Kind; x: number; y: number; vy: number; t: number; hit?: boolean };
type Coin = { x: number; y: number; t: number; pulled?: boolean };
type Item = { kind: "helmet" | "magnet"; x: number; y: number; t: number };
type Part = {
  type: "puff" | "spark";
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number;
  max: number;
  size: number;
  grow: number;
  color: string;
  k: number;
};

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const pick = <T,>(table: [T, number][]) => {
  let r = Math.random();
  for (const [v, p] of table) if ((r -= p) <= 0) return v;
  return table[table.length - 1][0];
};

const DUST = ["#e8a878", "#d9b48c", "#7fc069", "#ecd6b8"];
/** scarf colors: oxidized copper, and the home team's orange and white in the stadium */
const VERD: [string, string] = ["#2f8f7e", "#1f6a5e"];
const SCARF: [string, string][] = [VERD, VERD, ["#f47a20", "#fff4e6"], VERD];
const SWEEP = ["#e9a673", "#e3b184", "#ff9a52", "#ffffff"];
const SWEEP_TIME = 1.9;
const BANNER_TIME = 2.8;

const freshRun = () => ({
  dist: 0,
  speed: 340,
  elapsed: 0,
  coins: 0,
  combo: 0,
  comboT: 0,
  score: 0,
  stage: 0,
  nextStage: 0,
  sweep: -1,
  banner: BANNER_TIME,
  nextOb: 700,
  lastHigh: false,
  powerIn: 14,
  obs: [] as Ob[],
  gold: [] as Coin[],
  items: [] as Item[],
  shake: 0,
  flash: 0,
  fy: FEET,
  vy: 0,
  onGround: true,
  jumps: 0,
  holdT: 0,
  coyote: 0,
  buffer: 0,
  flip: 0,
  squash: 0,
  shield: false,
  safe: 0,
  magnet: 0,
  dieT: 0,
});

export class Runner {
  state: "ready" | "running" | "paused" | "dying" | "over" = "ready";
  best = 0;
  stageNames: string[];
  /** no camera shake, for people who prefer reduced motion */
  calm = false;
  readonly assets = new Assets();

  private cx: CanvasRenderingContext2D;
  private art: Scenery;
  private W = 800;
  private scale = 1;
  private raf = 0;
  private last = 0;
  private clock = 0;

  /** everything that starts over with each run */
  private r = freshRun();
  private parts: Part[] = [];
  private holding = false;
  private duckHeld = false;
  private phase = 0;
  private scarf = Array.from({ length: 9 }, (_, i) => ({ x: 150 - i * 6, y: 300, px: 150 - i * 6, py: 300 }));
  private lostHelmet: { x: number; y: number; vx: number; vy: number; r: number } | null = null;

  constructor(
    private cv: HTMLCanvasElement,
    private ev: Events,
    stageNames: string[],
  ) {
    this.cx = cv.getContext("2d", { alpha: false })!;
    this.stageNames = stageNames;
    this.art = new Scenery(this.assets);
    this.resize();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  resize() {
    // layout size instead of the rect, because the dialog scales while it opens
    const w = this.cv.clientWidth,
      h = this.cv.clientHeight;
    if (!w || !h) return;
    const k = Math.min(window.devicePixelRatio || 1, 2, 2200 / w);
    this.cv.width = Math.round(w * k);
    this.cv.height = Math.round(h * k);
    this.scale = this.cv.height / H;
    this.W = this.cv.width / this.scale;
    this.art.W = this.W;
  }

  destroy() {
    cancelAnimationFrame(this.raf);
  }

  start() {
    this.r = freshRun();
    this.parts = [];
    this.lostHelmet = null;
    this.holding = false;
    this.duckHeld = false;
    this.art.dayT = 0;
    this.state = "running";
    this.ev.onStage?.(0);
  }

  pause() {
    if (this.state === "running") this.state = "paused";
  }
  resume() {
    if (this.state !== "paused") return;
    this.state = "running";
    this.last = performance.now();
  }

  press() {
    this.holding = true;
    if (this.state === "running") this.r.buffer = 0.13;
  }
  release() {
    this.holding = false;
  }
  duck(on: boolean) {
    if (on && !this.duckHeld && this.state === "running") {
      if (this.r.onGround) this.ev.onSound?.("duck");
      else {
        // pressing down in the air drops the fox fast
        this.r.vy = Math.max(this.r.vy, 820);
        this.r.buffer = 0;
      }
    }
    this.duckHeld = on;
  }

  /** Debug helper, only reachable with ?zorro-debug. */
  jumpTo(stage: number) {
    this.r.dist = Math.max(0, STAGE_AT[stage] - 30) * PX_PER_M;
    this.r.stage = Math.max(0, stage - 1);
    this.r.obs = [];
  }

  private get fx() {
    return clamp(this.W * 0.23, 108, 200);
  }
  private get ducking() {
    return this.duckHeld && this.r.onGround;
  }
  private get meters() {
    return Math.floor(this.r.dist / PX_PER_M);
  }

  /* ---------------- update ---------------- */

  private loop(now: number) {
    this.raf = requestAnimationFrame(this.loop);
    let dt = Math.min(1 / 30, (now - (this.last || now)) / 1000);
    this.last = now;
    // a beat of slow motion right after the crash
    if (this.state === "dying") dt *= this.r.dieT < 0.1 ? 0.3 : 0.85;
    if (this.state !== "paused") {
      this.clock += dt;
      if (this.state === "running") this.update(dt);
      else if (this.state === "dying") this.dying(dt);
      else if (this.state === "ready") this.phase += dt * 0.62;
      this.moveParts(dt);
      this.moveScarf(dt);
    }
    if (this.assets.ready[0]) this.draw();
  }

  private update(dt: number) {
    const r = this.r;
    r.elapsed += dt;
    // narrow screens leave less room to react, so they run a little slower
    const fit = clamp(this.W / 760, 0.8, 1);
    r.speed = Math.min(700, 340 + r.elapsed * 4.3) * fit;
    const dx = r.speed * dt;
    r.dist += dx;
    if (r.stage === STAGES - 1) this.art.dayT += dt;

    this.moveFox(dt);
    this.advanceStage(dt);

    // spawning stops a little before a stage ends so the curtain never hides a threat
    const next = STAGE_AT[r.stage + 1];
    const closing = next !== undefined && next * PX_PER_M - r.dist < this.W + 160 && this.assets.ready[r.stage + 1];
    r.nextOb -= dx;
    if (r.nextOb <= 0 && !closing && r.sweep < 0) this.spawn();

    for (const o of r.obs) {
      o.x -= dx + (DEF[o.kind].v ?? 0) * dt;
      o.t += dt;
      if (o.kind === "ball") {
        o.vy += 1500 * dt;
        o.y += o.vy * dt;
        if (o.y > FEET - 14) {
          o.y = FEET - 14;
          o.vy = -380;
          this.puff(o.x, FEET, rand(-30, 10), -14, 12, 0.35, DUST[2]);
        }
      }
      if (o.kind === "tire" && Math.random() < dt * 22) this.puff(o.x + 16, FEET - 2, rand(0, 60), rand(-36, -8), rand(8, 15), 0.6, DUST[1]);
    }
    r.obs = r.obs.filter((o) => o.x > -110);

    this.collect(dt, dx);

    r.safe = Math.max(0, r.safe - dt);
    if (r.safe <= 0 && r.sweep < 0) this.collide();

    r.score = this.meters + r.coins * COIN_POINTS;
    r.banner = Math.max(0, r.banner - dt);
    r.shake = Math.max(0, r.shake - dt);
    r.flash = Math.max(0, r.flash - dt);
  }

  /** Coyote time, jump buffer, hold to go higher and a second jump in the air. */
  private moveFox(dt: number) {
    const r = this.r;
    r.coyote = r.onGround ? 0.09 : Math.max(0, r.coyote - dt);
    r.buffer = Math.max(0, r.buffer - dt);
    if (r.buffer > 0 && (r.coyote > 0 || r.jumps < 2)) {
      const second = r.coyote <= 0;
      r.vy = second ? -DOUBLE_V : -JUMP_V;
      r.jumps = second ? 2 : 1;
      r.onGround = false;
      r.coyote = 0;
      r.buffer = 0;
      r.holdT = 0;
      if (second) {
        r.flip = 0.0001;
        for (let i = 0; i < 9; i++) this.puff(this.fx + rand(-16, 22), r.fy - 2, rand(-110, 70), rand(10, 90), rand(10, 17), 0.4, "#fff4e2");
      } else this.kick(7);
      this.ev.onSound?.(second ? "double" : "jump");
    }
    if (!r.onGround) {
      let g = G;
      if (r.vy < 0 && this.holding && r.holdT < 0.2) {
        g *= 0.42;
        r.holdT += dt;
      }
      r.vy += g * dt;
      r.fy += r.vy * dt;
      if (r.fy >= FEET) {
        r.squash = clamp(r.vy / 900, 0.3, 1);
        this.kick(6);
        this.ev.onSound?.("land");
        r.fy = FEET;
        r.vy = 0;
        r.onGround = true;
        r.jumps = 0;
        r.flip = 0;
      }
    }
    if (r.flip) r.flip = Math.min(1, r.flip + dt / 0.42);
    r.squash = Math.max(0, r.squash - dt * 5);
    this.phase += dt * (2.1 + r.speed / 330);
    if (r.onGround && Math.random() < dt * (this.ducking ? 34 : 17))
      this.puff(this.fx - 20 + rand(-6, 6), FEET - 1, -r.speed * 0.25 + rand(-30, 10), rand(-34, -8), rand(6, 11), 0.5, DUST[r.stage]);
  }

  private advanceStage(dt: number) {
    const r = this.r;
    if (r.sweep >= 0) {
      const before = r.sweep;
      r.sweep += dt / SWEEP_TIME;
      if (before < 0.5 && r.sweep >= 0.5) {
        r.stage = r.nextStage;
        r.obs = [];
        r.banner = BANNER_TIME;
        r.nextOb = 520;
        this.ev.onStage?.(r.stage);
      }
      if (r.sweep >= 1) r.sweep = -1;
      return;
    }
    const n = r.stage + 1;
    // on a slow connection the run stays here until the next stage has loaded
    if (n < STAGES && this.meters >= STAGE_AT[n] && this.assets.ready[n]) {
      r.nextStage = n;
      r.sweep = 0;
      this.ev.onSound?.("stage");
    }
  }

  private spawn() {
    const r = this.r;
    let kind = pick(SPAWN[r.stage]);
    // gentle start, and never two ducks in a row
    if (r.elapsed < 7 && (DEF[kind].high || kind === "cactus")) kind = "rock_a";
    if (r.lastHigh && DEF[kind].high) kind = SPAWN[r.stage][0][0];
    const d = DEF[kind];
    r.lastHigh = !!d.high;
    const x = this.W + 70;
    r.obs.push({ kind, x, y: d.y ? FEET - d.y : FEET + 3, vy: kind === "ball" ? -380 : 0, t: Math.random() * 3 });
    const gap = r.speed * rand(0.98, 1.45) * (1 - Math.min(0.14, r.elapsed * 0.0012)) + 130;
    r.nextOb = gap;

    // copper: a low trail under the flyers, an arc that shows the jump, or a line in between
    const roll = Math.random();
    if (d.high) {
      if (roll < 0.6) for (let i = -2; i <= 2; i++) r.gold.push({ x: x + i * 34, y: FEET - 13, t: i * 0.12 });
    } else if (roll < 0.5) {
      const top = Math.max(...d.box.map((b) => b[3])) + 66 + (d.y ?? 0) * 0.4;
      for (let i = -2; i <= 2; i++) r.gold.push({ x: x + i * r.speed * 0.12, y: FEET - top + i * i * 11, t: i * 0.12 });
    } else if (roll < 0.72) {
      const y = FEET - (Math.random() < 0.3 ? 150 : 24);
      for (let i = -2; i <= 2; i++) r.gold.push({ x: x + gap * 0.5 + i * 34, y, t: i * 0.12 });
    }
    if (r.powerIn <= 0) {
      r.powerIn = rand(17, 25);
      r.items.push({ kind: r.shield || Math.random() < 0.45 ? "magnet" : "helmet", x: x + gap * 0.5, y: FEET - 78, t: 0 });
    }
  }

  private collect(dt: number, dx: number) {
    const r = this.r;
    const mx = this.fx + 10,
      my = r.fy - (this.ducking ? 14 : 26);
    r.powerIn -= dt;
    r.magnet = Math.max(0, r.magnet - dt);
    r.comboT = Math.max(0, r.comboT - dt);
    if (!r.comboT) r.combo = 0;

    r.gold = r.gold.filter((n) => {
      n.x -= dx;
      n.t += dt;
      if (r.magnet > 0 && Math.hypot(n.x - mx, n.y - my) < 210) n.pulled = true;
      if (n.pulled) {
        const k = Math.min(1, dt * 11);
        n.x += (mx - n.x) * k + dx * 0.6;
        n.y += (my - n.y) * k;
      }
      if (Math.abs(n.x - mx) < 31 && Math.abs(n.y - my) < 33) {
        r.coins++;
        r.combo++;
        r.comboT = 0.9;
        this.ev.onSound?.("coin", r.combo);
        for (let i = 0; i < 8; i++) this.spark(n.x, n.y, i % 3 ? "#ffb066" : "#fff6e0");
        return false;
      }
      return n.x > -30;
    });

    r.items = r.items.filter((n) => {
      n.x -= dx;
      n.t += dt;
      if (Math.abs(n.x - mx) < 36 && Math.abs(n.y - my) < 42) {
        if (n.kind === "helmet") r.shield = true;
        else r.magnet = MAGNET_TIME;
        r.flash = 0.5;
        this.ev.onSound?.("power");
        for (let i = 0; i < 18; i++) this.spark(n.x, n.y, n.kind === "helmet" ? "#ffd257" : "#ff8d7a");
        return false;
      }
      return n.x > -40;
    });
  }

  private collide() {
    const r = this.r;
    const left = this.fx - 13,
      right = this.fx + 35,
      bottom = r.fy - 4,
      top = r.fy - (this.ducking ? DUCK_H : STAND_H);
    for (const o of r.obs) {
      if (o.hit) continue;
      for (const [x0, x1, y0, y1] of DEF[o.kind].box) {
        if (left < o.x + x1 && right > o.x + x0 && top < o.y - y0 && bottom > o.y - y1) {
          o.hit = true;
          this.struck();
          return;
        }
      }
    }
  }

  private struck() {
    const r = this.r;
    r.shake = 0.4;
    const x = this.fx + 34,
      y = r.fy - 26;
    for (let i = 0; i < 16; i++) this.spark(x, y, i % 2 ? "#fff6e0" : "#ffb066", 1.5);
    for (let i = 0; i < 10; i++) this.puff(x + rand(-12, 12), y + rand(-12, 12), rand(-120, 120), rand(-110, 40), rand(16, 28), 0.6, DUST[r.stage]);
    if (r.shield) {
      r.shield = false;
      r.safe = 1.5;
      this.lostHelmet = { x: this.fx + 24, y: r.fy - 50, vx: -90, vy: -460, r: 0 };
      this.ev.onSound?.("shield");
      return;
    }
    this.ev.onSound?.("hit");
    this.state = "dying";
    r.dieT = 0;
    r.vy = -330;
    r.onGround = false;
    this.duckHeld = false;
  }

  private dying(dt: number) {
    const r = this.r;
    r.dieT += dt;
    r.vy += G * 0.7 * dt;
    r.fy = Math.min(FEET, r.fy + r.vy * dt);
    r.shake = Math.max(0, r.shake - dt);
    if (r.dieT < 0.8) return;
    this.state = "over";
    const record = r.score > this.best;
    if (record) this.best = r.score;
    this.ev.onOver?.(r.score, record);
  }

  /* ---------------- particles ---------------- */

  private puff(x: number, y: number, vx: number, vy: number, size: number, life: number, color: string) {
    this.parts.push({ type: "puff", x, y, vx, vy, g: 0, life, max: life, size, grow: size * 2.2, color, k: Math.floor(Math.random() * 4) });
  }
  private spark(x: number, y: number, color: string, power = 1) {
    const a = Math.random() * TAU,
      v = rand(60, 210) * power,
      life = rand(0.3, 0.6);
    this.parts.push({ type: "spark", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 520, life, max: life, size: rand(1.4, 3), grow: 0, color, k: 0 });
  }
  private kick(n: number) {
    for (let i = 0; i < n; i++) this.puff(this.fx + rand(-24, 24), FEET - 1, rand(-150, 10), rand(-50, -8), rand(8, 14), rand(0.35, 0.6), DUST[this.r.stage]);
  }
  private moveParts(dt: number) {
    const drift = this.state === "running" ? this.r.speed * 0.55 : 0;
    this.parts = this.parts.filter((p) => {
      p.x += (p.vx - drift) * dt;
      p.y += p.vy * dt;
      p.vy += p.g * dt;
      p.size += p.grow * dt;
      p.life -= dt;
      return p.life > 0;
    });
    const h = this.lostHelmet;
    if (!h) return;
    h.x += (h.vx - drift * 0.4) * dt;
    h.y += h.vy * dt;
    h.vy += 1500 * dt;
    h.r -= dt * 9;
    if (h.y > H + 40) this.lostHelmet = null;
  }

  /** The scarf is a small rope simulation hanging from the neck. */
  private moveScarf(dt: number) {
    if (dt <= 0) return;
    const s = this.scarf;
    const wind = this.state === "running" ? 900 + this.r.speed * 4.2 : this.state === "ready" ? 420 : 200;
    const neck = this.neck();
    s[0].x = neck.x;
    s[0].y = neck.y;
    for (let i = 1; i < s.length; i++) {
      const p = s[i];
      const vx = (p.x - p.px) * 0.9,
        vy = (p.y - p.py) * 0.9;
      p.px = p.x;
      p.py = p.y;
      p.x += vx - wind * dt * dt;
      p.y += vy + (520 + Math.sin(this.clock * 13 - i * 0.9) * wind * 0.75) * dt * dt;
    }
    for (let it = 0; it < 4; it++)
      for (let i = 1; i < s.length; i++) {
        const a = s[i - 1],
          b = s[i];
        const dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy) || 1,
          k = (d - 5.4) / d;
        const free = i === 1 ? 1 : 0.5;
        b.x -= dx * k * free;
        b.y -= dy * k * free;
        if (i > 1) {
          a.x += dx * k * 0.5;
          a.y += dy * k * 0.5;
        }
      }
  }

  /* ---------------- draw ---------------- */

  /** current sheet and frame of the fox */
  private pose(): [SprName, number] {
    const r = this.r;
    if (this.state === "ready") return ["fox_idle", Math.floor(this.phase * 10) % 10];
    if (this.state === "dying" || this.state === "over") return ["fox_misc", 1];
    if (!r.onGround) {
      if (r.flip > 0 && r.flip < 1) return ["fox_misc", 0];
      return ["fox_air", Math.round(clamp((r.vy + 520) / 1040) * 5)];
    }
    if (this.ducking) return ["fox_duck", Math.floor(this.phase * 12) % 12];
    return ["fox_run", Math.floor(this.phase * 16) % 16];
  }

  private spin() {
    const { flip, dieT } = this.r;
    if (this.state === "dying" || this.state === "over") return -0.5 * clamp(dieT * 2);
    if (flip > 0 && flip < 1) return TAU * (1 - Math.pow(1 - flip, 1.6));
    return 0;
  }

  /** Neck position on screen, following flips around the middle of the body. */
  private neck() {
    const [sheet, f] = this.pose();
    const n = ANCHOR[sheet][f];
    const a = this.spin(),
      x = n[0] - 1,
      y = PIVOT - n[1];
    return { x: this.fx + x * Math.cos(a) - y * Math.sin(a), y: this.r.fy + 3 - PIVOT + x * Math.sin(a) + y * Math.cos(a) };
  }

  private draw() {
    const c = this.cx,
      r = this.r,
      t = this.clock;
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    c.globalAlpha = 1;
    if (r.shake > 0 && !this.calm) c.translate(rand(-5, 5) * r.shake * 2, rand(-4, 4) * r.shake * 2);

    this.art.back(c, r.stage, t, r.dist);
    if (r.sweep >= 0) this.curtain(c, false);

    for (const o of r.obs) {
      this.shadow(o.x, FEET + 4, o.kind === "ball" ? 13 : 31, o.y < FEET - 26 ? 0.2 : 0.36);
      this.obstacle(o, t);
    }
    for (const n of r.gold) {
      const y = n.y + Math.sin(n.t * 4.4) * 3;
      this.halo(n.x, y, 22, "255,176,96", 0.4);
      this.art.sprite(c, "copper", n.t * 13 + 60, n.x, y, 0.82);
    }
    for (const n of r.items) {
      const y = n.y + Math.sin(n.t * 3) * 7,
        hat = n.kind === "helmet";
      this.halo(n.x, y, 48, hat ? "255,214,110" : "255,150,130", 0.65 + 0.15 * Math.sin(n.t * 7));
      c.strokeStyle = "rgba(255,250,236,0.85)";
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(n.x, y, 24, n.t * 2, n.t * 2 + 4.6);
      c.stroke();
      this.art.sprite(c, n.kind, 0, n.x, y + (hat ? 6 : 0), hat ? 1.15 : 0.9, Math.sin(n.t * 3) * 0.12);
    }
    this.fox(t);
    if (this.lostHelmet) this.art.sprite(c, "helmet", 0, this.lostHelmet.x, this.lostHelmet.y, 0.95, this.lostHelmet.r);
    for (const p of this.parts) {
      const a = p.life / p.max;
      if (p.type === "puff") this.art.puff(c, p.color, p.k, p.x, p.y, p.size * 2, a * 0.7, p.k + p.life);
      else {
        c.globalAlpha = Math.min(1, a * 2);
        c.fillStyle = p.color;
        c.beginPath();
        c.arc(p.x, p.y, p.size * (0.4 + a * 0.6), 0, TAU);
        c.fill();
        c.globalAlpha = 1;
      }
    }
    if (r.sweep >= 0) this.curtain(c, true);
    this.art.front(c, r.stage, t, r.dist, r.sweep < 0 ? 1 : clamp(Math.abs(r.sweep - 0.5) * 5 - 0.6));
    if (r.flash > 0) {
      c.fillStyle = `rgba(255,240,205,${r.flash * 0.36})`;
      c.fillRect(-12, -12, this.W + 24, H + 24);
    }
    if (this.state === "running" || this.state === "paused" || this.state === "dying") this.hud(c);
  }

  private shadow(x: number, y: number, rad: number, a: number) {
    const c = this.cx;
    const g = c.createRadialGradient(x, 0, 0, x, 0, rad);
    g.addColorStop(0, `rgba(38,14,30,${a})`);
    g.addColorStop(0.6, `rgba(38,14,30,${a * 0.6})`);
    g.addColorStop(1, "rgba(38,14,30,0)");
    c.save();
    c.translate(0, y);
    c.scale(1, 0.2);
    c.fillStyle = g;
    c.fillRect(x - rad, -rad, rad * 2, rad * 2);
    c.restore();
  }

  private halo(x: number, y: number, rad: number, color: string, a: number) {
    const c = this.cx;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${color},${a})`);
    g.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = g;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  private obstacle(o: Ob, t: number) {
    const c = this.cx,
      a = this.art;
    const { x, y } = o;
    switch (o.kind) {
      case "condor":
        a.sprite(c, "condor", o.t * 11, x, y + Math.sin(o.t * 5) * 2, 1, 0, true);
        break;
      case "flamingo":
        a.sprite(c, "flamingo", o.t * 13, x, y + Math.sin(o.t * 6) * 2, 1, 0, true);
        break;
      case "tire":
        a.sprite(c, "tire", o.t * 60, x, y);
        break;
      case "ball":
        a.sprite(c, "ball", o.t * 34, x, y, 0.92);
        break;
      case "drone":
        a.sprite(c, "drone", t * 34, x, y + Math.sin(o.t * 6) * 2.5, 1, -0.07);
        this.halo(x + 10, y - 3, 9, "255,80,60", 0.5 + 0.5 * Math.sin(t * 12));
        break;
      case "barrier":
        a.sprite(c, "barrier", t * 3, x, y);
        break;
      case "bucket":
        this.bucket(o, t);
        break;
      case "vent":
      case "geyser":
        this.geyser(x, y, t, o.kind === "geyser");
        break;
      default:
        a.sprite(c, o.kind, 0, x, y);
    }
  }

  /** Shovel bucket hanging from a crane somewhere above the frame. */
  private bucket({ x, y, t: age }: Ob, t: number) {
    const c = this.cx;
    const sway = Math.sin(age * 1.7) * 0.05;
    c.strokeStyle = "#3a323a";
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(x + sway * 300, -10);
    c.lineTo(x + sway * 58, y - 60);
    c.stroke();
    this.art.sprite(c, "bucket", 0, x, y, 1, sway);
    for (let i = 0; i < 3; i++) {
      const p = (t * 1.5 + i / 3) % 1;
      this.art.puff(c, DUST[1], i, x - 10 + i * 10, y + p * 28, 8 + p * 16, 0.5 * (1 - p));
    }
  }

  private geyser(x: number, y: number, t: number, tall: boolean) {
    const c = this.cx;
    this.art.sprite(c, tall ? "sinter" : "vent", 0, x, y, tall ? 0.82 : 0.95);
    const top = y - (tall ? 28 : 19);
    if (tall) {
      const h = 54 + Math.sin(t * 17) * 4;
      const g = c.createLinearGradient(0, top - h, 0, top);
      g.addColorStop(0, "rgba(255,255,255,0.2)");
      g.addColorStop(0.35, "rgba(236,250,252,0.85)");
      g.addColorStop(1, "rgba(160,222,228,0.95)");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - 4, top + 3);
      c.quadraticCurveTo(x - 4.5, top - h * 0.6, x - 8 + Math.sin(t * 23) * 1.5, top - h);
      c.quadraticCurveTo(x, top - h - 12, x + 8 + Math.sin(t * 19) * 1.5, top - h);
      c.quadraticCurveTo(x + 4.5, top - h * 0.6, x + 4, top + 3);
      c.fill();
      c.fillStyle = "#f4feff";
      for (let i = 0; i < 12; i++) {
        const p = (t * 1.6 + i / 12) % 1,
          d = (i % 2 ? 1 : -1) * (4 + (i % 5) * 3.4);
        c.globalAlpha = 1 - p;
        c.beginPath();
        c.arc(x + d * p * 1.7, top - h * (0.9 + 0.35 * Math.sin(p * Math.PI)) + p * p * h * 0.9, 1.8 - p, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
    }
    const n = tall ? 9 : 7;
    for (let i = 0; i < n; i++) {
      const p = (t * (tall ? 0.8 : 0.55) + i / n) % 1;
      this.art.puff(c, "#ffffff", i, x - p * p * 34 + Math.sin(i * 2 + t) * 4, top - (tall ? 44 : 0) - (tall ? 92 : 46) * p, (tall ? 22 : 12) + p * 44, 0.62 * (1 - p), i + p);
    }
  }

  private ribbon(from: number, to: number, color: string, dy = 0) {
    const c = this.cx,
      s = this.scarf,
      n = s.length - 1;
    const edge: [number, number][] = [],
      back: [number, number][] = [];
    for (let i = from; i <= to; i++) {
      const a = s[Math.max(0, i - 1)],
        b = s[Math.min(n, i + 1)];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1,
        w = 2.2 + (2 * i) / n;
      const nx = (-(b.y - a.y) / d) * w,
        ny = ((b.x - a.x) / d) * w;
      edge.push([s[i].x + nx, s[i].y + ny + dy]);
      back.unshift([s[i].x - nx, s[i].y - ny + dy]);
    }
    c.fillStyle = color;
    c.beginPath();
    [...edge, ...back].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
  }

  private fox(t: number) {
    const c = this.cx,
      r = this.r;
    const [sheet, f] = this.pose();
    const up = clamp((FEET - r.fy) / 170);
    this.shadow(this.fx + 6, FEET + 4, 44 * (1 - up * 0.45), 0.4 * (1 - up * 0.6));

    if (r.magnet > 0) {
      const k = r.magnet < 2 ? 0.5 + 0.5 * Math.sin(t * 14) : 1;
      c.strokeStyle = "rgba(255,150,130,0.6)";
      c.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) {
        const p = 1 - ((t * 0.9 + i / 3) % 1);
        c.globalAlpha = (1 - p) * k;
        c.beginPath();
        c.ellipse(this.fx + 6, r.fy - 26, 30 + p * 62, 24 + p * 48, 0, 0, TAU);
        c.stroke();
      }
    }
    c.globalAlpha = r.safe > 0 && Math.floor(t * 18) % 2 ? 0.35 : 1;

    const [main, alt] = SCARF[r.stage];
    const striped = r.stage === 2;
    const under = striped ? "#b8521a" : alt;
    const tip = this.scarf.length - 1;
    this.ribbon(0, tip, under, 1.6);
    this.ribbon(0, tip, main);
    if (striped) for (const i of [2, 4, 6]) this.ribbon(i, i + 1, alt);
    else this.ribbon(tip - 1, tip, "#f2c14e");

    const a = ANCHOR[sheet][f];
    c.save();
    c.translate(this.fx, r.fy + 3 - PIVOT);
    c.rotate(this.spin());
    // squash on landing, a slight stretch while rising
    const q = r.squash * 0.1,
      st = r.onGround ? 0 : clamp(-r.vy / 5200, -0.05, 0.1);
    c.translate(0, PIVOT * q);
    c.scale(1 + q - st * 0.5, 1 - q + st);
    this.art.sprite(c, sheet, f, 0, PIVOT);
    // neck band over the fur
    c.save();
    c.translate(a[0], PIVOT - a[1]);
    c.rotate(Math.PI / 2 - a[2]);
    c.lineCap = "round";
    for (const [color, width, dy] of [
      [under, 5, 0.8],
      [main, 3.6, 0],
    ] as const) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(-5.6, dy);
      c.quadraticCurveTo(0, 3.6 + dy, 5.4, dy);
      c.stroke();
    }
    c.restore();
    if (r.shield) this.art.sprite(c, "helmet", 0, a[3] - 0.5, PIVOT - a[4] + 2.5, 0.78, -a[5]);
    c.restore();
    c.globalAlpha = 1;
  }

  /** A wall of dust, smoke or steam that hides the change of stage. */
  private curtain(c: CanvasRenderingContext2D, near: boolean) {
    const p = this.r.sweep,
      color = SWEEP[this.r.nextStage],
      off = Math.abs(p - 0.5),
      w = this.W;
    if (!near) {
      c.globalAlpha = clamp(1.25 - off * 4.4);
      c.fillStyle = color;
      c.fillRect(-12, -12, w + 24, H + 24);
      c.globalAlpha = 1;
    }
    const n = near ? 9 : 34;
    for (let i = 0; i < n; i++) {
      const u = (i * 0.618) % 1,
        v = (i * 0.377 + 0.1) % 1;
      const size = (near ? 240 : 300) + ((i * 53) % 140);
      const x = w * (1.5 - p * 3 + 0.5) + (u - 0.5) * w * 1.5 + (near ? w * 0.1 : 0);
      this.art.puff(c, color, i, x, v * H * 1.05, size, near ? 0.5 : 0.9 * clamp(1.6 - off * 2.6), i * 1.3 + p * 2);
    }
  }

  /** The only place where points are shown during a run. */
  private hud(c: CanvasRenderingContext2D) {
    const r = this.r;
    c.save();
    c.shadowColor = "rgba(30,8,24,0.55)";
    c.shadowBlur = 6 * this.scale;
    c.shadowOffsetY = 1.5 * this.scale;
    c.fillStyle = "#fff8ec";
    c.textAlign = "right";
    c.font = "500 25px 'IBM Plex Mono', monospace";
    c.fillText(String(r.score).padStart(5, "0"), this.W - 20, 38);
    c.textAlign = "left";
    c.font = "500 17px 'IBM Plex Mono', monospace";
    c.fillText(String(r.coins), 46, 36);
    c.shadowColor = "transparent";
    this.art.sprite(c, "copper", 0, 30, 30, r.comboT > 0.75 ? 0.94 : 0.8);

    let y = 66;
    if (r.shield) {
      this.art.sprite(c, "helmet", 0, 30, y + 5, 0.78);
      y += 32;
    }
    if (r.magnet > 0) {
      this.art.sprite(c, "magnet", 0, 30, y, 0.62);
      c.lineWidth = 3;
      c.lineCap = "round";
      for (const [color, k] of [
        ["rgba(255,248,236,0.3)", 1],
        ["#ff9a80", r.magnet / MAGNET_TIME],
      ] as const) {
        c.strokeStyle = color;
        c.beginPath();
        c.moveTo(50, y);
        c.lineTo(50 + 54 * k, y);
        c.stroke();
      }
    }

    if (r.banner > 0 && (r.sweep < 0 || r.sweep >= 0.5)) {
      const since = BANNER_TIME - r.banner;
      const slide = (1 - Math.min(1, since * 2.2)) ** 3 * 26;
      c.globalAlpha = clamp(Math.min(r.banner * 1.4, since * 2.6));
      c.textAlign = "center";
      c.shadowColor = "rgba(30,8,24,0.6)";
      c.shadowBlur = 14 * this.scale;
      c.font = "500 12px 'IBM Plex Mono', monospace";
      c.fillText(`${r.stage + 1} / ${STAGES}`, this.W / 2, 92 - slide);
      c.font = `italic ${this.W < 600 ? 36 : 48}px 'Instrument Serif', serif`;
      c.fillText(this.stageNames[r.stage] ?? "", this.W / 2, 134 + slide * 0.4);
    }
    c.restore();
  }
}
