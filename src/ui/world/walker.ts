import { childFrame } from '../../../assets/map/party/apprentice.ts';
import { foot } from '../../../assets/map/party/appearance.ts';
import { groundOrigin } from '../../../assets/map/party/march.ts';
import { FogUpload } from '../../../assets/map/atlas/fogUpload.ts';
import { Mist } from '../../../assets/map/atlas/Mist.ts';
/** 玩家、希爾薇與小龍：走路彈跳、翻面、跟隨。大地圖與小鎮共用 */
import { figureScale, PERSON_FOOT } from '../../../assets/map/scale.ts';
import type Phaser from 'phaser';
import { Pause, type Attention } from '../../../assets/map/gestures/dragon/pause.ts';
import { Poses } from '../../../assets/map/gestures/dragon/pose.ts';
import { Skins } from '../../../assets/map/party/skins.ts';
import { frameAt, readyStride, stepTo, forgetBounds } from './gait.ts';
import { CYCLE, Footsteps, gait, response } from './gait-clock.ts';
import { Halo } from './halo.ts';
import { attire } from './link.ts';
import { SHEETS } from './props.ts';

const VIEWS: Record<string, readonly [string, string, string, string]> = {};
/** 依方向換成正面、側面或背面；沒有側面與背面圖的人只左右翻面 */
export function face(img: Phaser.GameObjects.Image, who: string, dx: number, dy: number, /** 走路的第幾格；站著時不填 */ frame?: number, quiet = false): void {
  const [side, back, front, left] = (VIEWS[who] ??= [who + '-side', who + '-back', who, who + '-left']);
  const level = Math.abs(dx) > Math.abs(dy) * 0.9;
  // 左臂的布巾、肩上的繩子要留在原側。只有獨立畫了左向的鎮民才改用左圖。
  const mirror = level && dx < 0 && !(SHEETS[left] && img.scene.textures.exists(left));
  const want = level ? (dx < 0 && !mirror ? left : side) : dy < 0 ? back : front;
  const key = img.scene.textures.exists(want) ? want : front;
  if (frame === undefined || !img.visible || img.alpha === 0 || !stepTo(img, key, frame, quiet)) { if (img.texture.key !== key) img.setTexture(key); }
  // 學徒正、背兩張原稿都把皮包畫在畫面左邊。背向時翻整張，讓皮包留在右腰。
  img.setFlipX(key === 'player-back' || mirror);
}

/** 起步與停步的緩衝：搖桿放開後再滑一小步，轉向時也不會瞬間折返 */
export class Pace {
  x = 0; y = 0;
  constructor(private readonly timing: { startMs: number; brakeMs: number } = response) {}
  toward(x: number, y: number, dt: number): this {
    const k = 1 - Math.exp(-dt / (x || y ? this.timing.startMs : this.timing.brakeMs));
    this.x += (x - this.x) * k; this.y += (y - this.y) * k;
    if (!x && !y && Math.hypot(this.x, this.y) < 0.06) this.x = this.y = 0;
    return this;
  }
  stop(): void { this.x = this.y = 0; }
}

export { CYCLE };

/** 正式立牌保留彼此的身高差；墨線小人一律同高 */
export const stature = (img: Phaser.GameObjects.Image, who: string, size: number): number => (SHEETS[who] ? figureScale(who) * (size / 64) : size / img.height);

/** 腳下的影子，讓人物踩在地上，不會像浮著 */
export function footShade(scene: Phaser.Scene, w: number): Phaser.GameObjects.Image {
  const key = 'foot-shade', t = scene.textures;
  if (!t.exists(key)) {
    const el = document.createElement('canvas'); el.width = 64; el.height = 24;
    const g = el.getContext('2d')!, r = g.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(30,20,10,.55)'); r.addColorStop(1, 'rgba(30,20,10,0)');
    g.scale(1, 0.375); g.fillStyle = r; g.fillRect(0, 0, 64, 64); t.addCanvas(key, el);
  }
  return scene.add.image(0, 0, key).setDisplaySize(w, w * 0.36);
}

export class Party {
  private readonly separation: number;
  /** 幼龍，或長大後的少年龍 */
  private readonly pet: string;
  private readonly petSize: number;
  private readonly heroSize: number;
  readonly hero: Phaser.GameObjects.Image;
  readonly dragon: Phaser.GameObjects.Image;
  /** 希爾薇：走在隊伍最後面，穿著目前的行裝 */
  readonly guide: Phaser.GameObjects.Image;
  private readonly guideSize: number;
  private readonly guideSteps = new Footsteps(gait.guide);
  interest?: Attention;
  constrain?: (body: { x: number; y: number }) => void;
  private readonly pause = new Pause();
  private readonly poses: Poses;
  private readonly skins: Skins;
  private trail: { x: number; y: number }[] = [];
  readonly steps = new Footsteps(gait.hero);
  private readonly dragonSteps = new Footsteps(gait.dragon);
  /** 站著不動多久（毫秒） */
  private rest = 0;
  /** 離上一次趁閒畫步伐多久（毫秒） */
  private spare = 0;
  private toward: [number, number] = [0, 1];
  private shades: Phaser.GameObjects.Image[];
  lift?: (x: number, y: number) => number;
  ringStrength = 1;
  private rings: Halo[];
  /** 小龍聞到東西的地方；有值時牠先跑去那裡 */
  lure: { x: number; y: number } | null = null;
  x: number;
  y: number;

  /** 希爾薇就站在這張圖上，身後不要再跟一個 */
  apart = false;
  /** 序章還沒遇見小龍、希爾薇以前是 false */
  together = true;
  constructor(private scene: Phaser.Scene, x: number, y: number, size: number, private still: boolean, big = 1) {
    this.x = x; this.y = y;
    this.hero = scene.add.image(x, y, 'player').setOrigin(0.5, PERSON_FOOT);
    this.heroSize = stature(this.hero, 'player', size);
    this.hero.setScale(this.heroSize);
    this.pet = big > 1 && scene.textures.exists('juvenile') ? 'juvenile' : 'dragon';
    this.petSize = SHEETS[this.pet] ? figureScale(this.pet) * (size / 64) : (size / 400) * big;
    // 少年龍側身寬約 47 像素，稍微退開，避免站定時蓋住玩家。
    this.separation = this.pet === 'juvenile' ? 36 : 24;
    this.dragon = scene.add.image(x - this.separation, y + 6, SHEETS[this.pet] ? `${this.pet}-side` : 'dragon').setOrigin(0.5, PERSON_FOOT).setScale(this.petSize);
    this.poses = new Poses(scene);
    this.skins = new Skins(scene, forgetBounds);
    this.guide = scene.add.image(x + 26, y + 2, 'sylvie').setOrigin(0.5, PERSON_FOOT);
    this.guideSize = stature(this.guide, 'sylvie', size);
    this.guide.setScale(this.guideSize);
    this.rings = [52, 42, 44].map((w) => new Halo(scene, 'team', w, still));
    this.shades = [footShade(scene, size * 0.34), footShade(scene, size * 0.33 * big), footShade(scene, size * 0.36)];
  }
  /** 站著時看向上（-1）或下（1） */
  look(dy: number): void { this.toward = [0, dy]; face(this.hero, 'player', 0, dy); }
  /** 乘船時只移動隊伍座標，不累計步距，也不把海上路線記入跟隨足跡。 */
  sailTo(x: number, y: number): void {
    if (this.hero.visible) {
      this.trail.length = 0;
      this.rest = 0;
      this.steps.reset(); this.guideSteps.reset(); this.dragonSteps.reset();
      this.pause.reset();
      this.hero.setVisible(false);
      this.dragon.setAlpha(0).setOrigin(.5, this.dragon.originY);
      this.guide.setAlpha(0);
      for (const shade of this.shades) shade.setVisible(false);
      for (const ring of this.rings) ring.update(x, y, y, false, false, 0);
    }
    this.x = x; this.y = y;
  }
  /** 靠岸就地重新排隊，讓下一次 moveTo 套用當前衣裝、地勢和同行狀態。 */
  land(x: number, y: number): void {
    this.hero.setVisible(true);
    this.toward = [x - this.x, y - this.y];
    face(this.hero, 'player', ...this.toward);
    this.dragon.setPosition(x - this.separation, y + 6).setAlpha(1).setVisible(!attire.resting);
    this.guide.setPosition(x + 26, y + 2).setAlpha(1);
  }
  moveTo(x: number, y: number, dt: number, held = false): void {
    this.skins.sync(this.guide, this.dragon, this.pet);
    const pet = this.skins.pet || this.pet, shape = this.skins.shape, stride = shape?.stride ?? 1;
    const extra = Math.round(Math.max(0, (shape?.mapScale ?? 1) - 1) * 5);
    const dx = x - this.x, dy = y - this.y, moved = Math.hypot(dx, dy);
    this.x = x; this.y = y;
    this.steps.advance(moved > .05 ? moved : 0, dt, Math.abs(dx) <= Math.abs(dy) * .9);
    if (moved > 0.05) {
      this.rest = 0; this.toward = [dx, dy];
      face(this.hero, 'player', dx, dy, this.still ? undefined : childFrame(this.steps.distance));
      const last = this.trail.at(-1);
      if (!last || Math.hypot(last.x - x, last.y - y) > 4) this.trail.push({ x, y });
      if (this.trail.length > 17 + extra * 2) this.trail.shift();
    } else if (this.rest < response.settleMs) {
      // 剛停下來：等一下才收腳，轉彎時不會一直閃回站姿
      if ((this.rest += dt) >= response.settleMs) face(this.hero, 'player', ...this.toward);
    } else this.rest += dt;
    this.hero.setPosition(x, y).setDepth(y);
    // 站著時輕輕呼吸
    this.hero.scaleY = this.heroSize * (this.still || moved > 0.05 ? 1 : 1 + Math.sin(this.rest / 420) * 0.008);
    this.shades[0]!.setPosition(x, y + 1).setDepth(y - 1).setAlpha(this.hero.alpha).setVisible(this.hero.visible);
    const goal = this.lure ?? this.trail.at(-9 - extra) ?? this.trail[0] ?? { x: x - this.separation, y: y + 6 };
    const far = Math.hypot(goal.x - this.dragon.x, goal.y - this.dragon.y), from = { x: this.dragon.x, y: this.dragon.y };
    if (far > 3 && (this.lure || Math.hypot(x - this.dragon.x, y - this.dragon.y) > this.separation)) {
      const k = Math.min(1, dt * (this.lure ? 0.004 : 0.007));
      this.dragon.x += (goal.x - this.dragon.x) * k;
      this.dragon.y += (goal.y - this.dragon.y) * k;
    }
    // 到橋邊、牆角會修正站位。用修正後的距離與方向，原地受阻時不踏步。
    this.constrain?.(this.dragon);
    const rx = this.dragon.x - from.x, ry = this.dragon.y - from.y, ran = Math.hypot(rx, ry);
    this.dragonSteps.advance(ran, dt, Math.abs(rx) <= Math.abs(ry) * .9, stride);
    if (ran > .015) {
      if (SHEETS[this.pet]) face(this.dragon, pet, rx, ry, !this.still && stride ? frameAt(this.dragonSteps.distance, CYCLE.dragon) : undefined);
      else if (Math.abs(rx) > 1) this.dragon.setFlipX(rx > 0); // 墨線小龍原圖朝左
    } else if (SHEETS[this.pet] && this.dragon.texture.key.endsWith('~walk')) face(this.dragon, pet, x - from.x, y - from.y);
    const { dragon, pause } = this;
    dragon.scaleX = shape ? this.guideSize * shape.mapScale : this.petSize;
    if (held || this.still || this.lure || !stride || ran || moved > .05 || !SHEETS[this.pet] || !dragon.visible || !dragon.alpha) {
      if (pause.gesture !== 'quiet' && !ran) face(dragon, pet, x - from.x, y - from.y);
      if (pause.step) dragon.setOrigin(.5, dragon.originY);
      pause.reset();
    } else {
      const tall = pet.endsWith('juvenile');
      pause.update(dt, this.hero, dragon, this.interest, (tall ? 93 : 38) * dragon.scaleX + 9);
      if (pause.gesture !== 'quiet') {
        if (Math.abs(pause.dx) <= Math.abs(pause.dy) * .9 && pause.dy) face(dragon, pet, pause.dx, pause.dy);
        else {
          this.poses.set(dragon, pet + '-side', tall, pause.bow);
          dragon.setFlipX(pause.dx < 0);
        }
        // 只移動畫面上的腳步，碰撞、尋寶與跟隨位置不變。
        const origin = .5 - pause.step / dragon.displayWidth;
        if (origin !== dragon.originX) dragon.setOrigin(origin, dragon.originY);
      }
    }
    // 到了就低頭刨土
    this.dragon.setRotation(this.lure && far < 12 && !this.still ? Math.sin(this.scene.time.now / 70) * 0.09 : 0);
    this.dragon.setDepth(this.dragon.y - 0.5);
    this.shades[1]!.setPosition(this.dragon.x, this.dragon.y + 1).setDepth(this.dragon.y - 1.5).setAlpha(this.dragon.alpha).setVisible(this.dragon.visible);
    this.dragon.scaleY = this.dragon.scaleX * (this.still || held || ran ? 1 : 1 + Math.sin(this.scene.time.now / (pause.gesture === 'rest' ? 540 : 260)) * 0.02);
    if (attire.resting) { this.dragon.setVisible(false); this.shades[1]!.setVisible(false); }
    this.follow(dt);
    this.warm(dt, held);
    [this.hero, this.dragon, this.guide].forEach((who, i) => {
      const rise = this.lift?.(who.x, who.y) ?? 0;
      if (this.lift && who.displayHeight) {
        const composed = i === 1 ? this.skins.pet : i === 2 ? this.skins.guide : '';
        who.setOrigin(who.originX, groundOrigin(composed ? foot : PERSON_FOOT, who.displayHeight, rise));
        this.shades[i]!.y -= rise;
      }
      this.rings[i]!.update(who.x, who.y - 1 - rise, who.y - 2, i === 0, who.visible && who.alpha > 0.5, 0, this.ringStrength);
    });
  }
  /** 站著沒事的時候，把隊伍還沒畫的方向先畫好，一次一張，走到一半轉彎才不會頓一下。旅伴的圖也一次只抓一張，省流量或網路慢就不先抓。沒有跟在身邊的人不畫 */
  private warm(dt: number, held: boolean): void {
    if (this.still || held || this.rest < 800 || (this.spare += dt) < 250) return;
    this.spare = 0;
    const { hero, dragon, guide, skins } = this;
    for (const [img, who] of [[hero, 'player'], [guide, skins.guide || 'sylvie'], [dragon, skins.pet || this.pet]] as const) {
      if (!img.visible || !img.alpha) continue;
      for (const view of ['-side', '', '-back']) if (readyStride(this.scene.textures, who + view)) return;
    }
  }
  /** 希爾薇踩著走過的路跟上來，停在一步之外；離得近時不擠到孩子身上 */
  private follow(dt: number): void {
    const { guide } = this, who = this.skins.guide || (guide.scene.textures.exists(attire.suit) ? attire.suit : 'sylvie');
    const goal = this.trail[0] ?? { x: this.x + 26, y: this.y + 2 }, dx = goal.x - guide.x, dy = goal.y - guide.y;
    guide.setVisible(!attire.away && !this.apart && this.together);
    const fromX = guide.x, fromY = guide.y;
    if (Math.hypot(dx, dy) > 3 && Math.hypot(this.x - guide.x, this.y - guide.y) > 40) {
      const k = Math.min(1, dt * 0.006);
      guide.x += dx * k; guide.y += dy * k;
    }
    this.constrain?.(guide);
    const rx = guide.x - fromX, ry = guide.y - fromY, ran = Math.hypot(rx, ry);
    this.guideSteps.advance(ran, dt, Math.abs(rx) <= Math.abs(ry) * .9);
    if (ran > .015) face(guide, who, rx, ry, this.still ? undefined : frameAt(this.guideSteps.distance, CYCLE.guide));
    else if (guide.texture.key.endsWith('~walk') || guide.texture.key.replace(/-(side|back)$/, '') !== who) face(guide, who, this.x - guide.x, this.y - guide.y);
    guide.setDepth(guide.y - 0.2);
    this.shades[2]!.setPosition(guide.x, guide.y + 1).setDepth(guide.y - 1.2).setAlpha(guide.alpha).setVisible(guide.visible);
  }
}

/** 白蝕：蓋在世界上的紙。走過的地方擦開，墨線與顏色長回來 */
export class Blank {
  private mist: Mist;
  private upload = new FogUpload();
  private paper: ImageData;
  private dirty = false;
  private tex: Phaser.Textures.CanvasTexture;
  readonly image: Phaser.GameObjects.Image;
  private last = { x: -999, y: -999, r: 0 };

  constructor(scene: Phaser.Scene, key: string, w: number, h: number, private cell: number, alpha: number, /** 沿用已經擦開的同一張 */ keep = false) {
    const kept = keep && scene.textures.exists(key);
    if (!kept && scene.textures.exists(key)) scene.textures.remove(key);
    this.tex = kept ? (scene.textures.get(key) as Phaser.Textures.CanvasTexture) : scene.textures.createCanvas(key, Math.ceil(w / cell), Math.ceil(h / cell))!;
    const g = this.tex.context;
    this.paper = kept ? g.getImageData(0,0,this.tex.width,this.tex.height) : this.tex.imageData;
    this.mist = new Mist(this.paper, kept);
    this.dirty = !kept;
    this.image = scene.add.image(0, 0, key).setOrigin(0).setDisplaySize(this.tex.width * cell, this.tex.height * cell).setDepth(90000).setAlpha(alpha);
  }
  wipe(x: number, y: number, r: number, force = false, refresh = true): void {
    if (!force && r === this.last.r && Math.hypot(x - this.last.x, y - this.last.y) < this.cell * 0.8) return;
    this.last = { x, y, r };
    const [cx, cy, cr] = [(x - this.image.x) / this.cell, (y - this.image.y) / this.cell, r / this.cell];
    // 舊足跡累積到最後一筆再整張上色。平常只交回這一步可能擦到的範圍。
    const full = this.dirty;
    if (this.mist.clear(cx, cy, cr)) this.dirty = true;
    if (refresh && this.dirty) {
      this.upload.paint(this.tex, this.paper, cx, cy, cr, full);
      this.dirty = false;
    }
  }
}
