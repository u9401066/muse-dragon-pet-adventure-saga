/** 等身戰鬥演出（docs/battle.md）：左右對戰、同一條地面線、依公尺縮放。勝負由 src/engine/duel.ts 決定 */
import Phaser from 'phaser';
import type { Foe } from '../../content/schema.ts';
import { BREATH, breathOf } from '../../engine/breath.ts';
import type { Intent } from '../../engine/duel.ts';
import type { DragonStage } from '../../save/types.ts';
import { loadImage } from './figures.ts';
import { ACTOR_ART, HEIGHT, dragonActor, juvenileArt, mountOf, type Worn } from '../battle-art.ts';
import { canvas, INK, WASH } from './ink.ts';

export interface BattleInit { foe: Foe; dpr: number; still: boolean; height: number; scene: string; stage: DragonStage; look?: string; /** 龍息旺度 0–5 */ vigor: number }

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
  private layers = new Map<string, Phaser.GameObjects.Image>();
  private wearing = new Map<string, Worn>();
  private poseTimers = new Map<Actor, Phaser.Time.TimerEvent>();
  private movement = new Map<Actor, Phaser.Tweens.Tween>();
  private generation = 0;
  constructor() { super('battle'); }

  create(data: BattleInit): void {
    this.generation++;
    this.layers.clear();
    this.movement.clear();
    this.wearing.clear();
    this.poseTimers.clear();
    this.d = data; this.ward = null; this.aura = null;
    const cam = this.cameras.main, H = (this.h = data.height), W = (this.w = cam.width / data.dpr);
    cam.setOrigin(0, 0).setZoom(data.dpr).setScroll(0, 0).setBackgroundColor('#ecdcb4');
    const small = dragonActor(data.stage) === 'dragon';
    this.m = Math.min(H * (small ? .29 : .27), W * (small ? .265 : .22));
    this.backdrop(W, H);
    const floor = H * 0.93;
    this.foe = this.foeActor(W * (small ? .74 : .765), floor - data.foe.lift * this.m);
    this.sylvie = this.hero('sylvie', Math.max(W * .18, this.m * .90), floor);
    // 幼龍蹲在腳邊；少年龍以上站在希爾薇身後
    const kind = dragonActor(data.stage);
    this.dragon = small ? this.hero(kind, W * .414, H * .975) : this.hero(kind, W * .31, H * .83);
    for (const [a, r] of [[this.sylvie, HEIGHT.sylvie * .24], [this.dragon, small ? 0.3 : 0.6], [this.foe, data.foe.height * 0.42]] as const)
      this.add.ellipse(a.x, a === this.foe ? floor : a.y, r * 2 * this.m, r * 0.36 * this.m, 0x2a1a0c, 0.3).setDepth(1);
    this.foe.img.setDepth(2); this.sylvie.img.setDepth(3); this.dragon.img.setDepth(small ? 4 : 1.8);
    for (const [a, ms] of [[this.sylvie, 1500], [this.dragon, 1050], [this.foe, 1700]] as const) this.breathe(a, ms);
    if (data.foe.lift && !data.still) this.tweens.add({ targets: this.foe.img, y: this.foe.y - 9, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  /** 選到裝備才讀圖。離場時丟棄未完成的載入，跨場沿用 Phaser 的材質快取。 */
  equip(items: readonly Worn[]): void {
    const gen = this.generation;
    this.wearing = new Map(items.map((item) => [item.id, item]));
    for (const [slot, img] of this.layers) img.setVisible(this.wearing.has(slot));
    for (const item of items) {
      const slot = item.id, key = 'gear-' + item.id;
      const attach = (image?: HTMLImageElement) => {
        if (gen !== this.generation || !this.sys.isActive() || !this.wearing.has(slot) || this.layers.has(slot)) return;
        if (image && !this.textures.exists(key)) this.textures.addImage(key, image);
        if (this.textures.exists(key)) this.layers.set(slot, this.add.image(0, 0, key).setVisible(false));
      };
      if (this.layers.has(slot)) continue;
      if (this.textures.exists(key)) attach();
      else void loadImage(item.url).then(attach).catch(() => console.warn('無法載入裝備', item.id));
    }
  }

  /** 裝備和身體共用腳底原點。每次換姿勢、移動或呼吸，都從當下的角色座標換算。 */
  update(): void {
    for (const [id, layer] of this.layers) {
      const item = this.wearing.get(id);
      if (!item) continue;
      const slot = item.slot;
      const actor = slot === 'cape' || slot === 'bell' ? this.dragon : this.sylvie;
      const img = actor.img, mount = mountOf(img.texture.key, item);
      if (!mount) { layer.setVisible(false); continue; }
      const z = slot === 'bell' ? .3 : slot === 'weapon' ? .2 : .1;
      layer.setVisible(true).setDepth(img.depth + z).setOrigin(mount.originX, mount.originY);
      const dx = (mount.x - img.displayOriginX) * img.scaleX, dy = (mount.y - img.displayOriginY) * img.scaleY;
      const cos = Math.cos(img.rotation), sin = Math.sin(img.rotation);
      layer.setPosition(img.x + dx * cos - dy * sin, img.y + dx * sin + dy * cos);
      layer.setRotation(img.rotation + Math.atan2(Math.sin(mount.angle) * img.scaleY, Math.cos(mount.angle) * img.scaleX));
      layer.setScale(mount.width * img.scaleX / layer.width, mount.width * img.scaleY / layer.width);
    }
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
    const spec = ACTOR_ART[who]!;
    const art = who === 'juvenile' ? juvenileArt(this.d.stage, this.d.look, key => this.textures.exists(key)) : 'actor-' + who;
    const drawn = this.textures.exists(`${art}-idle`);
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
    this.poseTimers.get(a)?.remove();
    a.img.setTexture(key);
    this.poseTimers.set(a, this.time.delayedCall(ms, () => {
      a.img.setTexture(back);
      this.poseTimers.delete(a);
    }));
  }
  private mid(a: Actor): number { return a.y - a.tall * 0.52; }

  private dash(a: Actor, dx: number, hold = 90): void {
    if (this.d.still) return;
    this.movement.get(a)?.stop();
    this.movement.set(a, this.tweens.add({ targets: a.img, x: a.x + dx, duration: 150, hold, yoyo: true, ease: 'Cubic.out', onComplete: () => a.img.setX(a.x) }));
  }
  private hurt(a: Actor, away: number): void {
    if (this.d.still) return;
    this.tweens.add({ targets: a.img, angle: away * 6, x: a.x + away * 14, duration: 90, yoyo: true, ease: 'Quad.out', onComplete: () => a.img.setAngle(0).setX(a.x) });
    this.movement.get(a)?.stop();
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
    const t = this.add.text(x, y, text, { fontFamily: "'Kai Game', serif", fontSize: `${size}px`, fontStyle: 'bold', color, stroke: '#fbf4dc', strokeThickness: 7, resolution: this.d.dpr }).setOrigin(0.5).setDepth(9);
    if (this.d.still) { this.time.delayedCall(800, () => t.destroy()); return; }
    this.tweens.add({ targets: t, y: y - 38, duration: 950, ease: 'Quad.out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 600, duration: 350, onComplete: () => t.destroy() });
  }
  private blade(size: number): void {
    if (this.d.still) return;
    const g = this.add.graphics({ x: this.foe.x, y: this.mid(this.foe) }).setDepth(7);
    g.lineStyle(size / 6, 0x8f2d1b, 0.95).beginPath().arc(0, 0, size, -2.3, 0.5).strokePath();
    g.lineStyle(size / 18, 0xfff3d0, 1).beginPath().arc(0, 0, size, -2.1, 0.3).strokePath();
    this.tweens.add({ targets: g, alpha: 0, scale: 1.3, angle: 40, duration: 380, onComplete: () => g.destroy() });
  }

  slash(damage: number): void {
    if (!this.d.still) this.pose(this.sylvie, 'windup', 120, 'idle');
    this.time.delayedCall(this.d.still ? 0 : 110, () => {
      this.pose(this.sylvie, 'attack', 305, 'idle');
      this.dash(this.sylvie, this.w * .18, 40);
    });
    this.time.delayedCall(this.d.still ? 0 : 235, () => {
      this.blade(this.m * 0.55); this.hurt(this.foe, 1);
      this.burst(this.foe.x, this.mid(this.foe), 0xfaf3de, 14);
      this.label(this.foe.x, this.mid(this.foe) - 24, String(damage), '#8f2d1b');
    });
  }
  private flames(n: number): void {
    if (this.d.still) return;
    // 火舌沿龍口到對手的方向伸展，尖端淡出，讓角色與銘文仍看得清楚。
    const breath = breathOf(this.d.foe.kind), [core, inner, deep, edge] = BREATH[breath].glow, flame = `battle-${breath}`;
    if (!this.textures.exists(flame)) this.textures.addCanvas(flame, canvas(80, 32, 2, ({ g }) => {
      const grad = g.createLinearGradient(0, 16, 80, 16);
      grad.addColorStop(0, core); grad.addColorStop(.35, inner);
      grad.addColorStop(.74, deep); grad.addColorStop(1, `${edge}00`);
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(0, 16);
      g.bezierCurveTo(26, 13, 44, -6, 79, 6);
      g.quadraticCurveTo(62, 6, 53, 14);
      g.quadraticCurveTo(67, 11, 80, 21);
      g.bezierCurveTo(52, 18, 55, 32, 0, 16); g.fill();
    }, 1));
    const img = this.dragon.img, y1 = this.mid(this.foe);
    const [mouthX, mouthY]: [number, number] = img.texture.key.includes('juvenile') ? [974, 505] : [898, 552];
    for (let i = 0; i < n; i++) this.time.delayedCall(i * 16, () => {
      const x0 = img.x + (mouthX - img.displayOriginX) * img.scaleX;
      const y0 = img.y + (mouthY - img.displayOriginY) * img.scaleY;
      const x = this.foe.x + Phaser.Math.Between(-14, 14), y = y1 + Phaser.Math.Between(-28, 28);
      const c = this.add.image(x0, y0, flame).setOrigin(0, .5).setDepth(6).setRotation(Math.atan2(y - y0, x - x0));
      c.setScale(.18, .11).setFlipY(i % 2 === 0);
      this.tweens.add({ targets: c, x, y, scaleX: .52, scaleY: .8, alpha: 0, duration: 410, onComplete: () => c.destroy() });
    });
  }
  breath(damage: number): void {
    this.pose(this.dragon, 'breath', 760, 'idle');
    this.dash(this.dragon, 10, 420);
    this.flames(20 + this.d.vigor * 5);
    this.time.delayedCall(380, () => { this.hurt(this.foe, 1); this.label(this.foe.x, this.mid(this.foe) - 24, String(damage), BREATH[breathOf(this.d.foe.kind)].color, 38); });
  }
  /** 緋紅龍息斬：變暗、龍焰、三連斬 */
  combo(damage: number): void {
    if (this.d.still) {
      this.pose(this.dragon, 'breath', 600, 'idle');
      this.pose(this.sylvie, 'attack', 600, 'idle');
      this.label(this.w / 2, this.h * .56, '緋紅龍息斬 ' + damage, '#8f2d1b', 28);
      return;
    }
    const dim = this.add.rectangle(-20, -20, this.w + 40, this.h + 40, 0x1c0d08, 0.62).setOrigin(0).setDepth(1.5);
    this.label(this.w / 2, this.h * 0.42, '緋紅龍息斬', '#8f2d1b', 34);
    this.pose(this.dragon, 'breath', 1000, 'idle'); this.pose(this.sylvie, 'windup', 520, 'idle');
    this.flames(34 + this.d.vigor * 5);
    this.time.delayedCall(420, () => this.dash(this.sylvie, this.w * .21, 420));
    for (let i = 0; i < 3; i++) this.time.delayedCall(560 + i * 150, () => {
      this.pose(this.sylvie, i === 1 ? 'guard' : 'attack', 320, 'idle');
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
      this.dash(this.foe, -this.w * (heavy ? 0.285 : 0.21));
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
  /** 復名完成：恢復完整的樣子 */
  restore(): void {
    this.stance('attack');
    const { img, art } = this.foe, id = this.d.foe.id;
    this.tweens.killTweensOf(img);
    const key = [`${art}-restored`, `${art}-blank`, `${id}-restored`].find((k) => this.textures.exists(k))!;
    const whole = this.add.image(this.foe.x, this.d.foe.lift ? img.y : this.foe.y, key).setOrigin(0.5, 1).setAlpha(0).setDepth(2);
    whole.setScale(img.displayWidth / whole.width);
    if (this.d.still) { whole.setAlpha(1); img.setAlpha(0); return; }
    this.tweens.add({ targets: whole, alpha: 1, duration: 1100 });
    this.tweens.add({ targets: img, alpha: 0, delay: 200, duration: 900 });
    this.burst(this.foe.x, this.mid(this.foe), 0xe2a33a, 30, 140);
  }
}
