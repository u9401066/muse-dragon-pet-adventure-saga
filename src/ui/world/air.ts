/** 光與空氣：燭光、炊煙、落葉、飛鳥、室內的塵埃。全部共用一張圖，粒子固定數量、重複使用 */
import Phaser from 'phaser';
import type { Gate } from '../../engine/map.ts';
import type { Weather } from '../../engine/weather.ts';
import { canvas, INK } from './ink.ts';
import { gustOf } from './skies.ts';

const KEY = 'air';
const FRAMES = { glow: [0, 0, 64, 64], puff: [64, 0, 48, 48], leaf: [0, 64, 14, 12], leaf2: [16, 64, 14, 12], up: [32, 64, 26, 16], flat: [60, 64, 26, 16], arrow: [88, 64, 24, 24], dust: [116, 64, 6, 6] } as const;
type Frame = keyof typeof FRAMES;

/** 所有粒子與光暈的共用圖 */
export const drawAir = () => canvas(128, 96, 2, (ink) => {
  const g = ink.g, at = (f: Frame, fn: () => void) => { g.save(); g.translate(FRAMES[f][0], FRAMES[f][1]); fn(); g.restore(); };
  at('glow', () => { const s = g.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, '#ffd98aff'); s.addColorStop(0.3, '#ffbf5f88'); s.addColorStop(1, '#ff9a3a00'); g.fillStyle = s; g.fillRect(0, 0, 64, 64); });
  at('puff', () => { for (const [x, y, r] of [[24, 24, 20], [15, 28, 13], [32, 28, 13]] as const) ink.blot(x, y, r, '#f4ecd8', 0.55); });
  for (const [f, c] of [['leaf', '#b9822f'], ['leaf2', '#8f9a45']] as const) at(f, () => { g.beginPath(); g.moveTo(1, 6); g.quadraticCurveTo(6, -1, 13, 5); g.quadraticCurveTo(7, 12, 1, 6); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 0.9; g.stroke(); g.beginPath(); g.moveTo(1, 6); g.lineTo(11, 5.5); g.stroke(); });
  g.strokeStyle = INK; g.lineWidth = 2.4;
  at('up', () => { g.beginPath(); g.moveTo(1, 3); g.quadraticCurveTo(9, 2, 13, 11); g.quadraticCurveTo(17, 2, 25, 3); g.quadraticCurveTo(18, 6, 13, 15); g.quadraticCurveTo(8, 6, 1, 3); g.fillStyle = INK; g.fill(); g.lineWidth = 1; g.stroke(); });
  at('flat', () => { g.beginPath(); g.moveTo(1, 12); g.quadraticCurveTo(7, 5, 13, 8); g.quadraticCurveTo(19, 5, 25, 12); g.quadraticCurveTo(18, 9, 13, 13); g.quadraticCurveTo(8, 9, 1, 12); g.fill(); g.stroke(); });
  at('arrow', () => { g.beginPath(); g.moveTo(12, 21); g.lineTo(3, 10); g.lineTo(9, 10); g.lineTo(9, 3); g.lineTo(15, 3); g.lineTo(15, 10); g.lineTo(21, 10); g.closePath(); g.fillStyle = '#f5ead0'; g.fill(); g.lineWidth = 1.8; g.stroke(); });
  at('dust', () => { g.fillStyle = '#ffe7b0'; g.beginPath(); g.arc(3, 3, 1.4, 0, 7); g.fill(); });
}, 3);
export function frameAir(textures: Phaser.Textures.TextureManager): void {
  const t = textures.get(KEY);
  for (const [name, [x, y, w, h]] of Object.entries(FRAMES)) if (!t.has(name)) t.add(name, 0, x * 2, y * 2, w * 2, h * 2);
}

const LEAVES = 9, PUFFS = 4, BIRDS = 3, DUST = 12, TURN = { south: 0, west: 90, north: 180, east: 270 };
interface Mote { img: Phaser.GameObjects.Image; seed: number; x: number; y: number }
/** 停住的一團煙：下面細、上面胖，歪向左邊。[左右, 往上, 大小, 濃淡] */
const PLUME = [[-1, 7, 0.17, 0.85], [-5, 19, 0.27, 0.8], [-12, 33, 0.4, 0.75], [-22, 47, 0.5, 0.6]] as const;
export interface Lights { windows: [number, number, number][]; fires: [number, number, number][]; chimneys: [number, number, number][] }

export class Air {
  private leaves: Mote[] = [];
  private puffs: Mote[] = [];
  private birds: Mote[] = [];
  private dust: Mote[] = [];
  private lights: { img: Phaser.GameObjects.Image; base: number; seed: number }[] = [];
  private arrows: { img: Phaser.GameObjects.Image; g: Gate }[] = [];
  private flock = 0;

  constructor(private scene: Phaser.Scene, private still: boolean, private warm: boolean, indoors: boolean, lights: Lights, gates: readonly Gate[], w: number, h: number, halted = false, bare = false) {
    const add = (f: Frame, x: number, y: number, scale: number, depth: number, alpha = 1) => scene.add.image(x, y, KEY, f).setScale(scale).setDepth(depth).setAlpha(alpha);
    for (const [x, y, d] of lights.windows) this.lights.push({ img: add('glow', x, y, 0.95, d, 0.6), base: 0.6, seed: x });
    for (const [x, y, r] of lights.fires) this.lights.push({ img: add('glow', x, y, r / (indoors ? 150 : 100), indoors ? 92000 : 91000, 0.62).setBlendMode(Phaser.BlendModes.ADD), base: 0.62, seed: x });
    for (const g of gates) if (g.edge) this.arrows.push({ g, img: add('arrow', g.x, g.y, 0.5, 91500, 0.9).setAngle(TURN[g.dir]) });
    const mote = (list: Mote[], n: number, make: (i: number) => Phaser.GameObjects.Image) => { for (let i = 0; i < n; i++) { const img = make(i); list.push({ img, seed: i * 1.7 + 0.3, x: img.x, y: img.y }); } };
    // 時間停住的鎮：每一支煙囪上面都有煙，可是不動
    if (halted && !indoors) for (const [x, y, d] of lights.chimneys) for (const [dx, up, size, alpha] of PLUME) add('puff', x + dx, y - up, size, d, alpha);
    if (!still && indoors) mote(this.dust, DUST, (i) => add('dust', 60 + ((i * 97) % Math.max(1, w - 120)), 100 + ((i * 61) % Math.max(1, h - 150)), 0.5, 92500, 0.5));
    if (!still && !indoors) {
      // 積了雪的鎮，樹上沒有葉子可以落
      if (!bare) mote(this.leaves, LEAVES, (i) => add(i % 2 ? 'leaf' : 'leaf2', (i * 173) % w, (i * 271) % h, 0.42, 94000, 0.9));
      if (!halted) for (const [x, y, d] of lights.chimneys.slice(0, 3)) mote(this.puffs, PUFFS, () => add('puff', x, y, 0.2, d, 0));
      mote(this.birds, BIRDS, () => add('up', -200, -200, 0.4, 94500, 0.8));
    }
    if (still) for (const a of this.arrows) this.bob(a, 0);
  }
  /** 故事解開：炊煙變濃 */
  thaw(): void { this.warm = true; }

  private bob(a: Air['arrows'][number], k: number): void {
    const d = 20 + k, { g } = a;
    a.img.setPosition(g.x + (g.dir === 'west' ? d : g.dir === 'east' ? -d : 0), g.y + (g.dir === 'north' ? d : g.dir === 'south' ? -d : 0));
  }

  /** sky：戶外現在的天氣，time 已經扣掉停住的時間（town-sky.ts） */
  update(time: number, dt: number, dusk?: number, sky?: Weather): void {
    const t = time / 1000, view = this.scene.cameras.main.worldView;
    for (const l of this.lights) {
      const shine = dusk === undefined ? 1 : (l.img.depth < 90000 ? .16 + dusk * .84 : .64 + dusk * .36);
      l.img.setAlpha(l.base * shine * (this.still ? 1 : 0.88 + 0.08 * Math.sin(t * 5.3 + l.seed) + 0.05 * Math.sin(t * 11.7 + l.seed * 2)));
    }
    if (this.still) return;
    for (const a of this.arrows) this.bob(a, Math.sin(t * 3) * 3);
    // 下雨下雪時不飄落葉，鳥也不飛（強風也是）；時間停住時葉子停在半空中
    const dry = !sky || (sky.rain <= .01 && sky.snow <= .01), calm = !sky?.still;
    if (!calm) dt = 0;
    // 強風：葉子跟著風橫著跑，煙壓得低低的
    const gust = sky ? gustOf(sky) : 0, blow = gust * (sky && sky.wind.dx < 0 ? -1 : 1);
    for (const m of this.leaves) {
      m.img.setVisible(dry);
      if (!dry) continue;
      m.x += dt * (0.2 * blow * (1 + .3 * Math.sin(m.seed)) - 0.013 * (1 - gust) * (1 + Math.sin(m.seed))); m.y += dt * 0.021;
      // 飄出畫面就從另一側進來，永遠只有這幾片
      const x = Phaser.Math.Wrap(m.x - view.x, -30, view.width + 30), y = Phaser.Math.Wrap(m.y - view.y, -30, view.height + 30);
      m.img.setPosition(view.x + x + Math.sin(t * 1.4 + m.seed) * 16, view.y + y).setRotation(Math.sin(t * 1.9 + m.seed) * 1.3);
    }
    this.puffs.forEach((m, i) => {
      const k = (t * 0.16 + (i % PUFFS) / PUFFS) % 1;
      m.img.setPosition(m.x + k * (26 * (1 - gust) + 78 * blow) + Math.sin(t + m.seed) * 3, m.y - k * 74 * (1 - .5 * gust)).setScale(0.2 + k * 0.55).setAlpha(Math.min(1, k * 6) * (1 - k) * (this.warm ? 0.95 : 0.4));
    });
    // 每隔一陣子有一小群鳥橫過天空
    this.flock += dt;
    if (this.flock > 17000) this.flock = 0;
    const k = this.flock / 8000;
    this.birds.forEach((m, i) => {
      if (k > 1 || !dry || !calm || gust > 0) { m.img.setVisible(false); return; }
      m.img.setVisible(true).setFrame(Math.sin(t * 9 + i) > 0 ? 'up' : 'flat').setPosition(view.x - 60 + k * (view.width + 160) - i * 24, view.y + view.height * (0.42 - k * 0.2) + (i % 2) * 18 + Math.sin(t * 2 + i) * 4);
    });
    for (const m of this.dust) m.img.setPosition(m.x + Math.sin(t * 0.3 + m.seed) * 22, m.y + Math.cos(t * 0.23 + m.seed * 2) * 16).setAlpha(0.3 + 0.3 * Math.sin(t * 0.8 + m.seed));
  }
}
