/** 三燈灣兩岸的碼頭與航程。地圖用世界像素，移動用王國座標。 */
import { SCALE, type Pt, type Realm } from './realm.ts';

interface Pier { x: number; y: number; angle: number; destination: string }
const bayOf = (realm: Realm) => realm.k.regions.findIndex((r) => r.id === 'three-lamps');
const cached = new WeakMap<Realm, readonly Pier[]>();

/** 沿實際航線找陸海交界，船頭朝海。兩座小島在航線旁，不在主航線上。 */
export function seaStops(realm: Realm) {
  const existing = cached.get(realm);
  if (existing) return existing;
  const { pts } = realm.ways[bayOf(realm)]!, { stops } = realm.k.regions[bayOf(realm)]!;
  const piers: Pier[] = [];
  let onLand = realm.isLand(...pts[0]!);
  for (let i = 1; i < pts.length; i++) {
    const next = realm.isLand(...pts[i]!);
    if (next === onLand) continue;
    let shore = pts[onLand ? i - 1 : i]!, water = pts[onLand ? i : i - 1]!;
    const angle = Math.atan2(water[1] - shore[1], water[0] - shore[0]);
    for (let j = 0; j < 10; j++) {
      const mid: Pt = [(shore[0] + water[0]) / 2, (shore[1] + water[1]) / 2];
      if (realm.isLand(...mid)) shore = mid;
      else water = mid;
    }
    piers.push({ x: shore[0] * SCALE, y: shore[1] * SCALE, angle, destination: stops[onLand ? 1 : 2]!.name });
    onLand = next;
  }
  // 航線還沒打開，就還沒有碼頭
  if (realm.closed) piers.splice(0, piers.length, ...piers.filter((p) => realm.roads.near(p.x / SCALE, p.y / SCALE, 1)));
  cached.set(realm, piers);
  return piers;
}

/** 要去的地方不在海灣裡時，說這條路真正會靠的下一個港：出了海，第一次踏上岸的地方最近的那一站 */
function landing(realm: Realm, path: readonly Pt[]): string | undefined {
  let sea = false;
  for (const p of path) {
    if (!realm.isLand(...p)) { sea = true; continue; }
    if (!sea) continue;
    const far = (s: { at: readonly [number, number] }) => Math.hypot(s.at[0] - p[0], s.at[1] - p[1]);
    return [...realm.k.regions[bayOf(realm)]!.stops].reduce((a, b) => (far(b) < far(a) ? b : a)).name;
  }
  return undefined;
}

type Position = { x: number; y: number };
export interface Passage {
  destination: string;
  guided: boolean;
  /** 只有當次邀請的第一個回覆能開船或恢復帶路。 */
  choose: (board: boolean) => boolean;
}

/** 只攔離岸的那一步。海上讀檔、靠岸或沿岸走都不用問。 */
export class Boarding {
  private waiting: Position | null = null;
  private warned = false;

  constructor(private readonly hint?: (text:string)=>void) {}
  private launch: Position | null = null;
  private declined = false;

  /** goal 是沿路走要去的地方，path 是還沒走的路點 */
  step(realm: Realm, x: number, y: number, next: Position, pushing: boolean, goal?: Pt, path: readonly Pt[] = []): Passage | undefined {
    if (this.launch) {
      Object.assign(next, this.launch);
      this.launch = null;
      return;
    }
    if (!pushing) { this.declined = false; this.warned = false; }
    if (!this.waiting && (next.x === x && next.y === y || realm.isLand(next.x, next.y) || !realm.isLand(x, y))) return;
    const crossing = { ...next };
    next.x = x; next.y = y;
    if (this.waiting || (this.declined && !goal)) return;
    const bay = realm.k.regions[bayOf(realm)]!;
    const target = goal && [...bay.stops, ...realm.stations].find(s => s.at[0] === goal[0] && s.at[1] === goal[1]);
    const island = realm.stations.find(s => s.isle && Math.hypot(x - s.isle[0], y - s.isle[1]) < 9);
    const distance = (p: Pier) => Math.hypot(x * SCALE - p.x, y * SCALE - p.y);
    const piers = seaStops(realm);
    if (!piers.length) return;
    const pier = piers.reduce((a, b) => distance(a) < distance(b) ? a : b);
    // 航線的寬度留給掌舵。人站在兩港旁的沙灘上時，仍要先走到棧板。
    // 島上沒有棧板，留原路讓人返回航線。自動帶路沿原有航跡進出。
    if (!island && !goal && distance(pier) < 22*SCALE) {
      const dx=pier.x-x*SCALE, dy=pier.y-y*SCALE;
      if (Math.abs(dx*Math.sin(pier.angle)-dy*Math.cos(pier.angle)) > 44) {
        if (!this.warned) {
          const side=Math.abs(dx)>Math.abs(dy)?(dx>0?'右':'左'):(dy>0?'下':'上');
          this.hint?.('這裡是淺灘。往'+side+'走，到碼頭搭船。');
          this.warned=true;
        }
        return;
      }
    }
    const destination = target?.name ?? (goal && landing(realm, path)) ?? (island ? '三燈灣主航線' : pier.destination);
    this.waiting = crossing;
    return { destination, guided: !!goal, choose: board => {
      if (this.waiting !== crossing) return false;
      this.waiting = null;
      this.declined = !board;
      if (board) this.launch = crossing;
      return true;
    } };
  }
}
