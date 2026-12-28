/** 一隻失名者怎麼動：閒晃→抬頭→走過來→放棄→回家。只算位置和狀態，畫面照這些數字畫 */
import type { Footing, Land } from './land.ts';
import type { Nest } from './nests.ts';
import { TUNE } from './tune.ts';
import type { Kind } from './who.ts';

/** 閒晃、睡著、抬頭看你、走過來、面對面等題目載好、回家 */
export type Mood = 'wander' | 'asleep' | 'notice' | 'come' | 'face' | 'home';
export interface Body {
  readonly nest: Nest; readonly kind: Kind;
  /** 被叫醒時是夜裡嗎：換班看這個 */ readonly night: boolean;
  x: number; y: number;
  /** 這一格往哪裡走，畫面拿來決定面向；沒動就是 0 */ dx: number; dy: number;
  mood: Mood; /** 這個狀態幾秒了 */ age: number;
  /** 抬頭以後，孩子看得到牠幾秒了 */ seen: number;
  /** 抬頭以後進過畫面了：這時候才響短音、亮光圈 */ told: boolean;
  /** 走路秒的鐘走到這裡以前不能打 */ wary: number;
  /** 放棄以後，孩子有沒有離開過 */ parted: boolean;
  /** 孩子朝牠走了幾秒 */ push: number;
  /** 跟在旁邊看的那一隻，不追也不開打 */ mate: { kind: Kind; x: number; y: number; dx: number; dy: number } | null;
}
export interface Walker { x: number; y: number; /** 每秒幾單位 */ vx: number; vy: number }
export type Step = 'touch' | 'quit' | null;
/** 走一格時少見的幾種情形。wait：先停在一步外，還不能碰；shy：現在不會開打，孩子靠近就讓開；gone：牠和牠的家都在畫面外；lesson：旅伴正在說怎麼躲，多等一下 */
export interface Mind { wait?: boolean | undefined; shy?: boolean; gone?: boolean; lesson?: boolean | undefined }

const { cos, hypot, max, min, sin } = Math;

/** 牠踩得上去嗎、走多快。0 是不能去。水上的只在水上，陸上的不下水，會游泳的兩邊都行 */
export function pathOf(b: Pick<Body, 'nest' | 'kind'>, land: Land, refuge: (x: number, y: number) => boolean, x: number, y: number): number {
  const f = land.at(x, y), swims = b.kind.gait === 'swim';
  if (f.wet ? !b.nest.wet && !swims : b.nest.wet && !swims) return 0;
  return refuge(x, y) ? 0 : f.wet ? max(1, f.pace) : f.pace;
}
/** 走過來的速度：兩邊腳下取比較慢的倍率，所以孩子躲進樹林，牠也跟著慢 */
export const comeSpeed = (mine: number, kid: number): number => TUNE.speed.come * min(mine, kid);

/** 該抬頭了嗎：牠走到孩子路上要的時間，和孩子走到牠旁邊要的時間差不多。孩子走過頭了就不追 */
export function due(b: Body, kid: Walker, speed: number, lesson = false): boolean {
  const dx = b.x - kid.x, dy = b.y - kid.y, d = hypot(dx, dy), v = hypot(kid.vx, kid.vy);
  if (d > TUNE.sense || !speed || !v) return false;
  const eta = (dx * kid.vx + dy * kid.vy) / (v * v), off = Math.abs(dx * kid.vy - dy * kid.vx) / v;
  return eta > 0.3 && eta <= (lesson ? TUNE.lesson.glance : TUNE.notice) + off / speed + TUNE.late;
}

export function turn(b: Body, mood: Mood): void { b.mood = mood; b.age = 0; }

interface Mover { x: number; y: number; dx: number; dy: number }
/** 往一個點走；前面走不過去就貼著走。到了回傳 true */
function go(b: Mover, x: number, y: number, speed: number, dt: number, path: (x: number, y: number) => number): boolean {
  const dx = x - b.x, dy = y - b.y, d = hypot(dx, dy);
  if (d < 0.05) return true;
  const s = min(1, (speed * dt) / d), nx = b.x + dx * s, ny = b.y + dy * s, ox = b.x, oy = b.y;
  if (path(nx, ny)) { b.x = nx; b.y = ny; } else if (path(nx, oy)) b.x = nx; else if (path(ox, ny)) b.y = ny;
  b.dx = b.x - ox; b.dy = b.y - oy;
  return false;
}

/** 走一格。under 是孩子腳下；safe 是孩子在保護範圍裡（或現在不准追） */
export function move(b: Body, kid: Walker, dt: number, visible: boolean, under: Footing, safe: boolean, path: (x: number, y: number) => number, { wait = false, shy = false, gone = !visible, lesson = false }: Mind = {}): Step {
  const { home } = b.nest, d = hypot(b.x - kid.x, b.y - kid.y), mine = path(b.x, b.y) || 1;
  b.age += dt; b.dx = b.dy = 0;
  if (d > TUNE.again.away) b.parted = true;
  let step: Step = null;
  const quit = () => { turn(b, 'home'); b.parted = false; step = 'quit'; };
  switch (b.mood) {
    case 'asleep': case 'face': break;
    case 'wander': {
      const a = b.age * TUNE.speed.stroll, [w, h] = TUNE.sway;
      // 不會開打的時候，孩子走到身邊就往另一頭讓開；讓太遠就站著，不會一路被趕走
      if (shy && d < TUNE.shy.near) {
        const k = 1 / (d || 1), x = d ? b.x + (b.x - kid.x) * k : b.x + 1, y = d ? b.y + (b.y - kid.y) * k : b.y;
        if (hypot(x - home[0], y - home[1]) <= TUNE.shy.leash) go(b, x, y, TUNE.speed.come * mine, dt, path);
        break;
      }
      go(b, home[0] + sin(a) * w, home[1] + (1 - cos(a * 0.7)) * h, TUNE.speed.stroll * mine, dt, path);
      break;
    }
    case 'notice':
      if (visible) b.seen += dt;
      // 孩子看到牠抬頭了才動身；一直沒進畫面就算了，不會從看不到的地方走過來。時間到了卻正好露出來，就讓孩子看完，不會一露臉就轉身
      if (safe) quit(); else if (b.age >= TUNE.notice && b.seen >= (lesson ? TUNE.lesson.glance : TUNE.glance) - 1e-9) turn(b, 'come'); else if (!(visible && b.seen > 0) && b.age >= TUNE.patience + (lesson ? TUNE.lesson.glance : 0)) quit();
      break;
    case 'come': {
      if (visible) b.seen += dt;
      const { secs, leash, lose, settle } = TUNE.chase, enough = !wait && b.seen >= (lesson ? TUNE.lesson.touch : under.wet ? TUNE.fair.sea : TUNE.fair.land);
      if (safe) quit();
      else if (d <= TUNE.touch && enough) step = 'touch';
      else if (b.age > secs || (d > lose && b.age > settle && b.seen > 0) || hypot(b.x - home[0], b.y - home[1]) > leash) quit();
      // 孩子還沒看夠，先停在一步外
      else if (d >= TUNE.hold || enough) { const t = min(TUNE.lead, d / 2.4); go(b, kid.x + kid.vx * t, kid.y + kid.vy * t, comeSpeed(mine, under.pace), dt, path); }
      break;
    }
    case 'home':
      // 繞不回去的，等孩子看不到再放回家
      if (go(b, home[0], home[1], TUNE.speed.home * mine, dt, path) || (b.age > 20 && gone)) { b.x = home[0]; b.y = home[1]; b.seen = 0; turn(b, 'wander'); }
  }
  const m = b.mate;
  if (m) { m.dx = m.dy = 0; if (hypot(m.x - b.x, m.y - b.y) > TUNE.pair.trail) go(m, b.x, b.y, max(TUNE.speed.stroll * mine, hypot(b.dx, b.dy) / dt), dt, path); }
  return step;
}
/** 孩子正朝著牠走嗎 */
export function toward(b: Body, kid: Walker): boolean {
  const dx = b.x - kid.x, dy = b.y - kid.y, d = hypot(dx, dy), v = hypot(kid.vx, kid.vy);
  return v > 0.1 && d <= TUNE.touch && dx * kid.vx + dy * kid.vy >= cos(TUNE.sought.facing) * v * d;
}
