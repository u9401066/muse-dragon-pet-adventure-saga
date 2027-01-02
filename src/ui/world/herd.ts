/**
 * 大地圖上畫失名者：影子、腳邊的紅圈、面向哪一邊、抬頭時的光圈，住下來的那一隻，還有道謝離開。
 * 用戰鬥原畫，依實際位移表現重心與腳影。牠在哪裡、想做什麼都照 roaming.ts 給的，這裡不決定。
 */
import type Phaser from 'phaser';
import { onGentle } from '../../../assets/gentle/mode.ts';
import { gentleName } from '../../../assets/gentle/display.ts';
import type { Body } from '../../engine/roam/index.ts';
import { SCALE as S } from '../../engine/realm.ts';
import type { Weather } from '../../engine/weather.ts';
import { foeSkin } from '../battle-art.ts';
import type { Thanks, Wilds } from '../roaming.ts';
import { foeOnMap, foeReady, PER_METER, scaleOf } from './foe-map.ts';
import { borrowMotion, borrowWalk, Footfall, type SheetQueue } from './roam-walk.ts';
import { lively, rich } from './fx/level.ts';
import { Halo } from './halo.ts';
import { lettered, mapFont } from './lettering.ts';
import { ABOVE_DECK, brow, buttons, covers, deck, emit } from './link.ts';
import { LAYER, type Spot } from './skies.ts';
import { footShade } from './walker.ts';

type Pose = 'blank' | 'restored';
/** 各自的重心起伏上限、離地高度和傾角。走路的小傢伙還要按身高收小。 */
const GAIT = {
  walk: { bob: 2, up: 0, lean: .024 }, hop: { bob: 11, up: 0, lean: .058 }, float: { bob: 4, up: 9, lean: .03 },
  swim: { bob: 1.5, up: 0, lean: .043 }, heave: { bob: 2, up: 0, lean: .075 },
} as const;
const FADE = 0.3, RING = 0.8;
/** 道謝：先點頭幾秒，再走幾秒就淡掉；每秒走幾單位 */
const BOW = 1.1, LEAVE = 7, STEP = 1.25;
/** 走回家最多幾秒。平常一下就到，這是走不到時的保險 */
const HOMEWARD = 20;
/** 名牌、輕鈴：走近幾單位 */
const HAIL = 4;
// 依畫面上的身高照顧小型生物。保留設定比例，只加深腳下接觸處和就近顯示名字。
const SMALL = 26;
/** 從任務列下面露出幾單位，才算看得到牠：腳剛過任務列的時候，身體還在後面 */
const BARE = 0.7;
/** 不會開打的時候，孩子走到幾單位內牠點個頭 */
const GREET = 2;
/** 慢到每秒幾格算吃力、連續幾秒才算、順幾秒才恢復 */
const SLOW = { fps: 24, after: 3, back: 20 };

export interface Stage { sheets?: SheetQueue; scene: Phaser.Scene; still: boolean; /** 山坡把腳底抬高多少（像素） */ lift: (x: number, y: number) => number; dpr: number; /** 被大樹擋住時，輪廓也看得見（country.ts）。回傳的函式用來停掉 */ watch: (body: Phaser.GameObjects.Image, reach: number) => () => void }
/** 這一格孩子在哪裡、在做什麼 */
export interface Scout { x: number; y: number; dt: number; held: boolean; guided: boolean; left: number; sky: Weather }
interface Actor {
  walk: Footfall; rise: number; lean: number; span: number;
  release?: () => void; retry?: () => void;
  art?: string; motion?: ReturnType<typeof borrowMotion>; ready?: string; retryAt?: number;
  img: Phaser.GameObjects.Image; shade: Phaser.GameObjects.Image; ring: Halo | null; tag: Phaser.GameObjects.Text | null;
  id: string; pose: Pose; tall: number; shown: number; phase: number; live: boolean;
  /** 停掉「被樹擋住也看得見」 */ off: () => void;
}
/** 畫一隻要知道的事 */
interface Look { key: string; id: string; pose: Pose; x: number; y: number; /** 往右是正的；0 就維持原來的面向 */ face: number; down?: number; moving: boolean; red: number; asleep?: boolean; nod?: number; alpha?: number; name?: boolean }

export class Herd {
  private actors = new Map<string, Actor>();
  private rings: { g: Phaser.GameObjects.Graphics; x: number; y: number; kind: string; age: number }[] = [];
  private leaving: (Thanks & { key: string; age: number; dx: number; dy: number; wet: boolean })[] = [];
  private last: { x: number; y: number } | null = null;
  private chasing = false; private friend: string | null = null; private hailed: string | null = null; private hailedAt = -Infinity;
  /** 不會開打的那幾隻，上一次點頭的時間 */
  private greeted = new Map<string, number>();
  private foggy = false;
  /** 整本書第一次教怎麼躲的那一隻：頭上有箭頭、腳邊的圈畫在樹的前面，一眼就知道說的是誰 */
  private taught: { key: string; g: Phaser.GameObjects.Graphics } | null = null;
  private slow = false; private lag = 0; private clock = 0;
  private settle = 0;
  private nextSheet = 0;
  private small: Actor | undefined;
  private off: () => void;

  constructor(private wild: Wilds, private stage: Stage) {
    const { textures } = stage.scene;
    wild.picture = (id) => foeOnMap(textures, foeSkin(id, 'kingdom'), 'blank');
    // 安心顯示一切換就整批換圖
    this.off = onGentle(() => this.clear());
    stage.scene.events.once('shutdown', () => this.close());
  }
  /** 畫面上的每一隻。霧要讓開，牠一定看得到 */
  spots(): Spot[] { return [...this.actors.values()].filter((a) => a.img.visible).map((a) => [a.img.x, a.img.y - a.tall * .45, Math.max(58, a.tall * .95), .84] as const); }
  /** 有一隻正在過來。帶路時推搖桿只是暫時換手 */
  get chased(): boolean { return this.chasing; }

  update({ x, y, dt, held, guided, left, sky }: Scout): void {
    const { wild, stage: { scene, dpr, lift } } = this, secs = Math.min(dt, 50) / 1000, was = this.last ?? { x, y }, jump = Math.hypot(x - was.x, y - was.y) > 3;
    this.last = { x, y }; this.foggy = sky.fog > .01;
    if (!held) this.clock += secs;
    this.settle = held ? 0 : 1 - Math.exp(-secs * 26);
    this.strain(secs, held);
    const { left: l, right: r, top: t, bottom: b, width } = scene.cameras.main.worldView;
    if (!width) return;
    const px = dpr / scene.cameras.main.zoom, view = { left: l / S, right: r / S, top: t / S, bottom: b / S };
    const clear = { ...view, top: (t + brow.height * px) / S + BARE, bottom: (b - (deck.height + ABOVE_DECK / 2) * px) / S };
    // 小天空和提示字後面：看身體的中間有沒有被蓋住
    const hidden = (u: number, v: number) => {
      const left = (u * S - l) / px, top = (v * S - lift(u * S, v * S) - BARE * S - t) / px;
      for (const c of covers.values()) if (left > c.left && left < c.right && top > c.top && top < c.bottom) return true;
      return false;
    };
    const news = wild.step(secs, { x, y, vx: secs && !jump ? (x - was.x) / secs : 0, vy: secs && !jump ? (y - was.y) / secs : 0, view, clear, hidden, held, guided, left, sky, slow: this.slow });
    for (const e of news) {
      if (e.type === 'notice' || e.type === 'face') { this.ring(e.body); emit('cue', 'notice'); }
      if (e.type === 'notice' && wild.lesson) emit('dodge', { left: (e.body.x * S - l) / px, top: (e.body.y * S - lift(e.body.x * S, e.body.y * S) - t) / px });
      if (e.type === 'touch') { this.ring(e.body); emit('meet', { id: e.body.kind.id, at: [e.body.nest.home[0], e.body.nest.home[1]], wet: e.body.nest.wet }); }
    }
    const chaser = wild.chaser;
    if (!!chaser !== this.chasing) emit('chase', (this.chasing = !!chaser));

    for (const a of this.actors.values()) a.live = false;
    for (const body of wild.roam.bodies.values()) this.body(body, x, y, chaser);
    this.point(chaser);
    this.residents(x, y, view, held);
    this.farewell(secs, x, y, view, held);
    for (const [key, a] of this.actors) if (!a.live) { this.drop(a); this.actors.delete(key); }
    this.smallTag(x, y, px);
    this.ripple(secs);
  }

  /** 只標最近的一隻。邊界前後留半步，避免兩隻交錯時名牌來回跳。 */
  private smallTag(x: number, y: number, px: number): void {
    const { scene, lift } = this.stage;
    const view = scene.cameras.main.worldView;
    let chosen: Actor | undefined, best = HAIL;
    for (const a of this.actors.values()) {
      if (a.tall > SMALL || a.pose !== 'blank' || !a.img.visible || a.shown < .6 || (this.taught && this.actors.get(this.taught.key) === a)) continue;
      const d = Math.hypot(a.img.x / S - x, a.img.depth / S - y) - (this.small === a ? .5 : 0);
      if (d >= best) continue;
      chosen = a; best = d;
    }
    this.small = chosen;
    if (!chosen) return;
    const a = chosen, cx = a.img.x, cy = a.img.depth - lift(cx, a.img.depth) - a.tall - 10;
    const tag = this.label(a, this.wild.kind(a.id).name);
    const half = tag.displayWidth / 2 + 3, top = cy - tag.displayHeight - 3;
    const left = (cx - half - view.left) / px, right = (cx + half - view.left) / px;
    const above = (top - view.top) / px, below = (cy - view.top) / px;
    if (left < 0 || right > view.width / px || above < brow.height || below > (view.bottom - view.top) / px - deck.height) return;
    for (const group of [covers, buttons]) for (const p of group.values()) {
      if (right > p.left && left < p.right && below > p.top && above < p.bottom) return;
    }
    // 孩子跟上牠時不要讓字蓋住頭盔。
    const feet = y * S - lift(x * S, y * S);
    if (Math.abs(cx - x * S) < half + 18 && top < feet && cy > feet - 58) return;
    tag.setPosition(cx, cy).setDepth(90000).setVisible(true).setAlpha(a.shown);
  }

  /** 醒著的那幾隻，和跟在旁邊看的 */
  private body(b: Body, kid: number, down: number, chaser: Body | null): void {
    const moving = b.dx !== 0 || b.dy !== 0, alert = b.mood === 'notice' || b.mood === 'come' || b.mood === 'face' || b === this.wild.roam.fighting;
    const key = b.nest.key + b.kind.id, willing = this.wild.roam.willing(b), d = Math.hypot(b.x - kid, b.y - down), hi = !alert && !willing && b.mood === 'wander' && d < HAIL;
    // 不會開打的：不畫紅圈，看著孩子點個頭，靠得更近會自己讓開（engine/roam）
    if (!hi) this.greeted.delete(key); else if (d < GREET && !this.greeted.has(key)) this.greeted.set(key, this.clock);
    this.show({ key, id: b.kind.id, pose: 'blank', x: b.x, y: b.y, down: alert || (hi && !moving) ? down - b.y : b.dy, face: alert || (hi && !moving) ? kid - b.x : Math.abs(b.dx) > 1e-4 ? b.dx : 0, moving, asleep: b.mood === 'asleep',
      red: alert ? (b === chaser ? 1 : 0.8) : b.mood === 'wander' && willing ? 0.45 : 0, nod: this.clock - (this.greeted.get(key) ?? -Infinity) });
    const m = b.mate;
    if (m) this.show({ key: `${b.nest.key}+${m.kind.id}`, id: m.kind.id, pose: 'blank', x: m.x, y: m.y, down: m.dy || (m.dx ? 0 : b.y - m.y), face: m.dx || (m.dy ? 0 : b.x - m.x), moving: m.dx !== 0 || m.dy !== 0, red: 0 });
  }
  /** 指出旅伴正在說的那一隻。牠常常站在大樹中間，只有紅圈找不到；話說完了，也一直指到牠走開或開打 */
  private point(b: Body | null): void {
    const key = b && b.nest.key + b.kind.id;
    if (this.taught && this.taught.key !== key) { this.taught.g.destroy(); this.taught = null; }
    const a = key ? this.actors.get(key) : undefined;
    if (!b || !key || !a?.img.visible || (!this.taught && !(this.wild.lesson && b.told))) return;
    const { scene, still, lift } = this.stage, { g } = (this.taught ??= { key, g: scene.add.graphics().setDepth(LAYER.kingdom.over) });
    const x = b.x * S, y = b.y * S - lift(b.x * S, b.y * S), top = y - a.img.displayHeight - 12 - (still ? 0 : 4 + 4 * Math.sin(this.clock * 5));
    g.clear();
    for (const [w, color, alpha] of [[8, 0x34220e, .55], [4, 0xffd9a0, 1]] as const) { g.lineStyle(w, color, alpha); outline(g, this.wild.kind(b.kind.id).kind, x, y, 42); }
    for (const [r, color] of [[17, 0x34220e], [12, 0xff9484]] as const) g.fillStyle(color, 1).fillTriangle(x - r, top - r * 1.1, x + r, top - r * 1.1, x, top + r * .75);
  }
  /** 住下來的：顏色完整、沒有紅圈，走近有名牌、點個頭 */
  private residents(x: number, y: number, v: { left: number; right: number; top: number; bottom: number }, held: boolean): void {
    let close: string | null = null, best = HAIL;
    for (const { id, at: [hx, hy] } of this.wild.homes) {
      if (hx < v.left - 2 || hx > v.right + 2 || hy < v.top - 2 || hy > v.bottom + 5 || this.wild.walkingHome(id)) continue;
      const d = Math.hypot(hx - x, hy - y);
      if (d < best) { best = d; close = id; }
      this.show({ key: 'home:' + id, id, pose: 'restored', x: hx, y: hy, face: d < HAIL ? x - hx : 0, moving: false, red: 0, name: d < HAIL, nod: this.hailed === id ? this.clock - this.hailedAt : Infinity });
    }
    if (held) return;
    if (close !== this.hailed) {
      // 在旁邊走來走去，不會一直響
      if (close && this.clock - this.hailedAt > 6) { emit('cue', 'friend'); this.hailedAt = this.clock; }
      this.hailed = close;
    }
    const by = this.chasing ? null : this.wild.near(x, y), id = by && !this.wild.walkingHome(by.id) ? by.id : null;
    if (id !== this.friend) emit('friend', (this.friend = id));
  }

  /** 打贏了：點頭道謝，住下來的走回家，別隻走出畫面 */
  private farewell(dt: number, x: number, y: number, v: { left: number; right: number; top: number; bottom: number }, held: boolean): void {
    const { wild } = this;
    for (const t of wild.thanks) if (!this.leaving.some((l) => l.key === this.keyOf(t))) {
      const wet = !wild.walks(t.x, t.y, false), away = Math.atan2(t.y - y, t.x - x);
      // 往孩子的另一邊走；那邊有水或山壁，就換個方向
      const turns = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI], open = turns.find((a) => [1, 2.5, 4, 6].every((d) => wild.walks(t.x + Math.cos(away + a) * d, t.y + Math.sin(away + a) * d, wet))) ?? 0;
      this.leaving.push({ ...t, key: this.keyOf(t), age: 0, dx: Math.cos(away + open), dy: Math.sin(away + open), wet });
    }
    this.leaving = this.leaving.filter((l) => {
      if (!held) l.age += dt;
      const walking = l.age > BOW, gone = l.home ? Math.hypot(l.home[0] - l.x, l.home[1] - l.y) < 0.1 : l.x < v.left - 2 || l.x > v.right + 2 || l.y < v.top - 3 || l.y > v.bottom + 3;
      if (walking && (gone || (!l.home && l.age > BOW + LEAVE) || l.age > HOMEWARD)) {
        if (l.home) this.homecoming(l.key, l.id);
        wild.thanks.splice(wild.thanks.findIndex((t) => this.keyOf(t) === l.key), 1);
        return false;
      }
      if (walking && !held) {
        if (l.home) { const d = Math.hypot(l.home[0] - l.x, l.home[1] - l.y) || 1; l.dx = (l.home[0] - l.x) / d; l.dy = (l.home[1] - l.y) / d; }
        const s = STEP * dt;
        l.x += l.dx * s; l.y += l.dy * s;
      }
      this.show({ key: l.key, id: l.id, pose: 'restored', x: l.x, y: l.y, face: walking ? l.dx : x - l.x, moving: walking, red: 0, nod: l.age, alpha: l.home ? 1 : Math.min(1, BOW + LEAVE - l.age) });
      return true;
    });
  }
  /** 走到家了：同一張圖接著當住下來的那一隻，不會不見又冒出來；剛道謝過，不再點一次頭 */
  private homecoming(key: string, id: string): void {
    const a = this.actors.get(key), home = 'home:' + id;
    if (!a || this.actors.has(home)) return;
    this.actors.delete(key); this.actors.set(home, a);
    a.live = true; this.hailed = id;
  }
  private keyOf(t: Thanks): string { return `thanks:${t.id}:${t.home ? 'home' : 'away'}`; }

  private show(look: Look): void {
    const { stage: { still, lift } } = this, { key, id, pose, moving, asleep, nod = Infinity } = look, info = this.wild.kind(id);
    let a = this.actors.get(key);
    if (!a) this.actors.set(key, (a = this.make(id, pose, look, info.height)));
    a.live = true;
    a.retry?.();
    if (!a.img.active || a.img.texture.key === '__DEFAULT') return;
    const kind = this.gaitOf(id), gait = GAIT[kind], px = look.x * S, py = look.y * S - lift(px, look.y * S), { img, shade } = a;
    a.shown = Math.min(1, a.shown + this.stage.scene.game.loop.delta / 1000 / FADE);
    if (this.settle) a.walk.advance(look.x, look.y, moving, look.face, look.down ?? 0);
    if (a.art) this.animate(a, moving && !asleep, info.height);
    // 備圖朝右，原畫朝左。接近正上、正下時留住面向，避免轉彎時連續翻面。
    if (a.motion && img.texture.key === a.ready) {
      if (Number(img.frame.name) !== a.walk.poseFrame) img.setFrame(a.walk.poseFrame);
      img.setFlipX(a.walk.mirror(a.motion.sheet.right));
    } else if (a.release) {
      if (Number(img.frame.name) !== a.walk.frame) img.setFrame(a.walk.frame);
      img.setFlipX(a.walk.flip);
    } else if (Math.abs(look.face) > Math.max(.0001, Math.abs(look.down ?? 0) * .13)) img.setFlipX(look.face > 0);
    let rise = 0, lean = 0;
    if (!still && !asleep) {
      const stride = a.walk.stride;
      if (kind === 'float' || kind === 'swim') {
        const swell = Math.sin(this.clock * (kind === 'float' ? 2.1 : 2.6) + a.phase);
        rise = swell * gait.bob * (moving ? 1 : .58);
        lean = a.release ? 0 : (.6 * swell + .4 * stride) * gait.lean;
      } else if (!a.release && moving && (!a.ready || kind === 'hop')) {
        rise = kind === 'hop' ? a.walk.jump * gait.bob : stride * stride * Math.min(a.tall * .034, gait.bob);
        lean = stride * gait.lean;
      }
    }
    // 收步時平順落地，腳影留在原坡面，離地時收窄變淡。角色圖保持原來的比例。
    a.rise += (rise - a.rise) * this.settle;
    a.lean += (lean - a.lean) * this.settle;
    const bow = !still && nod < 1 ? Math.sin(nod * Math.PI) * .14 : 0;
    const altitude = gait.up + a.rise, air = Math.min(.48, Math.max(0, altitude) / 36);
    img.setPosition(px, py - altitude).setDepth(look.y * S)
      .setRotation(asleep ? (img.flipX ? 0.1 : -0.1) : (img.flipX ? 1 : -1) * bow + a.lean)
      .setAlpha(a.shown * (look.alpha ?? 1) * (asleep ? 0.72 : 1)).setVisible(true);
    shade.setPosition(px, py + 1).setDepth(look.y * S - 1.5).setDisplaySize(a.span * (1 - .45 * air), a.span * (.3 - .13 * air))
      .setAlpha(a.shown * (look.alpha ?? 1) * (look.red === 1 || a.tall <= SMALL ? 1 : .75) * (1 - air)).setVisible(true);
    if (look.red) (a.ring ??= new Halo(this.stage.scene, 'foe', Math.max(46, Math.min(96, img.displayWidth * 0.95)), still)).update(px, py - 1, look.y * S - 2, look.red === 1, true, 0, a.shown * look.red);
    else a.ring?.update(px, py, look.y * S - 2, false, false, 0);
    if (look.name) {
      const tag = this.label(a, info.name);
      // 按整段動作可能到達的高度留白。懸浮者的名牌不壓住上緣，也不跟著上下晃。
      const reserve = gait.up + (still || (kind !== 'float' && kind !== 'swim') ? 0 : gait.bob);
      const tilt = img.displayWidth * .5 * (.14 + gait.lean);
      tag.setPosition(px, py - a.tall - reserve - tilt - 6).setDepth(90000).setVisible(true).setAlpha(a.shown);
    } else a.tag?.setVisible(false);
  }
  private label(a: Actor, name: string) {
    return a.tag ??= lettered(this.stage.scene.add.text(0, 0, gentleName(a.id, name), {
      fontFamily: mapFont('kai'), fontStyle: '700', fontSize: '15px', color: '#fff8e4', stroke: '#3a2412', strokeThickness: 4, resolution: 2,
    }).setOrigin(.5, 1).setVisible(false));
  }
  private gaitOf(id: string): keyof typeof GAIT { return this.wild.gait(id); }
  /** 走起來才借圖。停步保留方向。暫停時完成的下載等繼續走才掛上。 */
  private animate(a: Actor, moving: boolean, meters: number): void {
    const { scene, still } = this.stage, { img } = a;
    if (still || !lively()) {
      if (!a.motion) return;
      if (img.texture.key === a.ready) {
        a.off();
        img.setTexture(a.art!).setOrigin(.5, .97).setScale(scaleOf(meters, img.height));
        a.off = this.stage.watch(img, Math.min(35, img.displayWidth * .3));
      }
      a.motion.release(); delete a.motion; delete a.ready;
      return;
    }
    if (!this.settle) return;
    if (a.motion) {
      if (!a.ready || img.texture.key === a.ready || !moving) return;
      const { h, tall } = a.motion.sheet;
      a.off();
      img.setTexture(a.ready, a.walk.poseFrame).setOrigin(.5, 1 - 5 / h).setScale(scaleOf(meters, tall));
      a.off = this.stage.watch(img, Math.min(35, img.displayWidth * .3));
      return;
    }
    if (!moving || (this.slow && rich() !== 'full') || this.clock < Math.max(this.nextSheet, a.retryAt ?? 0)) return;
    const loan = borrowMotion(scene.textures, a.id, undefined, this.stage.sheets);
    if (!loan) { a.retryAt = this.clock + .7; return; }
    this.nextSheet = this.clock + .18;
    a.motion = loan;
    void loan.ready.then(key => {
      if (a.motion !== loan || !img.active) return;
      if (key) a.ready = key;
      else { loan.release(); delete a.motion; a.retryAt = this.clock + 30; }
    });
  }
  private make(id: string, pose: Pose, { x, y }: Look, meters: number): Actor {
    const { scene } = this.stage, tall = meters * PER_METER;
    const img = scene.add.image(x * S, y * S, '__DEFAULT').setVisible(false).setOrigin(0.5, 0.97), shade = footShade(scene, 40).setVisible(false);
    const a: Actor = { img, shade, walk: Footfall.forBody(id, x, y), rise: 0, lean: 0, span: 0,
      ring: null, tag: null, id, pose, tall, shown: 0, phase: (x * 7 + y * 3) % 6, live: true, off: () => undefined };
    const skin = foeSkin(id, 'kingdom');
    const show = (key: string, borrow?: ReturnType<typeof borrowWalk>) => {
      if (!img.active || !scene.textures.exists(key)) return;
      a.off();
      if (borrow) {
        const { h, tall: pixels } = borrow.sheet;
        img.setTexture(key, 0).setOrigin(.5, 1 - 5 / h).setScale(scaleOf(meters, pixels));
      } else {
        img.setTexture(key).setOrigin(.5, .97).setScale(scaleOf(meters, img.height));
        if (pose === 'blank' && skin === id) a.art = key;
        a.release?.(); delete a.release; delete a.retry;
      }
      a.off = this.stage.watch(img, Math.min(35, img.displayWidth * 0.3));
      a.span = Math.min(tall * 1.45, Math.max(30, img.displayWidth * .8));
    };
    // 和迎戰共用同一次縮圖請求。只有失敗時才另借步態圖，重試成功就歸還。
    void foeOnMap(scene.textures, skin, pose).then(key => {
      if (!img.active) return;
      if (key && scene.textures.exists(key)) return show(key);
      if (pose !== 'blank' || skin !== id) return;
      a.retry = () => {
        const ready = foeReady(scene.textures, id, pose);
        if (ready) show(ready);
      };
      if (this.stage.still || this.slow) return;
      const borrow = borrowWalk(scene.textures, id);
      if (!borrow) return;
      a.release = borrow.release;
      void borrow.ready.then(backup => {
        if (!img.active || a.release !== borrow.release) return;
        if (backup) show(backup, borrow);
        else { borrow.release(); delete a.release; }
      });
    });
    return a;
  }

  /** 抬頭那一下，腳邊一圈往外散開。形狀跟著牠是什麼做的，分不出顏色也看得懂 */
  private ring(b: Body): void {
    const g = this.stage.scene.add.graphics(), x = b.x * S, y = b.y * S;
    this.rings.push({ g, x, y: y - this.stage.lift(x, y), kind: this.wild.kind(b.kind.id).kind, age: 0 });
    // 有霧時畫在霧的上面，濃霧裡也知道牠看見你了
    g.setDepth(this.foggy ? LAYER.kingdom.over : y - 1);
  }
  private ripple(dt: number): void {
    const { still } = this.stage;
    this.rings = this.rings.filter((r) => {
      r.age += dt;
      if (r.age > RING) { r.g.destroy(); return false; }
      const f = r.age / RING, size = still || this.slow ? 40 : 22 + 34 * (1 - (1 - f) ** 2), fade = still || this.slow ? 0.8 : 1 - f;
      r.g.clear();
      for (const [w, color] of [[6, 0x34220e], [3, 0xff9484]] as const) { r.g.lineStyle(w, color, fade * (w === 6 ? 0.4 : 0.95)); outline(r.g, r.kind, r.x, r.y, size); }
      return true;
    });
  }

  /** 手機吃力就少畫幾隻，順了再恢復 */
  private strain(dt: number, held: boolean): void {
    if (held) return;
    const low = this.stage.scene.game.loop.actualFps < SLOW.fps;
    if (low === this.slow) { this.lag = 0; return; }
    if ((this.lag += dt) > (this.slow ? SLOW.back : SLOW.after)) { this.slow = low; this.lag = 0; }
  }
  private drop(a: Actor): void { a.off(); a.img.destroy(); a.motion?.release(); a.release?.(); a.shade.destroy(); a.ring?.destroy(); a.tag?.destroy(); }
  private clear(): void { this.small = undefined; for (const a of this.actors.values()) this.drop(a); this.actors.clear(); }
  private close(): void {
    this.off(); this.clear(); for (const r of this.rings) r.g.destroy(); this.rings = []; this.taught?.g.destroy(); this.taught = null;
    this.wild.thanks.length = 0; this.wild.picture = null;
    if (this.chasing) emit('chase', false);
    if (this.friend) emit('friend', null);
  }
}

/** 石是方、紙是折角、海是波紋、野是葉、遺物是圓環；都壓扁成躺在地上的樣子 */
function outline(g: Phaser.GameObjects.Graphics, kind: string, x: number, y: number, r: number): void {
  const flat = 0.42, path = (pts: readonly (readonly [number, number])[]) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(x + a * r, y + b * r * flat) : g.moveTo(x + a * r, y + b * r * flat))); g.closePath(); g.strokePath(); };
  const round = (f: (a: number) => readonly [number, number]) => path(Array.from({ length: 48 }, (_, i) => f((i / 48) * Math.PI * 2)));
  switch (kind) {
    case 'stone': return path([[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85]]);
    case 'paper': return path([[-0.8, -0.95], [0.4, -0.95], [0.8, -0.5], [0.8, 0.95], [-0.8, 0.95]]);
    case 'sea': return round((a) => { const w = 1 + 0.1 * Math.sin(a * 8); return [Math.cos(a) * w, Math.sin(a) * w]; });
    case 'wild': return round((a) => [Math.cos(a) * 1.15, Math.sin(a) * Math.abs(Math.sin(a)) * 0.95]);
    default: g.strokeEllipse(x, y, r * 2, r * 2 * flat); g.strokeEllipse(x, y, r * 1.5, r * 1.5 * flat);
  }
}
