/** 玩家與幼龍：走路彈跳、翻面、跟隨。大地圖與小鎮共用 */
import type Phaser from 'phaser';
import { SHEETS } from './props.ts';

const VIEWS: Record<string, readonly [string, string, string]> = {};
/** 依方向換成正面、側面或背面；沒有側面與背面圖的人只左右翻面 */
export function face(img: Phaser.GameObjects.Image, who: string, dx: number, dy: number): void {
  const [side, back, front] = (VIEWS[who] ??= [`${who}-side`, `${who}-back`, who]), level = Math.abs(dx) > Math.abs(dy) * 0.9, want = level ? side : dy < 0 ? back : front;
  const key = img.scene.textures.exists(want) ? want : front;
  if (img.texture.key !== key) img.setTexture(key);
  if (level) img.setFlipX(dx < 0); else if (key !== front) img.setFlipX(false);
}

/** 人物比房屋略大一點，手機上才看得清表情與動作；幼龍再大一些 */
const PERSON = 0.32, DRAGON = 0.42, JUVENILE = 0.36;
/** 正式立牌保留彼此的身高差；墨線小人一律同高 */
export const stature = (img: Phaser.GameObjects.Image, who: string, size: number): number => (SHEETS[who] ? PERSON * (size / 64) : size / img.height);

export class Party {
  /** 幼龍，或長大後的少年龍 */
  private readonly pet: string;
  private readonly petSize: number;
  readonly hero: Phaser.GameObjects.Image;
  readonly dragon: Phaser.GameObjects.Image;
  private trail: { x: number; y: number }[] = [];
  private t = 0;
  /** 幼龍聞到東西的地方；有值時牠先跑去那裡 */
  lure: { x: number; y: number } | null = null;
  x: number;
  y: number;

  constructor(private scene: Phaser.Scene, x: number, y: number, private size: number, private still: boolean, big = 1) {
    this.x = x; this.y = y;
    this.hero = scene.add.image(x, y, 'player').setOrigin(0.5, 0.94);
    this.hero.setScale(stature(this.hero, 'player', size));
    this.pet = big > 1 && scene.textures.exists('juvenile') ? 'juvenile' : 'dragon';
    this.petSize = SHEETS[this.pet] ? (this.pet === 'juvenile' ? JUVENILE : DRAGON) * (size / 64) : (size / 400) * big;
    this.dragon = scene.add.image(x - 26, y + 6, SHEETS[this.pet] ? `${this.pet}-side` : 'dragon').setOrigin(0.5, 0.94).setScale(this.petSize);
  }
  /** 站著時看向上（-1）或下（1） */
  look(dy: number): void { face(this.hero, 'player', 0, dy); }
  moveTo(x: number, y: number, dt: number): void {
    const dx = x - this.x, dy = y - this.y, moved = Math.hypot(dx, dy);
    this.x = x; this.y = y;
    if (moved > 0.05) {
      this.t += dt * 0.012;
      face(this.hero, 'player', dx, dy);
      const last = this.trail.at(-1);
      if (!last || Math.hypot(last.x - x, last.y - y) > 4) this.trail.push({ x, y });
      if (this.trail.length > 9) this.trail.shift();
    }
    const walk = moved > 0.05 && !this.still;
    const hop = walk ? Math.abs(Math.sin(this.t)) * this.size * 0.05 : 0;
    this.hero.setPosition(x, y - hop).setDepth(y).setRotation(walk ? Math.sin(this.t) * 0.045 : 0);
    const goal = this.lure ?? this.trail[0] ?? { x: x - 26, y: y + 6 };
    const far = Math.hypot(goal.x - this.dragon.x, goal.y - this.dragon.y);
    if (far > 3 && (this.lure || Math.hypot(x - this.dragon.x, y - this.dragon.y) > this.size * 0.42)) {
      const k = Math.min(1, dt * (this.lure ? 0.004 : 0.007));
      if (SHEETS[this.pet]) face(this.dragon, this.pet, goal.x - this.dragon.x, goal.y - this.dragon.y);
      else if (Math.abs(goal.x - this.dragon.x) > 1) this.dragon.setFlipX(goal.x > this.dragon.x); // 墨線幼龍原圖朝左
      this.dragon.x += (goal.x - this.dragon.x) * k;
      this.dragon.y += (goal.y - this.dragon.y) * k;
    }
    // 到了就低頭刨土
    this.dragon.setRotation(this.lure && far < 12 && !this.still ? Math.sin(this.scene.time.now / 70) * 0.09 : 0);
    this.dragon.setDepth(this.dragon.y - 0.5);
    this.dragon.scaleY = this.petSize * (this.still ? 1 : 1 + Math.sin(this.scene.time.now / 260) * 0.02);
  }
}

/** 白蝕：蓋在世界上的紙。走過的地方擦開，墨線與顏色長回來 */
export class Blank {
  private g: CanvasRenderingContext2D;
  private tex: Phaser.Textures.CanvasTexture;
  readonly image: Phaser.GameObjects.Image;
  private last = { x: -999, y: -999 };

  constructor(scene: Phaser.Scene, key: string, w: number, h: number, private cell: number, alpha: number, /** 沿用已經擦開的同一張 */ keep = false) {
    const kept = keep && scene.textures.exists(key);
    if (!kept && scene.textures.exists(key)) scene.textures.remove(key);
    this.tex = kept ? (scene.textures.get(key) as Phaser.Textures.CanvasTexture) : scene.textures.createCanvas(key, Math.ceil(w / cell), Math.ceil(h / cell))!;
    this.g = this.tex.context;
    if (!kept) { this.g.fillStyle = '#f3e9cc'; this.g.fillRect(0, 0, this.tex.width, this.tex.height); }
    this.tex.refresh();
    this.image = scene.add.image(0, 0, key).setOrigin(0).setDisplaySize(this.tex.width * cell, this.tex.height * cell).setDepth(90000).setAlpha(alpha);
  }
  wipe(x: number, y: number, r: number, force = false): void {
    if (!force && Math.hypot(x - this.last.x, y - this.last.y) < this.cell * 0.8) return;
    this.last = { x, y };
    const [cx, cy, cr] = [x / this.cell, y / this.cell, r / this.cell];
    const grad = this.g.createRadialGradient(cx, cy, cr * 0.45, cx, cy, cr);
    grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
    this.g.globalCompositeOperation = 'destination-out';
    this.g.fillStyle = grad;
    this.g.fillRect(cx - cr, cy - cr, cr * 2, cr * 2);
    this.tex.refresh();
  }
}
