/** 腳下的光環：鎮民一圈淡光，任務要找的人和東西一圈亮光，手邊能互動的再亮一點。頭上的記號照舊，光環只是讓人好找 */
import * as Phaser from 'phaser';

export type Glow = 'folk' | 'main' | 'taken' | 'open';
const COLOR: Record<Glow, number> = { folk: 0xfff6dc, main: 0xffc93c, taken: 0x8fd6ff, open: 0x8fd6ff };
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
  update(x: number, y: number, depth: number, near: boolean, shown: boolean, time: number): void {
    const wanted = this.glow !== 'folk', beat = this.still || !wanted ? 0 : (Math.sin(time / 320) + 1) / 2, w = this.width * (1 + beat * 0.12);
    this.img.setPosition(x, y).setDepth(depth).setVisible(shown).setDisplaySize(w, w * RATIO).setAlpha(near ? 1 : wanted ? 0.72 + beat * 0.28 : 0.55);
  }
  destroy(): void { this.img.destroy(); }
}
