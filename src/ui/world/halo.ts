/** 腳下的光環：能互動的人和東西一圈淡光，能走進去的門口一圈橘光，失名者一圈紅光，任務要找的最亮，自己這一隊是綠光。走到手邊會再亮一點 */
import * as Phaser from 'phaser';

export type Glow = 'folk' | 'door' | 'foe' | 'team' | 'main' | 'taken' | 'open';
const WANTED: ReadonlySet<Glow> = new Set(['main', 'taken', 'open']);
const COLOR: Record<Glow, number> = { folk: 0xfff6dc, door: 0xffb45e, foe: 0xff9484, team: 0x9ff2b4, main: 0xffc93c, taken: 0x8fd6ff, open: 0x8fd6ff };
const KEY = 'halo-ring', RATIO = 0.42;

export class Halo {
  private img: Phaser.GameObjects.Image;
  constructor(scene: Phaser.Scene, readonly glow: Glow, private width: number, private still: boolean) {
    if (!scene.textures.exists(KEY)) {
      const el = document.createElement('canvas'); el.width = 128; el.height = 56;
      const g = el.getContext('2d')!; g.scale(1, 56 / 128); g.translate(64, 64);
      const fill = g.createRadialGradient(0, 0, 10, 0, 0, 60);
      fill.addColorStop(0, 'rgba(255,255,255,.12)'); fill.addColorStop(0.7, 'rgba(255,255,255,.3)'); fill.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = fill; g.beginPath(); g.arc(0, 0, 60, 0, Math.PI * 2); g.fill();
      // 外圈先墊一道深色，站在白石板或雪地上也看得見
      for (const [w, c] of [[11, 'rgba(52,34,14,.42)'], [6, '#fff']] as const) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(0, 0, 48, 0, Math.PI * 2); g.stroke(); }
      scene.textures.addCanvas(KEY, el);
    }
    this.img = scene.add.image(0, 0, KEY).setTint(COLOR[glow]);
  }
  update(x: number, y: number, depth: number, near: boolean, shown: boolean, time: number, strength = 1): void {
    const wanted = WANTED.has(this.glow), beat = this.still || !wanted ? 0 : (Math.sin(time / 320) + 1) / 2, w = this.width * (1 + beat * 0.12);
    this.img.setPosition(x, y).setDepth(depth).setVisible(shown).setDisplaySize(w, w * RATIO).setAlpha(strength * (near ? 1 : wanted ? 0.72 + beat * 0.28 : this.glow === 'team' ? 0.8 : this.glow === 'folk' ? .32 : .6));
  }
  destroy(): void { this.img.destroy(); }
}
