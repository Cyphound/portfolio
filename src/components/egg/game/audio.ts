import type { Sound } from "./engine";

/**
 * Original soundtrack and effects, synthesized live with Web Audio (no files).
 * Every stage has its own tempo, rhythm and arrangement over Andean-sounding instruments:
 * a plucked charango, a breathy quena, a bombo and rattles.
 */

type Note = [step: number, midi: number, steps: number];
type Song = {
  bpm: number;
  /** one chord per bar: bass note and the chord tones */
  chords: [number, number[]][];
  /** melody over the whole progression, in sixteenths */
  lead: Note[];
  pluck: number[];
  bombo: string;
  rattle: string;
  clank?: string;
  clap?: string;
  pad: number;
  bass: string;
  ambience: "wind" | "machine" | "crowd" | "steam";
};

const Am: [number, number[]] = [45, [57, 60, 64, 69]];
const C: [number, number[]] = [48, [55, 60, 64, 67]];
const Gm: [number, number[]] = [43, [55, 59, 62, 67]];
const F: [number, number[]] = [41, [57, 60, 65, 69]];
const Em: [number, number[]] = [40, [55, 59, 64, 67]];
const Dm: [number, number[]] = [38, [57, 62, 65, 69]];

// patterns are 16 sixteenths: "x" strong, "o" soft
const SONGS: Song[] = [
  {
    bpm: 100,
    chords: [Am, C, Gm, Am, F, C, Em, Am],
    lead: [
      [32, 76, 6], [38, 79, 2], [40, 81, 6], [46, 79, 2], [48, 76, 10],
      [64, 72, 4], [68, 74, 2], [70, 76, 6], [78, 74, 2], [80, 72, 6], [88, 67, 6],
      [96, 71, 4], [100, 74, 4], [104, 71, 4], [108, 67, 4], [112, 69, 12],
    ],
    pluck: [0, 2, 1, 3, 2, 1, 3, 2],
    bombo: "x.....o.x.......",
    rattle: "o.x.o.x.o.x.o.xx",
    pad: 0.5,
    bass: "x.......x.....o.",
    ambience: "wind",
  },
  {
    bpm: 112,
    chords: [Am, Am, F, Gm, Am, Am, Dm, Em],
    lead: [
      [0, 69, 2], [3, 69, 2], [6, 72, 2], [8, 71, 4], [14, 67, 2], [16, 69, 8],
      [64, 69, 2], [67, 69, 2], [70, 72, 2], [72, 76, 4], [78, 74, 2], [80, 72, 4], [84, 69, 6],
      [96, 74, 4], [100, 72, 4], [104, 69, 6], [112, 71, 4], [116, 67, 4], [120, 64, 6],
    ],
    pluck: [0, 0, 2, 0, 1, 0, 2, 3],
    bombo: "x..x..x.x..x....",
    rattle: "..x...x...x...x.",
    clank: "....x.......x..o",
    pad: 0.35,
    bass: "x.ox..x.x.ox..x.",
    ambience: "machine",
  },
  {
    bpm: 126,
    chords: [Am, F, C, Gm, Am, F, C, Em],
    lead: [
      [0, 76, 3], [4, 76, 3], [8, 76, 2], [10, 74, 2], [12, 72, 4], [16, 69, 8],
      [32, 79, 3], [36, 79, 3], [40, 79, 2], [42, 76, 2], [44, 74, 4], [48, 74, 8],
      [64, 76, 3], [68, 76, 3], [72, 76, 2], [74, 79, 2], [76, 81, 4], [80, 77, 8],
      [96, 76, 4], [100, 74, 4], [104, 72, 4], [108, 74, 4], [112, 71, 8],
    ],
    pluck: [0, 2, 3, 2, 1, 3, 2, 3],
    bombo: "x...x...x...x.o.",
    rattle: "x.oox.oox.oox.oo",
    clap: "x...x...x.x.x...",
    pad: 0.4,
    bass: "x..x..x.x..x..x.",
    ambience: "crowd",
  },
  {
    bpm: 92,
    chords: [F, C, Gm, Am, F, C, Em, Am],
    lead: [
      [0, 81, 6], [6, 79, 2], [8, 76, 8], [16, 79, 12], [32, 74, 4], [36, 76, 4], [40, 79, 6], [46, 76, 2], [48, 72, 12],
      [64, 77, 6], [70, 76, 2], [72, 72, 8], [80, 76, 6], [86, 74, 2], [88, 72, 4], [92, 67, 4], [96, 71, 8], [104, 74, 6], [112, 69, 14],
    ],
    pluck: [0, 1, 2, 3, 2, 3, 1, 2],
    bombo: "x.........o.....",
    rattle: "....o.......o.x.",
    pad: 0.75,
    bass: "x...............",
    ambience: "steam",
  },
];

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export class GameAudio {
  private ac: AudioContext | null = null;
  private master!: GainNode;
  private music!: GainNode;
  private fx!: GainNode;
  private room!: GainNode;
  private noise!: AudioBuffer;
  private strings = new Map<number, AudioBuffer>();
  private timer: ReturnType<typeof setInterval> | undefined;
  private stage = -1;
  private step = 0;
  private nextAt = 0;
  private amb: { gain: GainNode; src: AudioScheduledSourceNode[] } | null = null;
  private muted = false;

  /** Must run inside a click or key press, or browsers keep the context suspended. */
  unlock() {
    if (!this.ac) {
      const a = (this.ac = new AudioContext());
      this.master = a.createGain();
      this.master.gain.value = this.muted ? 0 : 0.85;
      const comp = a.createDynamicsCompressor();
      this.master.connect(comp).connect(a.destination);
      this.music = a.createGain();
      this.music.gain.value = 0;
      this.music.connect(this.master);
      this.fx = a.createGain();
      this.fx.gain.value = 0.75;
      this.fx.connect(this.master);

      this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

      // a short open-air reverb
      const len = Math.floor(a.sampleRate * 1.7),
        ir = a.createBuffer(2, len, a.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const b = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) b[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2;
      }
      const conv = a.createConvolver();
      conv.buffer = ir;
      this.room = a.createGain();
      this.room.gain.value = 0.32;
      this.room.connect(conv).connect(this.music);
    }
    void this.ac.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ac) this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ac.currentTime, 0.04);
  }

  /** Starts the theme of a stage, or keeps it going if it is already playing. */
  play(stage: number) {
    if (!this.ac) return;
    const now = this.ac.currentTime;
    this.music.gain.cancelScheduledValues(now);
    this.music.gain.setTargetAtTime(0.5, now, 0.35);
    if (stage !== this.stage) {
      this.stage = stage;
      this.step = 0;
      this.nextAt = now + 0.12;
      this.ambience(SONGS[stage].ambience);
    }
    this.nextAt = Math.max(this.nextAt, now + 0.05);
    this.timer ??= setInterval(() => this.schedule(), 50);
  }

  /** Fades the music out. `keep` remembers the position, for pauses. */
  hush(keep = false) {
    clearInterval(this.timer);
    this.timer = undefined;
    if (!this.ac) return;
    this.music.gain.cancelScheduledValues(this.ac.currentTime);
    this.music.gain.setTargetAtTime(0, this.ac.currentTime, keep ? 0.08 : 0.3);
    if (!keep) this.stage = -1;
  }

  close() {
    clearInterval(this.timer);
    void this.ac?.close();
    this.ac = null;
  }

  /* ---------------- sequencer ---------------- */

  private schedule() {
    const a = this.ac,
      s = SONGS[this.stage];
    if (!a || !s) return;
    const sixteenth = 60 / s.bpm / 4;
    // after a throttled tab, skip ahead instead of playing everything at once
    if (this.nextAt < a.currentTime - 0.3) this.nextAt = a.currentTime + 0.05;
    while (this.nextAt < a.currentTime + 0.22) {
      this.tick(s, this.step, this.nextAt, sixteenth);
      this.step = (this.step + 1) % (s.chords.length * 16);
      this.nextAt += sixteenth;
    }
  }

  private tick(s: Song, step: number, t: number, len: number) {
    const i = step % 16,
      bar = Math.floor(step / 16);
    const [root, tones] = s.chords[bar];
    const hit = (p: string | undefined) => (p?.[i] === "x" ? 1 : p?.[i] === "o" ? 0.5 : 0);
    let v;
    if ((v = hit(s.bombo))) this.bombo(t, v);
    if ((v = hit(s.rattle))) this.burst(this.music, t, 0.05, 6500, v * 0.07, "highpass");
    if ((v = hit(s.clap))) for (const d of [0, 0.011, 0.024]) this.burst(this.music, t + d, 0.09, 1500, 0.13 * v, "bandpass");
    if ((v = hit(s.clank))) this.clank(t, v);
    if ((v = hit(s.bass))) this.tone(this.music, "triangle", hz(root), t, len * 2.6, 0.3 * v);
    if (i % 2 === 0) this.pluck(tones[s.pluck[(i / 2) % 8]] + (bar % 4 === 3 && i > 8 ? 12 : 0), t + Math.random() * 0.006, i % 8 === 0 ? 0.34 : 0.22);
    if (i === 0) for (const m of tones) this.pad(m, t, len * 16, s.pad);
    for (const [at, midi, n] of s.lead) if (at === step) this.quena(midi, t, n * len, 0.17);
  }

  /* ---------------- instruments ---------------- */

  private env(to: AudioNode, t: number, attack: number, dur: number, vol: number) {
    const g = this.ac!.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.01, dur));
    g.connect(to);
    return g;
  }

  private tone(to: AudioNode, type: OscillatorType, f: number, t: number, dur: number, vol: number, f1 = f) {
    const o = this.ac!.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(this.env(to, t, 0.006, dur, vol));
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private burst(to: AudioNode, t: number, dur: number, f: number, vol: number, type: BiquadFilterType, f1 = f) {
    const n = this.ac!.createBufferSource();
    n.buffer = this.noise;
    const q = this.ac!.createBiquadFilter();
    q.type = type;
    q.frequency.setValueAtTime(f, t);
    if (f1 !== f) q.frequency.exponentialRampToValueAtTime(f1, t + dur);
    n.connect(q).connect(this.env(to, t, 0.004, dur, vol));
    n.start(t, Math.random() * 1.5);
    n.stop(t + dur + 0.05);
  }

  private bombo(t: number, v: number) {
    this.tone(this.music, "sine", 120, t, 0.34, 0.62 * v, 46);
    this.burst(this.music, t, 0.05, 900, 0.12 * v, "lowpass");
  }

  private clank(t: number, v: number) {
    for (const f of [523, 1187, 1873]) this.tone(this.room, "square", f, t, 0.2, 0.028 * v);
    this.burst(this.room, t, 0.08, 3200, 0.1 * v, "bandpass");
  }

  /** Karplus-Strong string, rendered once per note. */
  private pluck(midi: number, t: number, vol: number) {
    const a = this.ac!;
    let b = this.strings.get(midi);
    if (!b) {
      const n = Math.floor(a.sampleRate * 1.1),
        p = Math.round(a.sampleRate / hz(midi));
      b = a.createBuffer(1, n, a.sampleRate);
      const d = b.getChannelData(0);
      let low = 0;
      for (let i = 0; i < p; i++) d[i] = low = low * 0.45 + (Math.random() * 2 - 1) * 0.55;
      for (let i = p; i < n; i++) d[i] = (d[i - p] * 0.5 + (i > p ? d[i - p - 1] : 0) * 0.5) * 0.9965;
      for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / 2000);
      this.strings.set(midi, b);
    }
    const s = a.createBufferSource();
    s.buffer = b;
    const g = a.createGain();
    g.gain.value = vol;
    s.connect(g);
    g.connect(this.music);
    g.connect(this.room);
    s.start(t);
  }

  private quena(midi: number, t: number, dur: number, vol: number) {
    const a = this.ac!,
      f = hz(midi);
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.06);
    g.gain.setValueAtTime(vol * 0.85, t + Math.max(0.07, dur * 0.75));
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.07);
    g.connect(this.music);
    g.connect(this.room);
    const lfo = a.createOscillator(),
      depth = a.createGain();
    lfo.frequency.value = 5.3;
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(f * 0.008, t + 0.3);
    lfo.connect(depth);
    for (const [type, k, v] of [
      ["sine", 1, 0.8],
      ["triangle", 1, 0.3],
      ["sine", 2, 0.12],
    ] as const) {
      const o = a.createOscillator(),
        og = a.createGain();
      o.type = type;
      // the pitch slides up slightly into the note, like a real flute
      o.frequency.setValueAtTime(f * k * 0.975, t);
      o.frequency.exponentialRampToValueAtTime(f * k, t + 0.05);
      depth.connect(o.frequency);
      og.gain.value = v;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + dur + 0.1);
    }
    const n = a.createBufferSource(),
      q = a.createBiquadFilter(),
      ng = a.createGain();
    n.buffer = this.noise;
    n.loop = true;
    q.type = "bandpass";
    q.frequency.value = f * 2;
    q.Q.value = 3;
    ng.gain.value = 0.22;
    n.connect(q).connect(ng).connect(g);
    n.start(t);
    n.stop(t + dur + 0.1);
    lfo.start(t);
    lfo.stop(t + dur + 0.1);
  }

  private pad(midi: number, t: number, dur: number, v: number) {
    const a = this.ac!;
    const q = a.createBiquadFilter(),
      g = a.createGain();
    q.type = "lowpass";
    q.frequency.value = 760;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.042 * v, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.15);
    q.connect(g);
    g.connect(this.music);
    g.connect(this.room);
    for (const det of [-7, 6]) {
      const o = a.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = hz(midi);
      o.detune.value = det;
      o.connect(q);
      o.start(t);
      o.stop(t + dur * 1.2);
    }
  }

  private ambience(kind: Song["ambience"]) {
    const a = this.ac!,
      now = a.currentTime;
    if (this.amb) {
      this.amb.gain.gain.setTargetAtTime(0, now, 0.5);
      this.amb.src.forEach((s) => s.stop(now + 2.5));
    }
    const cfg = {
      wind: [420, 0.5, 0.16, 0.17],
      machine: [130, 0.7, 0.34, 2.1],
      crowd: [900, 0.6, 0.2, 0.23],
      steam: [2400, 0.4, 0.05, 0.31],
    }[kind];
    const n = a.createBufferSource(),
      q = a.createBiquadFilter(),
      g = a.createGain(),
      lfo = a.createOscillator(),
      dep = a.createGain();
    n.buffer = this.noise;
    n.loop = true;
    q.type = "bandpass";
    q.frequency.value = cfg[0];
    q.Q.value = cfg[1];
    g.gain.value = 0;
    g.gain.setTargetAtTime(cfg[2], now, 0.8);
    lfo.frequency.value = cfg[3];
    dep.gain.value = cfg[2] * 0.45;
    lfo.connect(dep).connect(g.gain);
    n.connect(q).connect(g).connect(this.music);
    n.start();
    lfo.start();
    this.amb = { gain: g, src: [n, lfo] };
  }

  /* ---------------- effects ---------------- */

  sfx(s: Sound, n = 1) {
    const a = this.ac;
    if (!a || this.muted) return;
    const t = a.currentTime,
      to = this.fx;
    switch (s) {
      case "jump":
        this.tone(to, "sine", 300, t, 0.17, 0.2, 640);
        this.burst(to, t, 0.16, 700, 0.12, "bandpass", 2200);
        break;
      case "double":
        this.tone(to, "sine", 480, t, 0.2, 0.2, 980);
        this.burst(to, t, 0.26, 1200, 0.16, "bandpass", 4200);
        break;
      case "duck":
        this.burst(to, t, 0.2, 1500, 0.13, "bandpass", 380);
        break;
      case "land":
        this.tone(to, "sine", 130, t, 0.1, 0.2, 60);
        this.burst(to, t, 0.08, 600, 0.1, "lowpass");
        break;
      case "coin": {
        // each nugget in a row climbs the pentatonic scale
        const m = [76, 79, 81, 84, 86, 88, 91, 93][Math.min(n - 1, 7)];
        this.tone(to, "sine", hz(m), t, 0.32, 0.17);
        this.tone(to, "sine", hz(m) * 2.76, t, 0.14, 0.05);
        break;
      }
      case "power":
        [69, 72, 76, 81].forEach((m, i) => this.tone(to, "triangle", hz(m), t + i * 0.065, 0.36, 0.17));
        break;
      case "shield":
        for (const f of [740, 1130, 1960]) this.tone(to, "triangle", f, t, 0.42, 0.12);
        this.burst(to, t, 0.18, 2600, 0.26, "bandpass", 700);
        break;
      case "hit":
        this.tone(to, "sine", 190, t, 0.5, 0.5, 38);
        this.burst(to, t, 0.34, 1300, 0.42, "lowpass", 160);
        this.tone(to, "triangle", 330, t + 0.12, 0.5, 0.14, 120);
        break;
      case "stage":
        this.burst(to, t, 1.6, 260, 0.34, "bandpass", 2600);
        [57, 64, 69, 76].forEach((m, i) => this.tone(to, "triangle", hz(m), t + 0.35 + i * 0.1, 0.9, 0.12));
        break;
    }
  }
}
