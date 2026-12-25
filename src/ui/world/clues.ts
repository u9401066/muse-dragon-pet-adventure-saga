/** 地上的腳印與遠處的鐘聲：走近才看得清楚，走錯方向就變淡（規則在 src/engine/trail.ts） */
import type Phaser from 'phaser';
import type { Trail } from '../../content/schema.ts';
import { TILE } from '../../engine/map.ts';
import { atEnd, clarity, loudness, printsAlong } from '../../engine/trail.ts';
import { INK } from './ink.ts';
import { boots, emit } from './link.ts';
import type { Props } from './props.ts';

type Mark = Exclude<Trail['mark'], 'bell'>;
/** 一枚朝右的腳印 */
function stamp(mark: Mark): HTMLCanvasElement {
  const el = document.createElement('canvas'); el.width = el.height = 48;
  const g = el.getContext('2d')!; g.fillStyle = INK;
  // 淡色的邊，草地和泥路上都看得清楚
  g.shadowColor = '#fdf3d0'; g.shadowBlur = 7;
  const dot = (x: number, y: number, a: number, b = a, turn = 0) => { g.beginPath(); g.ellipse(x, y, a, b, turn, 0, Math.PI * 2); g.fill(); };
  if (mark === 'boot') { dot(29, 24, 12, 7); dot(10, 24, 6, 5.5); }
  if (mark === 'hoof') { g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.arc(25, 24, 12, Math.PI + 0.75, Math.PI * 3 - 0.75); g.stroke(); }
  if (mark === 'pad' || mark === 'paw') {
    dot(17, 24, 8, 9);
    const toes = mark === 'pad' ? [[24, 11], [32, 18], [32, 30], [24, 37]] : [[27, 12], [35, 19], [35, 29], [27, 36]];
    for (const [x, y] of toes) dot(x!, y!, 5, 4);
    // 爪痕：圓腳印沒有，這是分辨的線索
    if (mark === 'paw') for (const [x, y] of toes) { g.beginPath(); g.moveTo(x! + 6, y! - 2); g.lineTo(x! + 13, y! + (y! < 24 ? -1 : 1)); g.lineTo(x! + 6, y! + 2); g.fill(); }
  }
  const out = document.createElement('canvas'); out.width = out.height = 48;
  const o = out.getContext('2d')!; for (let i = 0; i < 3; i++) o.drawImage(el, 0, 0);
  return out;
}

export class Clues {
  private prints: { img: Phaser.GameObjects.Image; x: number; y: number }[] = [];
  private trail: Trail | null = null;
  private told = new Set<number>();
  private ring: Phaser.GameObjects.Graphics | null = null;
  private since = 9999;

  constructor(private scene: Phaser.Scene, private props: Props, private still: boolean) {}

  follow(trail: Trail | null): void {
    for (const p of this.prints) p.img.destroy();
    this.ring?.destroy(); this.ring = null; this.prints = []; this.told.clear(); this.trail = trail; this.since = 9999;
    if (!trail) return;
    for (const { mark, way } of [trail, ...(trail.others ?? [])]) {
      if (mark === 'bell') { this.ring = this.scene.add.graphics().setDepth(94000); continue; }
      const key = this.props.make(`print-${mark}`, () => stamp(mark));
      for (const p of printsAlong(way)) this.prints.push({ x: p.x, y: p.y, img: this.scene.add.image(p.x, p.y, key).setScale(mark === 'boot' ? 0.46 : 0.44).setRotation(p.turn).setDepth(-5).setAlpha(0) });
    }
  }

  /** 每 0.1 秒算一次就夠 */
  look(x: number, y: number): void {
    for (const p of this.prints) { const a = clarity(Math.hypot(p.x - x, p.y - y), boots.sight) * 0.95; if (Math.abs(a - p.img.alpha) > 0.01) p.img.setAlpha(a).setVisible(a > 0); }
    this.trail?.others?.forEach((o, i) => { if (!this.told.has(i) && atEnd(o, x, y)) { this.told.add(i); emit('hint', o.note); } });
  }

  /** 鐘聲：每兩秒多響一次，人的身邊朝鐘的方向畫出幾道弧，聽不見的人也看得到 */
  hear(x: number, y: number, dt: number, quiet: boolean): void {
    if (!this.ring || !this.trail) return;
    this.since += dt;
    const [c, r] = this.trail.way.at(-1)!, tx = (c + 0.5) * TILE, ty = (r + 0.5) * TILE, loud = loudness(Math.hypot(tx - x, ty - y));
    if (this.since > 2400 && !quiet) { this.since = 0; emit('toll', loud); }
    const k = this.still ? 0.4 : Math.min(1, this.since / 1100), turn = Math.atan2(ty - (y - 24), tx - x);
    this.ring.clear();
    if (k >= 1 || quiet) return;
    for (const i of [0, 1, 2]) {
      this.ring.lineStyle(3, 0x8f2d1b, (1 - k) * (0.25 + loud * 0.75) * (1 - i * 0.22));
      this.ring.beginPath(); this.ring.arc(x, y - 24, 44 + i * 11 + k * 16, turn - 0.42, turn + 0.42); this.ring.strokePath();
    }
  }
}
