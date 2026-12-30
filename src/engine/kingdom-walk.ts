/**
 * 王國地圖上能走到哪裡，只在這裡決定：白霧、水與斷崖（realm.ts）→ 屋牆與樹石（walls.ts）→ 橋（bridges.ts）→ 上船（ferry.ts）。
 * 只算位置，不碰畫面。一步從 walk 進出；畫面照回報停步、說話或問要不要搭船。
 * 之後有新的窄路，也是在這條路上加一段，不要在場景裡另外攔。
 */
import type { Crossing } from '../content/crossings.ts';
import { align, onBridge, walking, type Span } from './bridges.ts';
import { waterAt } from './creeks.ts';
import type { Boarding, Passage } from './ferry.ts';
import { HALF, Lines, paceOf, SCALE as S, type Pt, type Realm } from './realm.ts';
import type { Point, TownPaths } from './walls.ts';

const { PI, cos, sin } = Math;

/** 野地尋路可能停在目標前 1.1 格。抵達路旁見聞要再靠近一點，避免提早 0.55 格停下而錯過觸發圈。 */
export function finalRadius(goal:Pt,end:Pt,marks:readonly {at:Pt;reach?:number|undefined}[]):number {
  const mark=marks.find(m=>m.at[0]===goal[0]&&m.at[1]===goal[1]);
  if(!mark)return .55;
  const room=(mark.reach??1.5)-Math.hypot(goal[0]-end[0],goal[1]-end[1]);
  return room>0?Math.min(.55,Math.max(.18,room-.1)):.55;
}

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
  return (p) => {
    walls.constrain(p);
    dodge(p);
    const end = walls.avoidScenery(leader, p);
    if (end !== p) { p.x = end.x; p.y = end.y; dodge(p); }
    ontoDeck(realm, p);
  };
}

// 螢幕座標往下是南，向東走的左側便是北。偏移量只占半個路面的一部分，讓出路肩給夥伴。
const track = HALF.road * .38;
const narrow = new WeakMap<Realm, Lines>();
function vergeLines(r: Realm) {
  if (!r.laid) return;
  let lines = narrow.get(r.whole);
  if (!lines) {
    lines = new Lines(r.laid.roads.flatMap(q => [...(q.trail ?? []), ...(q.bare ?? [])].map(([a,b]) => q.pts.slice(a,b+1))));
    narrow.set(r.whole, lines);
  }
  return lines;
}

/** 靠左只改行走目標。橋上照原本的欄杆和喚名判定，野地、航線、窄徑和門前留給玩家。 */
function safeLane(r: Realm, walls: TownPaths, x: number, y: number) {
  return r.ground(x,y) === '=' && !r.trails.near(x,y,HALF.trail) && !vergeLines(r)?.near(x,y,HALF.trail)
    && !onBridge(r,x*S,y*S) && !walls.against(x,y,0,0);
}

/** 自動帶路已經繞過屋牆。保留起終點、繞屋的轉折、離路段和急彎，避免抄近路切過欄杆。 */
export function leftRoute(r: Realm, walls: TownPaths, path: readonly Pt[], corners = 0): Pt[] {
  return path.map((p,i) => {
    if (i <= corners || i+1 >= path.length) return p;
    const a=path[i-1]!, b=path[i+1]!, dx=p[0]-a[0], dy=p[1]-a[1], u=b[0]-p[0], v=b[1]-p[1];
    const before=Math.hypot(dx,dy), after=Math.hypot(u,v);
    if (Math.min(before,after)<.1 || (dx*u+dy*v) < .8*before*after || !r.roads.near(...p,.08)) return p;
    const x=dx/before+u/after, y=dy/before+v/after;
    const shift=Math.min(track,.35*before,.35*after)/Math.hypot(x,y);
    const q:Pt=[p[0]+y*shift,p[1]-x*shift];
    if (!safeLane(r,walls,...q) || !r.roads.near(...q,HALF.road)) return p;
    return q;
  });
}

/** 搖桿與路同向才稍微帶往左側，斜切、轉向或放手即交還控制。 */
export function leftStick(r: Realm, walls: TownPaths, x: number, y: number, dir: Point): Point {
  const speed=Math.hypot(dir.x,dir.y);
  if (speed<.55) return dir;
  const line=r.roads.near(x,y,HALF.road*.8);
  if (!line) return dir;
  const dx=dir.x/speed,dy=dir.y/speed;
  if (Math.abs(dx*Math.sin(line.angle)-dy*Math.cos(line.angle))>.075) return dir;
  const tx=line.at[0]+track*dy,ty=line.at[1]-track*dx;
  if (!safeLane(r,walls,x,y) || !safeLane(r,walls,tx,ty)) return dir;
  const correction=Math.max(-.14,Math.min(.14,((tx-x)*dy-(ty-y)*dx)*.75));
  const scale=speed/Math.hypot(1,correction);
  return {x:(dx+dy*correction)*scale, y:(dy-dx*correction)*scale};
}
