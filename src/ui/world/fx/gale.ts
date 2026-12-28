/** 強風：雨絲斜著打，葉子和塵土橫著飛，偶爾一道看得見的風。減少動態時只留斜的雨絲 */
import type Phaser from 'phaser';
import { sample } from '../../../engine/realm.ts';
import { loop, Pan, type Box } from './pan.ts';

/** 強風裡的雨：斜得多、密一點。沒有風時用 rain.ts 的 shower */
export class Squall {
  /** 到現在落了多遠、橫著走了多遠。逐格累加：風向慢慢變時，拿總距離去乘現在的斜率，雨絲會整片亂跑 */
  private fall = 0; private run = 0;
  /** lean 往右是正的，1 是最強。停住時 ms 給 0 */
  draw(g: Phaser.GameObjects.Graphics, view: Box, ms: number, rain: number, lean: number): void {
    const w = view.width + 60, h = view.height + 32, side = .24 * (1 - Math.abs(lean)) + .8 * lean, step = Math.min(ms, 60) * .56;
    this.fall += step; this.run += step * side;
    g.fillStyle(0x12283c, .19 * rain).fillRect(view.x, view.y, view.width, view.height);
    for (const [wide, tone, alpha, from, to] of [[1, 0xcfeaf4, .4, 0, 44], [1.6, 0xeefcff, .58, 44, 84]] as const) {
      g.lineStyle(wide, tone, alpha * rain).beginPath();
      for (let i = from; i < to; i++) {
        const deep = (from ? .86 : .56) + .4 * sample(i, 9, 43), long = 17 * deep;
        const x = view.x - 30 + loop(sample(i, 9, 44) + this.run * deep / w) * w, y = view.y - 16 + loop(sample(i, 9, 45) + this.fall * deep / h) * h;
        g.moveTo(x, y).lineTo(x + side * long, y + long);
      }
      g.strokePath();
    }
  }
}

const KEY = 'fx-gale', LEAVES = 24, DUST = 14, LINES = 6;
function sheet(scene: Phaser.Scene): string {
  if (scene.textures.exists(KEY)) return KEY;
  const tex = scene.textures.createCanvas(KEY, 384, 112)!, g = tex.context;
  // 三片葉子：褐、橄欖、暗紅，帶葉脈和一點暗邊
  [['#b57f33', '#6d4517'], ['#8d9a4b', '#4d5a25'], ['#a5543a', '#5e2718']].forEach(([fill, vein], i) => {
    g.save(); g.translate(20 + i * 40, 18); g.beginPath(); g.moveTo(-15, 1); g.quadraticCurveTo(-4, -13, 15, -2); g.quadraticCurveTo(3, 12, -15, 1); g.closePath();
    const s = g.createLinearGradient(-8, -9, 8, 9); s.addColorStop(0, fill!); s.addColorStop(1, vein!); g.fillStyle = s; g.fill();
    g.strokeStyle = vein!; g.lineWidth = 1.4; g.stroke(); g.lineWidth = 1; g.beginPath(); g.moveTo(-19, 3); g.quadraticCurveTo(0, -2, 13, -2); g.stroke(); g.restore();
    tex.add(`leaf${i}`, 0, i * 40, 0, 40, 36);
  });
  // 貼著地面跑的塵土
  for (let j = 0; j < 14; j++) {
    const x = 160 + sample(j, 2, 5) * 96, y = 20 + (sample(j, 2, 7) - .5) * 14, r = 9 + sample(j, 2, 9) * 11, s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, 'rgba(222,196,150,.4)'); s.addColorStop(1, 'rgba(214,188,146,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  tex.add('dust', 0, 136, 0, 144, 40);
  // 一道風：起頭細，中間粗，尾巴捲一個圈再收掉。上面跟著一道短的
  const line = (n: number, at: (u: number) => readonly [number, number], thick: number) => {
    for (let j = 0; j < n; j++) {
      const u = j / (n - 1), k = Math.min(1, u * 2.2) * Math.min(1, (1 - u) * 3.4), [px, py] = at(u), r = (.6 + 1.7 * k) * thick, s = g.createRadialGradient(px, py, 0, px, py, r * 1.7);
      s.addColorStop(0, `rgba(253,255,252,${.5 * k})`); s.addColorStop(.5, `rgba(248,253,252,${.3 * k})`); s.addColorStop(1, 'rgba(236,246,248,0)'); g.fillStyle = s; g.fillRect(px - 6, py - 6, 12, 12);
    }
  };
  line(360, (u) => { if (u < .74) { const v = u / .74; return [14 + 276 * v, 88 - Math.sin(v * Math.PI) * 9]; } const a = Math.PI / 2 - (u - .74) / .26 * 5.1, q = 14 - (u - .74) / .26 * 8; return [290 + Math.cos(a) * q, 74 + Math.sin(a) * q]; }, 1);
  line(170, (u) => [90 + 150 * u, 64 - Math.sin(u * Math.PI) * 6], .8);
  tex.add('line', 0, 0, 46, 344, 56);
  tex.refresh();
  return KEY;
}

/** x、y 是在畫面上的位置，占幾成 */
interface Mote { img: Phaser.GameObjects.Image; x: number; y: number; speed: number; seed: number }
export class Gale {
  private leaves: Mote[] = []; private dust: Mote[] = []; private lines: Mote[] = [];
  private k = 0; private clock = 0; private pan = new Pan();
  constructor(private scene: Phaser.Scene, depth: number) {
    const key = sheet(scene);
    const make = (n: number, from: number, frame: (i: number) => string, speed: readonly [number, number]): Mote[] => Array.from({ length: n }, (_, i) => ({ img: scene.add.image(0, 0, key, frame(i)).setDepth(depth).setVisible(false), x: sample(i, from, 3), y: sample(i, from, 5), speed: speed[0] + (speed[1] - speed[0]) * sample(i, from, 7), seed: sample(i, from, 11) * 6.3 }));
    this.leaves = make(LEAVES, 21, (i) => `leaf${i % 3}`, [210, 390]);
    this.dust = make(DUST, 31, () => 'dust', [170, 290]);
    this.lines = make(LINES, 41, () => 'line', [430, 560]);
    for (const m of this.leaves) m.img.setScale(.32 + .3 * sample(m.speed, 1, 13));
  }
  /** way：往哪邊吹，-1 到 1。bare：下雨、下雪或在海上，沒有乾葉子和塵土可以吹 */
  update(ms: number, held: boolean, gust: number, way: number, bare: boolean): void {
    this.k += (gust - this.k) * Math.min(1, ms / 700);
    const { k } = this, on = k > .02, s = held ? 0 : Math.min(ms, 60) / 1000, dir = way < 0 ? -1 : 1, v = this.scene.cameras.main.worldView, [px, py] = this.pan.move(v);
    this.clock += s;
    const t = this.clock, W = v.width + 260, H = v.height + 80;
    // 一陣一陣的：強的時候快，弱的時候慢
    const puff = .78 + .22 * Math.sin(t * 1.1) + .12 * Math.sin(t * 2.7);
    const run = (list: Mote[], shown: boolean, draw: (m: Mote, x: number, y: number, edge: number) => void) => {
      for (const m of list) {
        if (m.img.visible !== (on && shown)) m.img.setVisible(on && shown);
        if (!on || !shown) continue;
        m.x = loop(m.x + (s * m.speed * puff * way - px) / W); m.y = loop(m.y - py / H);
        const x = m.x * W, y = m.y * H;
        // 從畫面外進來、出去才換邊，中間最清楚
        draw(m, v.x - 130 + x, v.y - 40 + y, Math.min(1, Math.min(x, W - x) / 120));
      }
    };
    run(this.leaves, !bare, (m, x, y) => {
      m.y += s * 26 * Math.sin(t * 2.1 + m.seed) / H;
      m.img.setPosition(x, y + Math.sin(t * 3.4 + m.seed) * 13).setRotation(t * 4.2 * dir * (m.seed > 3 ? 1 : .55) + m.seed).setAlpha(k * .95);
      m.img.scaleY = m.img.scaleX * (.45 + .55 * Math.abs(Math.sin(t * 5 + m.seed)));
    });
    run(this.dust, !bare, (m, x, y, edge) => { m.img.setPosition(x, y).setFlipX(dir < 0).setScale(1.5, .8).setAlpha(k * edge * (.55 + .25 * Math.sin(t * 1.9 + m.seed))); });
    run(this.lines, true, (m, x, y, edge) => { m.img.setPosition(x, y + Math.sin(t * .9 + m.seed) * 9).setFlipX(dir < 0).setScale(.62, .7).setAlpha(k * edge * Math.min(1, .35 + Math.max(0, Math.sin(t * .8 + m.seed * 2))) * .85); });
  }
}
