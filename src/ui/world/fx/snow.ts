/** 下雪：小片在遠處慢慢落，大片在眼前轉。跟著地面走，側風一吹就斜飄。颳大風就是暴風雪：多一批橫著掃過去的雪，遠處白茫茫 */
import type Phaser from 'phaser';
import type { Light } from '../../../../assets/map/daylight/sun.ts';
import { sample } from '../../../engine/realm.ts';
import { loop, Pan } from './pan.ts';

/** [幾片, 每秒落幾點, 風吹得多快, 左右擺多寬, 跟鏡頭的遠近] */
const FAR = [64, 27, .62, 5, .94] as const, MID = [42, 43, .85, 9, 1] as const, NEAR = [20, 66, 1.15, 17, 1.07] as const;
/** 暴風雪才有的：[幾片, 每秒橫著掃幾點, 落幾點]。畫成一小條，方向和掃的方向一樣 */
const SWEEP = [150, 430, 128] as const;
const KEY = 'fx-snow', FAR_KEY = 'fx-snow-far', CELL = 72;

/** 三種小點、兩片大雪花畫在同一張圖上。邊上帶一點藍灰，落在雪地上才看得見 */
function sheet(scene: Phaser.Scene): string {
  if (scene.textures.exists(KEY)) return KEY;
  const tex = scene.textures.createCanvas(KEY, 256, 96)!, g = tex.context;
  const dot = (x: number, y: number, r: number, solid: number) => {
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, '#fff'); s.addColorStop(solid, 'rgba(250,253,255,.96)'); s.addColorStop(solid + (1 - solid) * .45, 'rgba(116,146,178,.42)'); s.addColorStop(1, 'rgba(96,128,164,0)');
    g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  };
  [[4, 2.6, .4], [14, 3.4, .45], [28, 4.6, .5], [46, 6, .52]].forEach(([x, r, solid], i) => { dot(x!, 84, r!, solid!); tex.add(`s${i}`, 0, x! - r! - 1, 84 - r! - 1, r! * 2 + 2, r! * 2 + 2); });
  // 大雪花：六枝，枝上兩對小杈，中間厚、尖端薄
  [0, 1].forEach((kind) => {
    const c = CELL * kind + 38, arm = 26;
    for (const [color, wide, blur] of [['rgba(86,118,156,.55)', 6.4, 3], ['#fbfdff', 3.4, 0]] as const) {
      g.save(); g.translate(c, 38); g.strokeStyle = color; g.lineCap = 'round'; g.shadowColor = color; g.shadowBlur = blur;
      for (let i = 0; i < 6; i++) {
        g.rotate(Math.PI / 3); g.beginPath(); g.lineWidth = wide; g.moveTo(0, 0); g.lineTo(0, -arm); g.stroke();
        g.beginPath(); g.lineWidth = wide * .72;
        for (const [at, len] of kind ? [[.42, 8], [.72, 5]] : [[.56, 10], [.82, 4.6]]) for (const s of [-1, 1]) { g.moveTo(0, -arm * at!); g.lineTo(s * len! * .87, -arm * at! - len! * .55); }
        g.stroke();
      }
      g.fillStyle = color; g.beginPath(); g.arc(0, 0, wide * 1.15, 0, 7); g.fill(); g.restore();
    }
    tex.add(`f${kind}`, 0, CELL * kind + 2, 2, CELL, CELL);
  });
  // 被風掃過去的雪，左上到右下；往左吹時翻面
  [[150, 13, 2.1], [190, 21, 2.9]].forEach(([x, long, wide], i) => {
    g.save(); g.translate(x!, 78); g.rotate(Math.atan2(SWEEP[2], SWEEP[1])); g.lineCap = 'round';
    for (const [color, more] of [['rgba(96,128,164,.34)', 1.7], ['rgba(250,253,255,.95)', 0]] as const) { g.strokeStyle = color; g.lineWidth = wide! + more; g.beginPath(); g.moveTo(0, 0); g.lineTo(long!, 0); g.stroke(); }
    g.restore(); tex.add(`w${i}`, 0, x! - 4, 72, long! + 8, 20);
  });
  tex.refresh();
  return KEY;
}
/** 遠處的一片白：上面濃，到孩子頭上就沒有了，最底下再帶一點 */
function far(scene: Phaser.Scene): string {
  if (scene.textures.exists(FAR_KEY)) return FAR_KEY;
  const tex = scene.textures.createCanvas(FAR_KEY, 4, 128)!, g = tex.context, s = g.createLinearGradient(0, 0, 0, 128);
  for (const [at, a] of [[0, .86], [.16, .62], [.42, 0], [.78, 0], [1, .34]] as const) s.addColorStop(at, `rgba(222,232,241,${a})`);
  g.fillStyle = s; g.fillRect(0, 0, 4, 128); tex.refresh();
  return FAR_KEY;
}
/** 一片雪。x、y 是在畫面上的位置，占幾成；own 是自己的快慢，rank 決定雪多大才輪到它 */
interface Flake { x: number; y: number; own: number; phase: number; rank: number }
const flake = (i: number, salt: number): Flake => ({ x: sample(i, salt, 41), y: sample(i, salt, 47), own: .78 + .44 * sample(i, salt, 59), phase: sample(i, salt, 53) * 6.3, rank: sample(i, salt, 67) });

export class Snow {
  private specks: Phaser.GameObjects.Blitter;
  private bobs: Phaser.GameObjects.Bob[] = [];
  private flakes: Phaser.GameObjects.Image[] = [];
  /** 天色暗一點，白的雪才看得出來 */
  private shade: Phaser.GameObjects.Image;
  private white: Phaser.GameObjects.Image;
  private sweep: Phaser.GameObjects.Bob[] = [];
  private small = Array.from({ length: FAR[0] + MID[0] }, (_, i) => flake(i, 3));
  private large = Array.from({ length: NEAR[0] }, (_, i) => flake(i, 5));
  private swept: Flake[] = [];
  private clock = 0;
  private pan = new Pan();
  private was = '';

  /** k：從多大開始。-1 是一來就下到現在這麼大 */
  constructor(private scene: Phaser.Scene, private still: boolean, depth: number, private k: number) {
    const key = sheet(scene);
    this.shade = scene.add.image(0, 0, '__WHITE').setTint(0x2b415c).setScrollFactor(0).setDepth(depth);
    this.white = scene.add.image(0, 0, far(scene)).setScrollFactor(0).setDepth(depth);
    this.specks = scene.add.blitter(0, 0, key).setDepth(depth);
    for (let i = 0; i < FAR[0] + MID[0]; i++) this.bobs.push(this.specks.create(0, 0, i < FAR[0] ? `s${i % 2}` : `s${2 + i % 2}`)!);
    for (let i = 0; i < NEAR[0]; i++) this.flakes.push(scene.add.image(0, 0, key, `f${i % 2}`).setScale(.15 + .13 * sample(i, 5, 71)).setDepth(depth));
  }

  /** gust：大風，0 到 1。way：大風往哪邊吹，-1 到 1 */
  update(ms: number, held: boolean, snow: number, wind: { dx: number; dy: number; force: number }, light: Light, gust: number, way: number): void {
    this.k = this.k < 0 || this.still ? snow : this.k + (snow - this.k) * Math.min(1, ms / 900);
    if (Math.abs(snow - this.k) < .004) this.k = snow;
    const { k, bobs, flakes, scene } = this, on = k > .01, cam = scene.cameras.main, v = cam.worldView, moving = !held && !this.still;
    for (const o of [this.shade, this.specks, ...flakes]) if (o.visible !== on) o.setVisible(on);
    this.white.setVisible(on && gust > 0);
    if (!on) { this.was = ''; return; }
    const now = `${v.x | 0},${v.y | 0},${v.width | 0},${v.height | 0},${k.toFixed(2)},${gust.toFixed(2)}`;
    if (!moving && now === this.was) return;
    this.was = now;
    // 雪小就少幾片，不是變透明
    const shown = Math.min(1, k / .7), day = 1 - light.night, s = moving ? Math.min(ms, 60) / 1000 : 0, blow = wind.force * wind.force;
    this.shade.setPosition(cam.width / 2, cam.height / 2).setDisplaySize(v.width + 4, v.height + 4).setAlpha((.15 * k + .24 * gust * shown) * day);
    this.white.setPosition(cam.width / 2, cam.height / 2).setDisplaySize(v.width + 4, v.height + 4).setAlpha(gust * shown * (.55 + .45 * day));
    this.clock += s;
    const W = v.width + 70, H = v.height + 50, { clock } = this, [px, py] = this.pan.move(v), across = wind.dx * (1 - gust) + way * gust;
    /** 走一步，放到畫面上。dx、dy 是這一格飄了幾點，near 是跟鏡頭的遠近 */
    const put = (f: Flake, dx: number, dy: number, sway: number, near: number, to: { setPosition(x: number, y: number): unknown }) => {
      f.x = loop(f.x + (dx * f.own - px * near) / W); f.y = loop(f.y + (dy * f.own - py * near) / H);
      to.setPosition(v.x - 35 + f.x * W + Math.sin(clock * (.5 + f.own * .5) + f.phase) * sway, v.y - 30 + f.y * H);
    };
    const drop = (f: Flake, [, down, side, sway, near]: readonly [number, number, number, number, number], to: { setPosition(x: number, y: number): unknown }) => put(f, s * 250 * blow * across * side, s * (1 + .7 * blow) * down, sway, near, to);
    bobs.forEach((b, i) => {
      const f = this.small[i]!, back = i < FAR[0], seen = f.rank < shown;
      b.setAlpha(seen ? (back ? .72 : .92) : 0);
      if (seen) drop(f, back ? FAR : MID, b);
    });
    flakes.forEach((b, i) => {
      const f = this.large[i]!, seen = f.rank < shown;
      b.setAlpha(seen ? .95 : 0);
      if (seen) { drop(f, NEAR, b); b.setRotation(f.phase + clock * (i % 2 ? .5 : -.38)); }
    });
    if (gust > 0 && !this.sweep.length) for (let i = 0; i < SWEEP[0]; i++) { this.sweep.push(this.specks.create(0, 0, `w${i % 3 ? 0 : 1}`)!); this.swept.push(flake(i, 13)); }
    this.sweep.forEach((b, i) => {
      const f = this.swept[i]!, seen = f.rank < shown * gust;
      b.setAlpha(seen ? (i % 3 ? .74 : .9) : 0);
      if (seen) { put(f, s * SWEEP[1] * way, s * SWEEP[2], 0, i % 3 ? .97 : 1.04, b); b.setFlipX(way < 0); }
    });
  }
}
