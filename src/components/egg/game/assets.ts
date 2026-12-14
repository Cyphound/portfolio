/** Sprites and parallax layers for the game. All of them are original renders stored in public/game. */

export type Spr = { w: number; h: number; ox: number; oy: number; n?: number; cols?: number };

/**
 * Sprite cells in logical units. (ox, oy) is the anchor measured from the left and
 * from the bottom: the ground contact for standing things, the center for flying ones.
 */
export const SPR = {
  fox_run: { w: 128, h: 82, ox: 68, oy: 10, n: 16, cols: 8 },
  fox_duck: { w: 128, h: 82, ox: 68, oy: 10, n: 12, cols: 6 },
  fox_idle: { w: 128, h: 82, ox: 68, oy: 10, n: 10, cols: 6 },
  fox_air: { w: 128, h: 82, ox: 68, oy: 10, n: 6, cols: 6 },
  fox_misc: { w: 128, h: 82, ox: 68, oy: 10, n: 2, cols: 2 },
  copper: { w: 30, h: 30, ox: 15, oy: 15, n: 12, cols: 6 },
  helmet: { w: 36, h: 24, ox: 16, oy: 5 },
  magnet: { w: 32, h: 34, ox: 16, oy: 17 },
  rock_a: { w: 46, h: 32, ox: 23, oy: 3 },
  rock_b: { w: 72, h: 52, ox: 36, oy: 4 },
  cactus: { w: 48, h: 76, ox: 24, oy: 4 },
  condor: { w: 76, h: 72, ox: 38, oy: 36, n: 10, cols: 5 },
  ore: { w: 66, h: 48, ox: 33, oy: 4 },
  tire: { w: 62, h: 60, ox: 31, oy: 30, n: 6, cols: 6 },
  barrier: { w: 62, h: 52, ox: 31, oy: 4, n: 2, cols: 2 },
  bucket: { w: 72, h: 66, ox: 36, oy: 4 },
  truck: { w: 150, h: 96, ox: 72, oy: 5 },
  shovel: { w: 190, h: 150, ox: 70, oy: 5 },
  smelter: { w: 250, h: 190, ox: 125, oy: 4 },
  ball: { w: 30, h: 30, ox: 15, oy: 15, n: 8, cols: 8 },
  dummy: { w: 60, h: 72, ox: 30, oy: 4 },
  cones: { w: 56, h: 36, ox: 28, oy: 4 },
  drone: { w: 72, h: 34, ox: 36, oy: 15, n: 3, cols: 1 },
  llareta: { w: 68, h: 42, ox: 34, oy: 4 },
  vent: { w: 70, h: 36, ox: 35, oy: 4 },
  sinter: { w: 64, h: 46, ox: 32, oy: 4 },
  flamingo: { w: 72, h: 58, ox: 36, oy: 29, n: 10, cols: 5 },
  vicuna: { w: 72, h: 66, ox: 32, oy: 4, n: 8, cols: 4 },
} satisfies Record<string, Spr>;

export type SprName = keyof typeof SPR;

/** Horizontally seamless layers: tile width and height in logical units. */
export const TILE = {
  desert_far: [1800, 260],
  desert_mid: [1600, 150],
  desert_near: [1500, 90],
  desert_ground: [1400, 104],
  mine_far: [2000, 260],
  mine_mid: [1700, 110],
  mine_ground: [1400, 104],
  stand_0: [1600, 250],
  stand_1: [1600, 250],
  stand_2: [1600, 250],
  stand_roof: [800, 110],
  led: [1600, 26],
  pitch: [1280, 104],
  tatio_far: [2000, 270],
  tatio_mid: [1650, 110],
  tatio_near: [1500, 96],
  tatio_ground: [1400, 104],
  clouds: [1600, 170],
  fg_desert: [1500, 84],
  fg_mine: [1500, 84],
  fg_stadium: [1500, 84],
  fg_tatio: [1500, 84],
} satisfies Record<string, [number, number]>;

export type TileName = keyof typeof TILE;
export type ImgName = SprName | TileName | "puff" | "milky";

/** What each stage needs. The first group also carries everything shared. */
const PACKS: ImgName[][] = [
  ["fox_run", "fox_duck", "fox_idle", "fox_air", "fox_misc", "copper", "helmet", "magnet", "puff", "clouds", "rock_a", "rock_b", "cactus", "condor", "desert_far", "desert_mid", "desert_near", "desert_ground", "fg_desert"],
  ["ore", "tire", "barrier", "bucket", "truck", "shovel", "smelter", "mine_far", "mine_mid", "mine_ground", "fg_mine"],
  ["ball", "dummy", "cones", "drone", "stand_0", "stand_1", "stand_2", "stand_roof", "led", "pitch", "fg_stadium", "milky"],
  ["llareta", "vent", "sinter", "flamingo", "vicuna", "tatio_far", "tatio_mid", "tatio_near", "tatio_ground", "fg_tatio"],
];

export class Assets {
  img: Partial<Record<ImgName, HTMLImageElement>> = {};
  ready = [false, false, false, false];
  private tints = new Map<string, HTMLCanvasElement>();

  /** Loads one stage. `onProgress` goes from 0 to 1. */
  async load(stage: number, onProgress?: (p: number) => void) {
    if (this.ready[stage]) return;
    const list = PACKS[stage];
    let done = 0;
    await Promise.all(
      list.map(async (name) => {
        if (!this.img[name]) {
          const im = new Image();
          im.decoding = "async";
          im.src = `/game/${name}.webp`;
          await im.decode();
          this.img[name] = im;
        }
        onProgress?.(++done / list.length);
      }),
    );
    this.ready[stage] = true;
  }

  /** One of the four soft puffs, multiplied by a color (dust, steam, smoke). */
  puff(color: string) {
    let c = this.tints.get(color);
    const src = this.img.puff;
    if (!c && src) {
      c = document.createElement("canvas");
      c.width = src.width;
      c.height = src.height;
      const x = c.getContext("2d")!;
      x.drawImage(src, 0, 0);
      x.globalCompositeOperation = "multiply";
      x.fillStyle = color;
      x.fillRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = "destination-in";
      x.drawImage(src, 0, 0);
      this.tints.set(color, c);
    }
    return c;
  }
}
