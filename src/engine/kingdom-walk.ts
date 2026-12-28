/**
 * 王國地圖上能走到哪裡，只在這裡決定：白霧、水與斷崖（realm.ts）→ 屋牆（walls.ts）→ 橋（bridges.ts）→ 上船（ferry.ts）。
 * 只算位置，不碰畫面。一步從 walk 進出；畫面照回報停步、說話或問要不要搭船。
 * 之後有新的窄路，也是在這條路上加一段，不要在場景裡另外攔。
 */
import type { Crossing } from '../content/crossings.ts';
import { align, onBridge, walking, type Span } from './bridges.ts';
import { waterAt } from './creeks.ts';
import type { Boarding, Passage } from './ferry.ts';
import { paceOf, SCALE as S, type Pt, type Realm } from './realm.ts';
import type { Point, TownPaths } from './walls.ts';

const { PI, cos, sin } = Math;

export interface Step {
  /** 走到的地方，王國座標 */
  x: number; y: number;
  /** 橋還沒喚回名字，留在橋頭 */
  barred: boolean;
  /** 這一步剛踏上的橋 */
  entered?: Span;
  /** 要離岸了，先問要不要搭船 */
  offer?: Passage;
}
/** from 是世界像素，dx、dy 是王國座標；ferry 不給就不問船（世界暫停的時候） */
export function walk(realm: Realm, walls: TownPaths, from: Readonly<Point>, dx: number, dy: number, may: (b: Crossing) => boolean,
  ferry?: { boarding: Boarding; pushing: boolean; goal?: Pt | undefined; path?: readonly Pt[] }): Step {
  const x = from.x / S, y = from.y / S, step: Step = { ...walls.step(x, y, dx, dy), barred: false };
  if (step.x !== x || step.y !== y) {
    const next = { x: step.x * S, y: step.y * S };
    if (!walking(realm, from, next, may)) Object.assign(step, { x, y, barred: true });
    else {
      const bridge = onBridge(realm, next.x, next.y);
      if (bridge && !onBridge(realm, from.x, from.y)) step.entered = bridge;
      step.x = next.x / S; step.y = next.y / S;
    }
  }
  const offer = ferry?.boarding.step(realm, x, y, step, ferry.pushing, step.barred ? undefined : ferry.goal, ferry.path);
  if (offer) step.offer = offer;
  return step;
}

/** 站在橋上的人靠回橋面。讀檔落腳與夥伴跟隨都用 */
export function ontoDeck(realm: Realm, p: Point): void {
  const b = onBridge(realm, p.x, p.y);
  if (b) align(b, p);
}
/** 夥伴抄近路時：不穿牆、不踩溪、不走出橋邊。踩到溪就先沿岸找隊形空位，實在太窄才靠攏 */
export function follow(realm: Realm, walls: TownPaths, leader: Readonly<Point>): (p: Point) => void {
  const wet = waterAt(realm), dry = (x: number, y: number) => !wet(x / S, y / S) && realm.dryGround(x / S, y / S) && paceOf(realm.ground(x / S, y / S)) > 0;
  const dodge = (p: Point): void => {
    // 玩家與夥伴站在橋面時，水在橋下，交給最後的 ontoDeck 靠回橋面
    if (!wet(p.x / S, p.y / S) || realm.verge(p.x / S, p.y / S, .2) < .12) return;
    const dx = p.x - leader.x, dy = p.y - leader.y;
    for (const a of [PI / 4, -PI / 4, PI / 2, -PI / 2, PI]) {
      const x = leader.x + dx * cos(a) - dy * sin(a), y = leader.y + dx * sin(a) + dy * cos(a);
      if (!dry(x, y)) continue;
      p.x = x; p.y = y; walls.constrain(p);
      return;
    }
    p.x = leader.x; p.y = leader.y;
  };
  return (p) => { walls.constrain(p); dodge(p); ontoDeck(realm, p); };
}
