/** 等身戰鬥演出（docs/battle.md）：左右對戰、同一條地面線、依公尺縮放。勝負由 src/engine/duel.ts 決定 */
import Phaser from 'phaser';
import type { Foe } from '../../content/schema.ts';
import type { Intent } from '../../engine/duel.ts';
import type { DragonStage } from '../../save/types.ts';
import { ACTOR_ART, dragonActor } from '../battle-art.ts';
import { canvas, INK, WASH } from './ink.ts';

export interface BattleInit { foe: Foe; dpr: number; still: boolean; height: number; scene: string; stage: DragonStage }

const HEIGHT = { sylvie: 1.7, dragon: 0.7, juvenile: 1.5 };
type Hero = keyof typeof HEIGHT;
interface Actor { img: Phaser.GameObjects.Image; x: number; y: number; scale: number; tall: number; art: string }

export class BattleScene extends Phaser.Scene {
  private d!: BattleInit;
  private w = 0;
  private h = 0;
  /** 1 公尺等於幾個畫面單位 */
  private m = 0;
  private sylvie!: Actor;
  private dragon!: Actor;
  private foe!: Actor;
  private ward: Phaser.GameObjects.Graphics | null = null;
  private aura: Phaser.Tweens.Tween | null = null;
  constructor() { super('battle'); }

  create(data: BattleInit): void {
    this.d = data; this.ward = null; this.aura = null;
    const cam = this.cameras.main, H = (this.h = data.height), W = (this.w = cam.width / data.dpr);
    cam.setOrigin(0, 0).setZoom(data.dpr).setScroll(0, 0).setBackgroundColor('#ecdcb4');
    this.m = Math.min(H * 0.3, W * 0.285);
    this.backdrop(W, H);
    const floor = H * 0.93;
    this.foe = this.foeActor(W * 0.72, floor - data.foe.lift * this.m);
    this.sylvie = this.hero('sylvie', W * 0.2, floor);
    // 幼龍蹲在腳邊；少年龍以上站在希爾薇身後
    const kind = dragonActor(data.stage), small = kind === 'dragon';
    this.dragon = small ? this.hero(kind, W * 0.41, H * 0.975) : this.hero(kind, W * 0.3, H * 0.865);
    for (const [a, r] of [[this.sylvie, 0.4], [this.dragon, small ? 0.3 : 0.6], [this.foe, data.foe.height * 0.42]] as const)
      this.add.ellipse(a.x, a === this.foe ? floor : a.y, r * 2 * this.m, r * 0.36 * this.m, 0x2a1a0c, 0.3).setDepth(1);
    this.foe.img.setDepth(2); this.sylvie.img.setDepth(3); this.dragon.img.setDepth(small ? 4 : 1.8);
    for (const [a, ms] of [[this.sylvie, 1500], [this.dragon, 1050], [this.foe, 1700]] as const) this.breathe(a, ms);
    if (data.foe.lift && !data.still) this.tweens.add({ targets: this.foe.img, y: this.foe.y - 9, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  private backdrop(W: number, H: number): void {
    const scene = `scene-${this.d.scene}`;
    if (this.textures.exists(scene)) {
      const bg = this.add.image(W / 2, H + 12, scene).setOrigin(0.5, 1);
      // 四周多留一點，鏡頭震動時才不會露白邊
      bg.setScale(Math.max((W + 24) / bg.width, (H + 24) / bg.height));
      return;
    }
    const key = `battle-${Math.round(W)}x${Math.round(H)}`;
    if (!this.textures.exists(key)) this.textures.addCanvas(key, canvas(W, H, 2, (ink) => {
      ink.g.fillStyle = '#ecdcb4'; ink.g.fillRect(0, 0, W, H);
      const base = H * 0.6;
      for (let i = 0; i < 7; i++) { const x = (i * W) / 6, h = ink.rnd(50, 110); ink.line([[x - 60, base], [x - 8, base - h], [x + 14, base - h * 0.82], [x + 66, base]], 1.5, INK, 0.5, 2); }
      ink.g.fillStyle = '#dfc991'; ink.g.fillRect(0, base, W, H - base);
      for (let i = 0; i < 10; i++) ink.blot(ink.rnd(0, W), ink.rnd(base + 20, H), 70, WASH.grass, 0.22);
      ink.line([[0, base], [W, base]], 1.6, INK, 0.6, 2);
    }, 23));
    this.add.image(0, 0, key).setOrigin(0).setScale(0.5);
  }

  /** 主角圖檔的畫布與腳底位置固定（docs/art-tasks.md），換動作不會跳動 */
  private hero(who: Hero, x: number, y: number): Actor {
    const spec = ACTOR_ART[who]!, art = `actor-${who}`, drawn = this.textures.exists(`${art}-idle`);
    const img = this.add.image(x, y, drawn ? `${art}-idle` : who === 'sylvie' ? who : 'dragon');
    if (drawn) img.setOrigin(spec.foot[0] / img.width, spec.foot[1] / img.height);
    else img.setOrigin(0.5, 0.94).setFlipX(who !== 'sylvie');
    const scale = drawn ? this.m / spec.perMeter : (HEIGHT[who] * this.m) / img.height;
    return { img: img.setScale(scale), x, y, scale, tall: HEIGHT[who] * this.m, art };
  }
  private foeActor(x: number, y: number): Actor {
    const { id, height } = this.d.foe, art = `art-${id}`;
    const img = this.add.image(x, y, this.textures.exists(`${art}-blank`) ? `${art}-blank` : `${id}-blank`).setOrigin(0.5, 1);
    const scale = Math.min((height * this.m) / img.height, (this.w * 0.56) / img.width);
    return { img: img.setScale(scale), x, y, scale, tall: img.height * scale, art };
  }
  private breathe(a: Actor, ms: number): void {
    if (!this.d.still) this.tweens.add({ targets: a.img, scaleY: a.scale * 1.018, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  /** 有對應動作圖就換上，時間到換回；沒有就只靠位移演出 */
  private pose(a: Actor, name: string, ms: number, rest: string): void {
    const key = `${a.art}-${name}`, back = `${a.art}-${rest}`;
    if (!this.textures.exists(key) || !this.textures.exists(back)) return;
    a.img.setTexture(key);
    this.time.delayedCall(ms, () => { if (a.img.texture.key === key) a.img.setTexture(back); });
  }
  private mid(a: Actor): number { return a.y - a.tall * 0.52; }

  private dash(a: Actor, dx: number, hold = 90): void {
    if (this.d.still) return;
    this.tweens.add({ targets: a.img, x: a.x + dx, duration: 150, hold, yoyo: true, ease: 'Cubic.out', onComplete: () => a.img.setX(a.x) });
  }
  private hurt(a: Actor, away: number): void {
    if (this.d.still) return;
    this.tweens.add({ targets: a.img, angle: away * 6, x: a.x + away * 14, duration: 90, yoyo: true, ease: 'Quad.out', onComplete: () => a.img.setAngle(0).setX(a.x) });
    a.img.setTintMode(Phaser.TintModes.FILL).setTint(0xfff6dc);
    this.time.delayedCall(80, () => a.img.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
  }
  private burst(x: number, y: number, color: number, n: number, far = 95): void {
    if (this.d.still) return;
    for (let i = 0; i < n; i++) {
      const p = this.add.rectangle(x, y, Phaser.Math.Between(3, 8), Phaser.Math.Between(3, 8), color).setRotation(Math.random() * 3).setDepth(8);
      const a = Math.random() * Math.PI * 2, d = Phaser.Math.Between(30, far);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 20, alpha: 0, angle: 200, duration: Phaser.Math.Between(380, 760), ease: 'Quad.out', onComplete: () => p.destroy() });
    }
  }
  private label(x: number, y: number, text: string, color: string, size = 32): void {
    const t = this.add.text(x, y, text, { fontFamily: "'WenKai Game', serif", fontSize: `${size}px`, fontStyle: 'bold', color, stroke: '#fbf4dc', strokeThickness: 7, resolution: this.d.dpr }).setOrigin(0.5).setDepth(9);
    this.tweens.add({ targets: t, y: y - 38, duration: 950, ease: 'Quad.out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 600, duration: 350, onComplete: () => t.destroy() });
  }
  private blade(size: number): void {
    const g = this.add.graphics({ x: this.foe.x, y: this.mid(this.foe) }).setDepth(7);
    g.lineStyle(size / 6, 0x8f2d1b, 0.95).beginPath().arc(0, 0, size, -2.3, 0.5).strokePath();
    g.lineStyle(size / 18, 0xfff3d0, 1).beginPath().arc(0, 0, size, -2.1, 0.3).strokePath();
    this.tweens.add({ targets: g, alpha: 0, scale: 1.3, angle: 40, duration: 380, onComplete: () => g.destroy() });
  }

  slash(damage: number): void {
    this.pose(this.sylvie, 'attack', 420, 'idle');
    this.dash(this.sylvie, this.w * 0.26);
    this.time.delayedCall(this.d.still ? 0 : 130, () => {
      this.blade(this.m * 0.55); this.hurt(this.foe, 1);
      this.burst(this.foe.x, this.mid(this.foe), 0xfaf3de, 14);
      this.label(this.foe.x, this.mid(this.foe) - 24, String(damage), '#8f2d1b');
    });
  }
  private flames(n: number): void {
    const x0 = this.dragon.x + this.dragon.tall * 0.35, y0 = this.dragon.y - this.dragon.tall * 0.8, y1 = this.mid(this.foe);
    for (let i = 0; i < (this.d.still ? 1 : n); i++) this.time.delayedCall(i * 16, () => {
      const c = this.add.circle(x0, y0, Phaser.Math.Between(5, 12), [0xf0b040, 0xd9622b, 0xfff0b8][i % 3]!, 0.9).setDepth(6);
      this.tweens.add({ targets: c, x: this.foe.x + Phaser.Math.Between(-34, 34), y: y1 + Phaser.Math.Between(-38, 38), scale: 2.6, alpha: 0, duration: 470, onComplete: () => c.destroy() });
    });
  }
  breath(damage: number): void {
    this.pose(this.dragon, 'breath', 760, 'idle');
    this.dash(this.dragon, 10, 420);
    this.flames(30);
    this.time.delayedCall(380, () => { this.hurt(this.foe, 1); this.label(this.foe.x, this.mid(this.foe) - 24, String(damage), '#c4561f', 38); });
  }
  /** 緋紅龍焰斬：變暗、龍焰、三連斬 */
  combo(damage: number): void {
    const dim = this.add.rectangle(-20, -20, this.w + 40, this.h + 40, 0x1c0d08, 0.62).setOrigin(0).setDepth(1.5);
    this.label(this.w / 2, this.h * 0.42, '緋紅龍焰斬', '#8f2d1b', 34);
    this.pose(this.dragon, 'breath', 1000, 'idle'); this.pose(this.sylvie, 'attack', 1200, 'idle');
    this.flames(44);
    this.time.delayedCall(420, () => this.dash(this.sylvie, this.w * 0.34, 420));
    for (let i = 0; i < 3; i++) this.time.delayedCall(560 + i * 150, () => {
      this.blade(this.m * (0.5 + i * 0.16)); this.hurt(this.foe, 1); this.burst(this.foe.x, this.mid(this.foe), i % 2 ? 0xf0b040 : 0xd9622b, 16, 130);
    });
    this.time.delayedCall(900, () => { if (!this.d.still) this.cameras.main.shake(200, 0.008); this.label(this.foe.x, this.mid(this.foe) - 30, String(damage), '#8f2d1b', 46); });
    this.tweens.add({ targets: dim, alpha: 0, delay: 1000, duration: 350, onComplete: () => dim.destroy() });
  }
  /** 護盾掛在隊伍前方，直到擋下一次行動 */
  guard(): void {
    this.pose(this.sylvie, 'guard', 700, 'idle');
    this.ward?.destroy();
    const g = this.add.graphics({ x: this.w * 0.27, y: this.sylvie.y - this.m * 0.8 }).setDepth(5);
    g.fillStyle(0xf3d98a, 0.2).fillEllipse(0, 0, this.m * 1.5, this.m * 1.95);
    g.lineStyle(3, 0xd9a83a, 0.95).strokeEllipse(0, 0, this.m * 1.5, this.m * 1.95);
    this.ward = g;
    if (!this.d.still) this.tweens.add({ targets: g, scale: { from: 0.5, to: 1 }, alpha: { from: 0, to: 1 }, duration: 260, ease: 'Back.out' });
  }
  /** 對手行動。與出劍同回合時稍後才動，讓孩子看清先後 */
  strike(damage: number, blocked: boolean, heavy: boolean, delay = 0): void {
    this.time.delayedCall(delay, () => {
      this.stance('attack');
      this.dash(this.foe, -this.w * (heavy ? 0.36 : 0.24));
      this.time.delayedCall(this.d.still ? 0 : 140, () => {
        if (!this.d.still) this.cameras.main.shake(heavy ? 240 : 130, heavy ? 0.012 : 0.005);
        if (blocked) {
          this.pose(this.sylvie, 'guard', 500, 'idle');
          this.burst(this.w * 0.42, this.mid(this.sylvie), 0xf3d98a, 22);
          this.label(this.w * 0.27, this.mid(this.sylvie) - 40, '擋下了', '#8a6310', 30);
          this.ward?.destroy(); this.ward = null;
          return;
        }
        this.pose(this.sylvie, 'hurt', 480, 'idle'); this.pose(this.dragon, 'hurt', 480, 'idle');
        this.hurt(this.sylvie, -1); this.hurt(this.dragon, -1);
        this.label(this.sylvie.x, this.mid(this.sylvie) - 30, String(damage), '#3a2817', heavy ? 42 : 32);
      });
    });
  }
  /** 依預告擺出姿勢：蓄力與大招前身體壓低、泛紅 */
  stance(intent: Intent): void {
    this.aura?.stop(); this.aura = null;
    const { img, art } = this.foe, ready = intent !== 'attack' && this.textures.exists(`${art}-charge`);
    if (this.textures.exists(`${art}-blank`)) img.setTexture(ready ? `${art}-charge` : `${art}-blank`);
    img.clearTint();
    if (intent === 'attack') return;
    if (this.d.still) { img.setTint(0xffc9b0); return; }
    const glow = { v: 0 };
    this.aura = this.tweens.add({ targets: glow, v: 1, duration: intent === 'heavy' ? 280 : 620, yoyo: true, repeat: -1, onUpdate: () => { const c = Math.round(255 - glow.v * 55); img.setTint(Phaser.Display.Color.GetColor(255, c, c - 14)); } });
  }
  /** 校正完成：恢復完整的樣子 */
  restore(): void {
    this.stance('attack');
    const { img, art } = this.foe, id = this.d.foe.id;
    this.tweens.killTweensOf(img);
    const key = [`${art}-restored`, `${art}-blank`, `${id}-restored`].find((k) => this.textures.exists(k))!;
    const whole = this.add.image(this.foe.x, this.d.foe.lift ? img.y : this.foe.y, key).setOrigin(0.5, 1).setAlpha(0).setDepth(2);
    whole.setScale(img.displayWidth / whole.width);
    this.tweens.add({ targets: whole, alpha: 1, duration: 1100 });
    this.tweens.add({ targets: img, alpha: 0, delay: 200, duration: 900 });
    this.burst(this.foe.x, this.mid(this.foe), 0xe2a33a, 30, 140);
  }
}
