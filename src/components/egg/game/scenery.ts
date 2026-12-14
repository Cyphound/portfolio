import { SPR, TILE, type Assets, type Spr, type SprName, type TileName } from "./assets";

/**
 * The four backdrops. Each one stacks prerendered parallax layers and adds live
 * details on top: smoke, steam, haul trucks, the crowd, vicuñas, and in El Tatio a full
 * day that goes from dawn to a starry night and starts again.
 */

export const H = 400;
export const GROUND_TOP = 296;

type RGB = [number, number, number];
type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mod = (a: number, n: number) => ((a % n) + n) % n;
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** stable pseudo random for decor placement */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

type Key = { at: number; sky: RGB[]; tint: RGB; haze: RGB; stars: number; warm: number };
const key = (at: number, sky: string[], tint: string, haze: string, stars: number, warm: number): Key => ({ at, sky: sky.map(rgb), tint: rgb(tint), haze: rgb(haze), stars, warm });

/** One day in El Tatio. It starts right before sunrise, when the geysers are at their best. */
const DAY: Key[] = [
  key(0, ["#141a42", "#4a3f7c", "#b5647f", "#f6a673"], "#8f8ac0", "#e79a8e", 0.45, 0.5),
  key(0.12, ["#3f5aa0", "#a98cc0", "#f5b0a0", "#ffe2b4"], "#ffd9c2", "#ffd0b0", 0, 1),
  key(0.3, ["#2f80c8", "#7cbbe0", "#c4e2e8", "#f2ecd8"], "#ffffff", "#e6eef0", 0, 0.35),
  key(0.5, ["#3f74b8", "#9fc0d4", "#f0dcb8", "#ffe2a8"], "#fff0d6", "#f8e2c0", 0, 0.6),
  key(0.62, ["#4c4c94", "#d97f7c", "#ffac62", "#ffd98c"], "#ffc592", "#ffb888", 0, 1),
  key(0.71, ["#221f58", "#7c407c", "#d6586a", "#f69a5c"], "#b98aa4", "#d87c80", 0.3, 0.7),
  key(0.8, ["#050920", "#0d1740", "#1f2f6a", "#3d4f88"], "#6676b4", "#4a5a94", 1, 0),
  key(0.93, ["#060a24", "#111a48", "#2a3474", "#55528a"], "#6f7cb8", "#56609a", 1, 0),
  key(1, ["#141a42", "#4a3f7c", "#b5647f", "#f6a673"], "#8f8ac0", "#e79a8e", 0.45, 0.5),
];
const DAY_LENGTH = 84;

export class Scenery {
  W = 800;
  private stars = Array.from({ length: 170 }, (_, i) => ({ x: hash(i) * 1600, y: Math.pow(hash(i + 500), 1.3) * 250, r: 0.5 + hash(i + 900) ** 3 * 1.5, s: 1 + hash(i + 1300) * 3 }));
  private vignette: HTMLCanvasElement | null = null;
  private layers: Ctx[] = [];
  /** seconds spent in the final stage */
  dayT = 0;

  constructor(private a: Assets) {}

  /* ---------------- helpers shared with the engine ---------------- */

  sprite(c: Ctx, name: SprName, frame: number, x: number, y: number, scale = 1, rot = 0, flip = false) {
    const im = this.a.img[name];
    if (!im) return;
    const s: Spr = SPR[name];
    const n = s.n ?? 1,
      cols = s.cols ?? 1,
      rows = Math.ceil(n / cols);
    const f = mod(Math.floor(frame), n);
    const cw = im.width / cols,
      ch = im.height / rows;
    c.save();
    c.translate(x, y);
    if (rot) c.rotate(rot);
    c.scale(flip ? -scale : scale, scale);
    c.drawImage(im, (f % cols) * cw, Math.floor(f / cols) * ch, cw, ch, -s.ox, -(s.h - s.oy), s.w, s.h);
    c.restore();
  }

  /** Repeats a seamless layer across the screen. `bottom` is where its lower edge sits. */
  private tile(c: Ctx, name: TileName, dist: number, par: number, bottom: number) {
    const im = this.a.img[name];
    if (!im) return;
    const [w, h] = TILE[name];
    for (let x = -mod(dist * par, w); x < this.W + 10; x += w) {
      if (x + w < -10) continue;
      c.drawImage(im, x, bottom - h, w + 0.6, h);
    }
  }

  puff(c: Ctx, color: string, k: number, x: number, y: number, size: number, alpha: number, rot = 0) {
    const im = this.a.puff(color);
    if (!im || alpha <= 0.004) return;
    const s = im.height;
    c.globalAlpha = Math.min(1, alpha);
    if (rot) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.drawImage(im, mod(k, 4) * s, 0, s, s, -size / 2, -size / 2, size, size);
      c.restore();
    } else c.drawImage(im, mod(k, 4) * s, 0, s, s, x - size / 2, y - size / 2, size, size);
    c.globalAlpha = 1;
  }

  /** A continuous column of smoke or steam made of rising puffs. */
  private plume(c: Ctx, t: number, seed: number, x: number, y: number, o: { h: number; size: number; lean: number; n: number; speed: number; color: string; alpha: number }) {
    for (let i = 0; i < o.n; i++) {
      const p = (t * o.speed + i / o.n + hash(seed)) % 1;
      const wob = Math.sin(p * 5 + seed * 3 + t * 0.6) * o.size * 0.12 * p;
      const a = o.alpha * smooth(0, 0.08, p) * Math.pow(1 - p, 1.3);
      this.puff(c, o.color, i + seed, x + o.lean * p * p + wob, y - o.h * Math.pow(p, 0.8), o.size * (0.22 + p * 0.95), a, (i + seed) * 1.7 + p * 0.8);
    }
  }

  private sky(c: Ctx, stops: RGB[]) {
    const g = c.createLinearGradient(0, 0, 0, GROUND_TOP);
    stops.forEach((s, i) => g.addColorStop([0, 0.36, 0.7, 0.95][i], css(s)));
    c.fillStyle = g;
    c.fillRect(-12, -12, this.W + 24, GROUND_TOP + 24);
  }

  private haze(c: Ctx, color: RGB, top: number, bottom: number, alpha: number) {
    const g = c.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, css(color, 0));
    g.addColorStop(1, css(color, alpha));
    c.fillStyle = g;
    c.fillRect(-12, top, this.W + 24, bottom - top);
  }

  private glow(c: Ctx, x: number, y: number, r: number, color: RGB, alpha: number) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, css(color, alpha));
    g.addColorStop(0.3, css(color, alpha * 0.42));
    g.addColorStop(1, css(color, 0));
    c.save();
    c.globalCompositeOperation = "lighter";
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }

  private starfield(c: Ctx, t: number, dist: number, alpha: number) {
    if (alpha <= 0) return;
    const im = this.a.img.milky;
    c.save();
    c.globalCompositeOperation = "lighter";
    if (im) {
      c.globalAlpha = alpha * 0.95;
      const w = Math.max(this.W * 1.15, 900);
      c.drawImage(im, -mod(dist * 0.004, 60) - 20, -30, w, w / 3);
    }
    c.fillStyle = "#fff4e2";
    for (const s of this.stars) {
      const x = mod(s.x - dist * 0.006, 1600);
      if (x > this.W) continue;
      c.globalAlpha = alpha * (0.45 + 0.55 * Math.sin(t * s.s + s.x));
      if (c.globalAlpha <= 0.02) continue;
      c.beginPath();
      c.arc(x, s.y, s.r, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  /* ---------------- stages ---------------- */

  back(c: Ctx, stage: number, t: number, dist: number) {
    if (stage === 0) this.desert(c, t, dist);
    else if (stage === 1) this.mine(c, t, dist);
    else if (stage === 2) this.stadium(c, t, dist);
    else this.tatio(c, t, dist);
  }

  /** Out of focus shapes passing right in front of the camera, plus light over everything. */
  front(c: Ctx, stage: number, t: number, dist: number, near = 1) {
    c.globalAlpha = near;
    this.tile(c, (["fg_desert", "fg_mine", "fg_stadium", "fg_tatio"] as const)[stage], dist, 1.55, H + 22);
    c.globalAlpha = 1;
    if (stage === 0) this.glow(c, this.W * 0.16, 168, 460, [255, 170, 90], 0.2);
    else if (stage === 1) this.glow(c, this.W * 0.95, 10, 480, [255, 225, 170], 0.2);
    else if (stage === 2) this.confetti(c, t, dist);
    else {
      const d = this.day();
      c.save();
      c.globalCompositeOperation = "multiply";
      c.fillStyle = css(mix([255, 255, 255], d.tint, 0.55));
      c.fillRect(-12, -12, this.W + 24, H + 24);
      c.restore();
      this.glow(c, this.W * 0.84, 170, 420, [255, 180, 110], 0.2 * d.warm);
    }
    this.vig(c);
  }

  private vig(c: Ctx) {
    if (!this.vignette) {
      const v = document.createElement("canvas");
      v.width = 256;
      v.height = 128;
      const x = v.getContext("2d")!;
      x.scale(2, 1);
      const g = x.createRadialGradient(64, 58, 34, 64, 64, 92);
      g.addColorStop(0, "rgba(24,8,28,0)");
      g.addColorStop(1, "rgba(24,8,28,0.55)");
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
      this.vignette = v;
    }
    c.drawImage(this.vignette, -12, -12, this.W + 24, H + 24);
  }

  private desert(c: Ctx, t: number, dist: number) {
    this.sky(c, [rgb("#5a4390"), rgb("#c95f80"), rgb("#f79a63"), rgb("#ffdba0")]);
    const sx = this.W * 0.16,
      sy = 176;
    this.glow(c, sx, sy, 330, [255, 176, 96], 0.75);
    c.fillStyle = "#fff6dc";
    c.beginPath();
    c.arc(sx, sy, 23, 0, TAU);
    c.fill();
    this.glow(c, sx, sy, 70, [255, 240, 200], 0.8);
    c.globalAlpha = 0.55;
    this.tile(c, "clouds", dist + t * 60, 0.03, 172);
    c.globalAlpha = 1;
    this.tile(c, "desert_far", dist, 0.06, 296);
    this.haze(c, rgb("#ffc890"), 190, 282, 0.5);
    for (let i = 0; i < 3; i++) {
      const a = t * 0.22 + i * 2.1;
      this.sprite(c, "condor", 1 + Math.sin(t * 0.5 + i) * 0.9, this.W * (0.55 + 0.1 * i) + Math.cos(a) * 70, 74 + i * 15 + Math.sin(a) * 15, 0.2 + i * 0.03, 0, Math.sin(a) > 0);
    }
    this.tile(c, "desert_mid", dist, 0.17, 298);
    this.haze(c, rgb("#ffb87c"), 236, 296, 0.42);
    // a dust devil wandering between the mesas and the dunes
    const dx = mod(620 - dist * 0.24 + Math.sin(t * 0.4) * 40, this.W + 500) - 200;
    for (let i = 0; i < 15; i++) {
      const p = i / 14;
      this.puff(c, "#f0b27c", i, dx + Math.sin(t * 5 + p * 7) * (3 + p * 11) + p * p * 26, 290 - p * 84, 14 + p * 34, 0.34 * (1 - p * 0.6), t * 3 + i);
    }
    this.tile(c, "desert_near", dist, 0.42, 312);
    this.decor(c, dist, 0.62, 880, (i, x) => {
      if (hash(i) > 0.42) this.sprite(c, "cactus", 0, x, 310, 0.5 + hash(i + 9) * 0.22);
      else this.sprite(c, "rock_b", 0, x, 310, 0.55, 0, hash(i + 4) > 0.5);
    });
    this.haze(c, rgb("#ffa765"), 262, 312, 0.22);
    this.tile(c, "desert_ground", dist, 1, H);
  }

  private mine(c: Ctx, t: number, dist: number) {
    this.sky(c, [rgb("#4f8fb8"), rgb("#9cc4cf"), rgb("#f0dfc0"), rgb("#fbe0b2")]);
    this.glow(c, this.W * 0.95, 20, 360, [255, 230, 180], 0.55);
    c.globalAlpha = 0.8;
    this.tile(c, "clouds", dist + t * 50, 0.03, 150);
    c.globalAlpha = 1;
    // the pit, with trucks crawling along its benches
    const par = 0.08;
    const far = dist - 4000; // the stage opens with the pit in the middle of the view
    this.tile(c, "mine_far", far, par, 306);
    const off = mod(far * par, 2000);
    for (let k = 0; k < 2; k++) {
      const x0 = k * 2000 - off;
      const lanes = [
        [196, 560, 1000, 1, 0.09],
        [215, 590, 1000, -1, 0.1],
        [238, 600, 980, 1, 0.115],
      ];
      lanes.forEach(([y, a, b, dir, s], l) => {
        for (let j = 0; j < 3; j++) {
          const p = mod(t * 0.016 * dir + j / 3 + l * 0.17, 1);
          const x = x0 + a + (b - a) * p;
          if (x < -20 || x > this.W + 20) continue;
          for (let d = 1; d < 5; d++) this.puff(c, "#f3d9b4", d + j, x - dir * d * 4.5, y - 2 - d * 0.6, 6 + d * 2.4, 0.34 - d * 0.06);
          this.sprite(c, "truck", 0, x, y, s, 0, dir < 0);
        }
      });
      // a blast every now and then
      const bt = mod(t, 11);
      if (bt < 6) for (let i = 0; i < 9; i++) this.puff(c, "#e9cba6", i, x0 + 760 + (i - 4) * (5 + bt * 5), 236 - hash(i) * 24 * Math.min(1, bt * 2) - bt * 5, 14 + bt * 13, 0.75 * smooth(0, 0.25, bt) * Math.pow(1 - bt / 6, 1.4), i);
    }
    this.haze(c, rgb("#f6dcb6"), 240, 300, 0.4);
    this.tile(c, "mine_mid", dist, 0.3, 308);
    this.decor(c, dist, 0.34, 1500, (i, x) => {
      this.sprite(c, "smelter", 0, x + 120, 303, 0.8);
      for (const [dx, dy, s] of [
        [-52, 134, 1],
        [-28, 112, 0.8],
      ])
        this.plume(c, t, i * 3 + dy, x + 120 + dx, 303 - dy, { h: 78 * s, size: 74 * s, lean: -120, n: 11, speed: 0.1, color: "#fbf1e4", alpha: 0.95 });
    });
    this.decor(c, dist, 0.5, 820, (i, x) => {
      if (i % 2) this.sprite(c, "shovel", 0, x, 306, 0.82);
      else {
        const tx = x + Math.sin(t * 0.25 + i) * 60;
        const bump = Math.sin(t * 18) * 0.5;
        for (let d = 0; d < 6; d++) this.puff(c, "#e6c49a", d, tx - 44 - d * 15 - mod(t * 40, 15), 300 - d * 2.4, 22 + d * 8, 0.4 - d * 0.06, d + t);
        this.sprite(c, "truck", 0, tx, 307 + bump, 0.72);
      }
    });
    this.haze(c, rgb("#eec69a"), 268, 312, 0.35);
    this.tile(c, "mine_ground", dist, 1, H);
  }

  private stadium(c: Ctx, t: number, dist: number) {
    this.sky(c, [rgb("#070a22"), rgb("#101640"), rgb("#1d2558"), rgb("#2b2a5c")]);
    this.starfield(c, t, dist, 0.7);
    const par = 0.34;
    // the crowd has three drawings; each block jumps on its own beat so the wave travels
    const beat = Math.floor(t * 6.2) % 3;
    this.tile(c, (["stand_0", "stand_1", "stand_2"] as const)[beat], dist, par, 284);
    // camera flashes
    c.fillStyle = "#ffffff";
    for (let i = 0; i < 7; i++) {
      const slot = Math.floor(t * 5 + i * 0.37);
      const p = (t * 5 + i * 0.37) % 1;
      if (hash(slot * 7 + i) > 0.55 || p > 0.4) continue;
      const x = hash(slot * 13 + i * 5) * this.W,
        y = 100 + hash(slot * 3 + i) * 130,
        r = 5 * (1 - p * 2.2);
      c.globalAlpha = 0.9;
      c.beginPath();
      c.moveTo(x, y - r);
      c.quadraticCurveTo(x, y, x + r, y);
      c.quadraticCurveTo(x, y, x, y + r);
      c.quadraticCurveTo(x, y, x - r, y);
      c.quadraticCurveTo(x, y, x, y - r);
      c.fill();
    }
    c.globalAlpha = 1;
    // orange smoke flares in the stand
    this.decor(c, dist, par, 690, (i, x) => {
      this.glow(c, x, 214, 70, [255, 110, 40], 0.5 + 0.12 * Math.sin(t * 21 + i));
      this.plume(c, t, i, x, 214, { h: 150, size: 120, lean: -70, n: 13, speed: 0.16, color: "#ff8a3c", alpha: 0.5 });
    });
    this.tile(c, "stand_roof", dist, 0.3, 112);
    // floodlights: the lamps sit every 160 units on the roof edge
    const off = mod(dist * 0.3, 160);
    c.save();
    c.globalCompositeOperation = "lighter";
    for (let x = 80 - off; x < this.W + 120; x += 160) {
      const g = c.createLinearGradient(0, 100, 0, 330);
      g.addColorStop(0, "rgba(255,240,205,0.22)");
      g.addColorStop(1, "rgba(255,240,205,0)");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - 20, 100);
      c.lineTo(x + 20, 100);
      c.lineTo(x + 92, 330);
      c.lineTo(x - 92, 330);
      c.fill();
    }
    c.restore();
    for (let x = 80 - off; x < this.W + 60; x += 160) this.glow(c, x, 99, 46, [255, 244, 214], 0.55);
    this.tile(c, "led", dist + t * 90, 0.4, 303);
    this.haze(c, rgb("#ffd9a0"), 268, 303, 0.12);
    this.tile(c, "pitch", dist, 1, H);
    // light pools on the grass
    c.save();
    c.globalCompositeOperation = "lighter";
    const g = c.createLinearGradient(0, 296, 0, H);
    g.addColorStop(0, "rgba(255,244,190,0.16)");
    g.addColorStop(1, "rgba(255,244,190,0)");
    c.fillStyle = g;
    c.fillRect(-12, 296, this.W + 24, 110);
    c.restore();
  }

  private confetti(c: Ctx, t: number, dist: number) {
    const cols = ["#f47a20", "#fff4e6", "#ffb35c", "#f4f0ff"];
    for (let i = 0; i < 46; i++) {
      const sp = 24 + hash(i) * 34;
      const y = mod(hash(i + 70) * H + t * sp, H + 20) - 10;
      const x = mod(hash(i + 30) * 1400 - dist * (0.5 + hash(i + 5) * 0.9) + Math.sin(t * 1.4 + i) * 18, this.W + 60) - 30;
      const f = Math.cos(t * (3 + hash(i) * 4) + i);
      c.save();
      c.translate(x, y);
      c.rotate(t * (1 + hash(i + 2) * 2) + i);
      c.fillStyle = cols[i % 4];
      c.globalAlpha = 0.92;
      c.fillRect(-2.6, -1.6 * Math.abs(f) - 0.3, 5.2, 3.2 * Math.abs(f) + 0.6);
      c.restore();
    }
    c.globalAlpha = 1;
  }

  /** Scratch canvas with the same logical space as the main one. */
  private layer(i: number, like: Ctx) {
    const main = like.canvas;
    const k = Math.min(1, 1400 / main.width);
    const w = Math.round(main.width * k),
      h = Math.round(main.height * k);
    const x = (this.layers[i] ??= document.createElement("canvas").getContext("2d")!);
    if (x.canvas.width !== w || x.canvas.height !== h) {
      x.canvas.width = w;
      x.canvas.height = h;
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = "source-over";
    x.globalAlpha = 1;
    x.clearRect(0, 0, w, h);
    x.setTransform(w / this.W, 0, 0, h / H, 0, 0);
    x.fillStyle = "#fff";
    return x;
  }

  private day() {
    const p = (this.dayT / DAY_LENGTH) % 1;
    let i = 1;
    while (i < DAY.length - 1 && DAY[i].at < p) i++;
    const a = DAY[i - 1],
      b = DAY[i],
      k = smooth(0, 1, (p - a.at) / (b.at - a.at));
    return {
      p,
      sky: a.sky.map((s, j) => mix(s, b.sky[j], k)),
      tint: mix(a.tint, b.tint, k),
      haze: mix(a.haze, b.haze, k),
      stars: a.stars + (b.stars - a.stars) * k,
      warm: a.warm + (b.warm - a.warm) * k,
    };
  }

  private tatio(c: Ctx, t: number, dist: number) {
    const d = this.day();
    this.sky(c, d.sky);
    this.starfield(c, t, dist, d.stars);
    // sun from 4% to 72% of the day, then the moon
    const s = (d.p - 0.03) / 0.69;
    if (s > 0 && s < 1) {
      const x = this.W * (0.86 - 0.12 * s),
        y = 250 - Math.sin(s * Math.PI) * 200;
      const low = 1 - Math.sin(s * Math.PI);
      this.glow(c, x, y, 190 + 130 * low, mix([255, 236, 190], [255, 150, 80], low), 0.7);
      c.fillStyle = css(mix([255, 252, 236], [255, 226, 170], low));
      c.beginPath();
      c.arc(x, y, 17 + 8 * low, 0, TAU);
      c.fill();
    }
    const m = (d.p - 0.74) / 0.26;
    if (m > 0) {
      const x = this.W * (0.2 + 0.14 * m),
        y = 78 + 170 * Math.pow(Math.abs(m - 0.45) * 1.7, 2.4);
      this.glow(c, x, y, 120, [180, 200, 255], 0.42);
      c.fillStyle = "#f3f1ff";
      c.beginPath();
      c.arc(x, y, 15, 0, TAU);
      c.fill();
      c.fillStyle = "rgba(170,178,215,0.5)";
      for (const [dx, dy, r] of [
        [-4, -3, 3.4],
        [5, 2, 2.6],
        [-1, 7, 2],
        [4, -8, 1.6],
      ]) {
        c.beginPath();
        c.arc(x + dx, y + dy, r, 0, TAU);
        c.fill();
      }
    }
    c.globalAlpha = 0.75 - d.stars * 0.6;
    this.tile(c, "clouds", dist + t * 70, 0.03, 160);
    c.globalAlpha = 1;

    // the land is composed apart so it can take the color of the hour without staining the sky
    const land = this.layer(0, c),
      mask = this.layer(1, c);
    this.tile(land, "tatio_far", dist, 0.055, 290);
    this.tile(mask, "tatio_far", dist, 0.055, 290);
    mask.fillRect(-12, 240, this.W + 24, 90);
    this.haze(land, d.haze, 176, 290, 0.4);
    this.tile(land, "tatio_mid", dist, 0.18, 302);
    this.haze(land, d.haze, 236, 300, 0.26);
    this.tile(land, "tatio_near", dist, 0.42, 312);
    this.decor(land, dist, 0.5, 530, (i, x) => {
      if (hash(i + 3) < 0.3) return;
      const graze = clamp(Math.sin(t * 0.35 + i * 2) * 1.6 + 0.5) * 7;
      this.sprite(land, "vicuna", graze, x, 303, 0.52, 0, hash(i) > 0.5);
      if (hash(i + 1) > 0.4) this.sprite(land, "vicuna", 7 - graze, x + 46, 300, 0.46, 0, hash(i) < 0.5);
    });
    land.globalCompositeOperation = "multiply";
    land.fillStyle = css(mix([255, 255, 255], d.tint, 0.7));
    land.fillRect(-12, -12, this.W + 24, 360);
    land.setTransform(1, 0, 0, 1, 0, 0);
    land.globalCompositeOperation = "destination-in";
    land.drawImage(mask.canvas, 0, 0);
    c.drawImage(land.canvas, 0, 0, this.W, H);

    // steam is white by day and takes the dawn and night colors; quantized so tints stay cached
    const steam = css(mix([255, 255, 255], d.tint, 0.75).map((v) => Math.min(255, Math.round(v / 20) * 20)) as RGB);
    this.decor(c, dist, 0.18, 260, (i, x) => this.plume(c, t, i, x, 264, { h: 92 + hash(i) * 50, size: 62, lean: -46, n: 12, speed: 0.13, color: steam, alpha: 0.85 }));
    // the pools sit every 300 units in this layer, so their steam lines up with them
    this.decor(c, dist, 0.42, 300, (i, x) => this.plume(c, t, i + 40, x + 125, 262, { h: 120 + hash(i + 8) * 70, size: 118, lean: -66, n: 14, speed: 0.15, color: steam, alpha: 0.85 }));
    // a flock of flamingos now and then
    const fx = this.W + 260 - mod(t * 52, this.W + 1500);
    for (let i = 0; i < 7; i++) {
      const r = Math.ceil(i / 2);
      this.sprite(c, "flamingo", t * 9 + i * 2.3, fx + r * 30, 84 + (i % 2 ? r : -r) * 9 + Math.sin(t + i) * 3, 0.34, 0, true);
    }
    this.tile(c, "tatio_ground", dist, 1, H);
    c.save();
    c.globalCompositeOperation = "multiply";
    const shade = mix([255, 255, 255], d.tint, 0.6);
    const g = c.createLinearGradient(0, 292, 0, 318);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(1, css(shade));
    c.fillStyle = g;
    c.fillRect(-12, 292, this.W + 24, 120);
    c.restore();
  }

  /** Calls `draw` for every item placed each `gap` units on a layer with that parallax. */
  private decor(c: Ctx, dist: number, par: number, gap: number, draw: (i: number, x: number) => void) {
    const off = dist * par;
    for (let i = Math.floor((off - 260) / gap); i <= Math.ceil((off + this.W + 260) / gap); i++) draw(i + 1000, i * gap - off);
  }
}
