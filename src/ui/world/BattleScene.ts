/** 校銘演出：只負責畫面，勝負由 src/engine/duel.ts 決定 */
import Phaser from 'phaser';
import type { Foe } from '../../content/schema.ts';
import { canvas, INK, WASH } from './ink.ts';

export interface BattleInit { foe: Foe; dpr: number; still: boolean; height: number; scene: string }

export class BattleScene extends Phaser.Scene {
  private d!: BattleInit;
  private w = 0;
  private foe!: Phaser.GameObjects.Image;
  private sylvie!: Phaser.GameObjects.Image;
  private dragon!: Phaser.GameObjects.Image;
  constructor() { super('battle'); }

  create(data: BattleInit): void {
    this.d = data;
    const cam = this.cameras.main, H = data.height, W = (this.w = cam.width / data.dpr);
    cam.setOrigin(0, 0).setZoom(data.dpr).setScroll(0, 0).setBackgroundColor('#ecdcb4');
    const key = `battle-${Math.round(W)}x${Math.round(H)}`;
    if (!this.textures.exists(key)) this.textures.addCanvas(key, canvas(W, H, 2, (ink) => {
      ink.g.fillStyle = '#ecdcb4'; ink.g.fillRect(0, 0, W, H);
      for (let i = 0; i < 14; i++) ink.blot(ink.rnd(0, W), ink.rnd(0, H), ink.rnd(50, 150), '#b98f4e', 0.1);
      const base = H * 0.56;
      for (let i = 0; i < 7; i++) { const x = (i * W) / 6, h = ink.rnd(50, 110); ink.poly([[x - 60, base], [x - 8, base - h], [x + 14, base - h * 0.82], [x + 66, base]], '#e2cf9f', 0, 0.95, 2); ink.line([[x - 60, base], [x - 8, base - h], [x + 14, base - h * 0.82], [x + 66, base]], 1.5, INK, 0.5, 2); ink.hatch(x + 4, base - h * 0.7, 30, h * 0.5, 7, 0.3); }
      ink.g.fillStyle = '#dfc991'; ink.g.fillRect(0, base, W, H - base);
      for (let i = 0; i < 10; i++) ink.blot(ink.rnd(0, W), ink.rnd(base + 20, H), 70, WASH.grass, 0.22);
      ink.line([[0, base], [W, base]], 1.6, INK, 0.6, 2);
      for (let i = 0; i < 26; i++) { const x = ink.rnd(0, W), y = ink.rnd(base + 14, H); ink.line([[x - 5, y - 7], [x - 2, y], [x, y - 10]], 1.1, INK, 0.5); }
    }, 23));
    this.add.image(0, 0, key).setOrigin(0).setScale(0.5);
    const has = (k: string) => this.textures.exists(k);
    if (has(`scene-${data.scene}`)) {
      const bg = this.add.image(W / 2, H, `scene-${data.scene}`).setOrigin(0.5, 1);
      bg.setScale(Math.max(W / bg.width, H / bg.height));
    }
    // 有正式立繪就用立繪，否則用墨線小人
    const put = (art: string, plain: string, x: number, y: number, h: number, maxW: number) => {
      const img = this.add.image(x, y, has(art) ? art : plain).setOrigin(0.5, 1);
      return img.setScale(Math.min(h / img.height, maxW / img.width));
    };
    this.foe = put(`art-${data.foe.id}-blank`, `${data.foe.id}-blank`, W * 0.73, H - H * 0.07, H * 0.56, W * 0.5);
    this.sylvie = put('art-sylvie', 'sylvie', W * 0.2, H, H * 0.74, W * 0.6);
    this.dragon = put('art-dragon', 'dragon', W * 0.46, H - 4, H * 0.3, W * 0.3).setFlipX(true);
    if (data.still) return;
    for (const [t, ms] of [[this.sylvie, 1300], [this.dragon, 900], [this.foe, 1500]] as const)
      this.tweens.add({ targets: t, scaleY: t.scaleY * 1.025, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  private burst(x: number, y: number, color: number, n: number): void {
    if (this.d.still) return;
    for (let i = 0; i < n; i++) {
      const p = this.add.rectangle(x, y, Phaser.Math.Between(3, 8), Phaser.Math.Between(3, 8), color).setRotation(Math.random() * 3);
      const a = Math.random() * Math.PI * 2, d = Phaser.Math.Between(30, 95);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 20, alpha: 0, angle: 200, duration: Phaser.Math.Between(380, 760), ease: 'Quad.out', onComplete: () => p.destroy() });
    }
  }
  private number(x: number, y: number, n: number, color: string): void {
    const t = this.add.text(x, y, String(n), { fontFamily: 'serif', fontSize: '34px', fontStyle: 'bold', color, stroke: '#fbf4dc', strokeThickness: 6, resolution: this.d.dpr }).setOrigin(0.5);
    this.tweens.add({ targets: t, y: y - 42, alpha: { from: 1, to: 0 }, duration: 1000, ease: 'Quad.out', onComplete: () => t.destroy() });
  }
  private lunge(who: Phaser.GameObjects.Image, dx: number): void {
    if (!this.d.still) this.tweens.add({ targets: who, x: who.x + dx, duration: 130, yoyo: true, ease: 'Quad.out' });
  }
  private hurt(who: Phaser.GameObjects.Image): void {
    if (!this.d.still) this.tweens.add({ targets: who, angle: { from: -5, to: 5 }, duration: 60, yoyo: true, repeat: 3, onComplete: () => who.setAngle(0) });
  }

  slash(damage: number): void {
    this.lunge(this.sylvie, this.w * 0.3);
    const g = this.add.graphics({ x: this.foe.x, y: this.foe.y - this.foe.displayHeight * 0.5 });
    g.lineStyle(9, 0x8f2d1b, 0.95).beginPath().arc(0, 0, 62, -2.3, 0.5).strokePath();
    g.lineStyle(3, 0xfff3d0, 1).beginPath().arc(0, 0, 62, -2.1, 0.3).strokePath();
    this.tweens.add({ targets: g, alpha: 0, scale: 1.35, angle: 40, duration: 360, onComplete: () => g.destroy() });
    this.hurt(this.foe);
    this.burst(this.foe.x, g.y, 0xfaf3de, 14);
    this.number(this.foe.x, g.y - 20, damage, '#8f2d1b');
  }
  breath(damage: number, combo: boolean): void {
    if (combo) this.lunge(this.sylvie, this.w * 0.3);
    const x0 = this.dragon.x + 24, y0 = this.dragon.y - this.dragon.displayHeight * 0.6, y1 = this.foe.y - this.foe.displayHeight * 0.45;
    for (let i = 0; i < (this.d.still ? 1 : 22); i++) this.time.delayedCall(i * 18, () => {
      const c = this.add.circle(x0, y0, Phaser.Math.Between(5, 13), [0xf0b040, 0xd9622b, 0xfff0b8][i % 3]!, 0.9);
      this.tweens.add({ targets: c, x: this.foe.x + Phaser.Math.Between(-30, 30), y: y1 + Phaser.Math.Between(-34, 34), scale: 2.2, alpha: 0, duration: 460, onComplete: () => c.destroy() });
    });
    this.time.delayedCall(360, () => { this.hurt(this.foe); this.number(this.foe.x, y1 - 20, damage, '#c4561f'); });
  }
  strike(damage: number): void {
    this.lunge(this.foe, -this.w * 0.24);
    this.time.delayedCall(130, () => {
      this.hurt(this.sylvie);
      if (!this.d.still) this.cameras.main.shake(160, 0.006);
      this.number(this.sylvie.x, this.sylvie.y - this.sylvie.displayHeight * 0.8, damage, '#3a2817');
    });
  }
  /** 校正完成：墨線從腳下長回來 */
  restore(): void {
    this.tweens.killTweensOf(this.foe);
    const art = `art-${this.d.foe.id}`, key = this.textures.exists(`${art}-restored`) ? `${art}-restored` : this.textures.exists(`${art}-blank`) ? `${art}-blank` : `${this.d.foe.id}-restored`;
    const whole = this.add.image(this.foe.x, this.foe.y, key).setOrigin(0.5, 1).setAlpha(0);
    whole.setScale(this.foe.displayWidth / whole.width);
    this.tweens.add({ targets: whole, alpha: 1, duration: 1100 });
    this.tweens.add({ targets: this.foe, alpha: 0, duration: 1100 });
    this.burst(this.foe.x, this.foe.y - this.foe.displayHeight / 2, 0xe2a33a, 26);
  }
}
