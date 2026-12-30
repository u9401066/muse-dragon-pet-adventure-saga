/** 王國裡的屋牆：走路時擋住，也把人從屋邊帶到門前。屋子多大、蓋在哪裡由畫面登記 */
import { paceOf, SCALE as S, type Pt, type Realm } from './realm.ts';

export type Point = { x: number; y: number };
/** 一座主景：腳點、寬高，以及路口在哪裡 */
export type Gate = Point & { at: Point; width: number; height: number };

// 大地圖的建築是正面投影。從腳點到屋脊都會把人蓋住，斜屋頂兩旁留給草地。
// 一律用世界像素，只有進出引擎時才換回王國座標。
type Edge = { x: number; y: number; nx: number; ny: number };
interface House {
  gate: Gate;
  door: Point;
  edges: Edge[];
  corners: Point[];
  radius: number;
}
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const side = (p: Point, e: Edge) => (p.x - e.x) * e.nx + (p.y - e.y) * e.ny;
const pixels = ([x, y]: Pt): Point => ({ x: x * S, y: y * S });
const units = (p: Point): Pt => [p.x / S, p.y / S];

function outline(g: Gate, pad: number): Point[] {
  const w = g.width / 2 + 12 + pad, t = g.y - .97 * g.height - 7 - pad, b = g.y + 6 + pad;
  const bevel = Math.min(.53 * w, .26 * g.height);
  return [{ x: g.x - w, y: b }, { x: g.x - w, y: t + bevel },
    { x: g.x - w + bevel, y: t }, { x: g.x + w - bevel, y: t },
    { x: g.x + w, y: t + bevel }, { x: g.x + w, y: b }];
}

// 線段只要在任一外側就不會穿過。平行或恰好沿牆走也放行。
function crosses(h: House, a: Point, b: Point): boolean {
  let start = 0, end = 1;
  for (const edge of h.edges) {
    const p = side(a, edge), q = side(b, edge);
    if (p >= 0 && q >= 0) return false;
    if (p >= 0) start = Math.max(start, p / (p - q));
    if (q >= 0) end = Math.min(end, p / (p - q));
    if (start >= end) return false;
  }
  return true;
}

/** 與屋牆共用世界像素，物件不需要知道角色或渲染器的狀態。 */
export interface ObjectPassage {
  avoid(from: Readonly<Point>, to: Point, allowed: (p: Point) => boolean): Point;
  ahead?(from: Point, to: Point, allowed: (p: Point) => boolean): Point | undefined;
  release?(): void;
}

export class TownPaths {
  private houses: House[] = [];
  private doors = new Map<number, Map<number, House>>();
  constructor(private realm: Realm, private objects?: ObjectPassage) {}

  add(gate: Gate, dx = 0) {
    const corners = outline(gate, 0);
    const edges = corners.map((p, i) => {
      const q = corners[(i + 1) % corners.length]!, d = distance(p, q);
      return { ...p, nx: (q.y - p.y) / d, ny: (p.x - q.x) / d };
    });
    const door = { x: gate.x + dx, y: gate.y + 24 };
    const h = { gate, door, edges, corners: outline(gate, 16), radius: gate.width / 2 + 13 };
    this.houses.push(h);
    const column = this.doors.get(gate.at.x) ?? new Map<number, House>();
    column.set(gate.at.y, h);
    this.doors.set(gate.at.x, column);
  }

  private inside(p: Point) {
    for (const h of this.houses) {
      if (Math.abs(p.x - h.gate.x) > h.radius || p.y > h.gate.y + 6 || p.y < h.gate.y - h.gate.height - 7) continue;
      if (h.edges.every(e => side(p, e) < -1e-6)) return h;
    }
    return undefined;
  }

  // 只去掉朝牆的分量，斜推搖桿仍可沿牆走。夥伴轉角抄近路也用這個邊界。
  constrain = (p: Point): void => {
    const h = this.inside(p);
    if (!h) return;
    let edge = h.edges[0]!;
    for (const e of h.edges) if (side(p, e) > side(p, edge)) edge = e;
    const move = -side(p, edge);
    p.x += edge.nx * move;
    p.y += edge.ny * move;
  };

  private canStand = (p: Point) => this.walkable(p);

  /** 玩家和夥伴都沿著幹心繞。切線落點不能走上山壁、海面或屋牆。 */
  avoidScenery(from: Readonly<Point>, to: Point): Point {
    return this.objects?.avoid(from, to, this.canStand) ?? to;
  }

  /** 只改帶路這一步瞄準的位置。原路點、到站判定和橋頭喚名都留給原本的路線。 */
  ahead(from: Pt, to: Pt): Pt {
    const bend = this.objects?.ahead?.(pixels(from), pixels(to), this.canStand);
    return bend ? units(bend) : to;
  }

  private walkable(p: Point) {
    return !this.inside(p) && paceOf(this.realm.ground(p.x / S, p.y / S)) > 0;
  }

  against(x: number, y: number, dx: number, dy: number) {
    return !!this.inside({ x: x * S + 8 * dx, y: y * S + 8 * dy });
  }

  restore(at: Pt): Pt {
    const h = this.inside(pixels(at));
    if (!h) return at;
    return units(this.walkable(h.door) ? h.door : h.gate.at);
  }

  step(x: number, y: number, dx: number, dy: number): Point {
    const next = this.realm.step(x, y, dx, dy);
    const p = { x: next.x * S, y: next.y * S };
    this.constrain(p);
    const shifted = p.x !== next.x * S || p.y !== next.y * S;
    if (shifted && !this.walkable(p)) return { x, y };
    const end = this.avoidScenery({ x: x * S, y: y * S }, p);
    return !shifted && end === p ? next : { x: end.x / S, y: end.y / S };
  }

  // 原本路口的觸發距離不變。門檻與鋪面另開較窄的互動範圍，屋後不能隔牆進鎮。
  approach(at: Pt, x: number, y: number): number {
    const h = this.doors.get(at[0] * S)?.get(at[1] * S);
    if (!h) return Infinity;
    const { door, gate } = h, p = { x: x * S, y: y * S };
    if (p.y < gate.y + 5) return Infinity;
    const u = gate.at.x - door.x, v = gate.at.y - door.y;
    const t = Math.max(0, Math.min(1, ((p.x - door.x) * u + (p.y - door.y) * v) / (u*u + v*v || 1)));
    const d = Math.hypot(p.x - door.x - t*u, p.y - door.y - t*v);
    return d <= 64 ? d / S : Infinity;
  }

  private guide: { direction: Point; way: Pt[] } | null = null;
  private skipped: House | undefined;
  release() { this.guide = null; this.skipped = undefined; this.objects?.release?.(); }

  // 靠牆朝內推才帶路。沿牆經過不接管，持續推住原方向就能繞過轉角。
  // 放手、改向或切到選單立刻解除。已站在門前時，推住同方向不會再穿過去。
  assist(x: number, y: number, stick: Point): Point | null {
    const power = Math.hypot(stick.x, stick.y);
    if (power < .25) { this.release(); return null; }
    const direction = { x: stick.x / power, y: stick.y / power };
    const here = { x: x * S, y: y * S };
    if (this.guide) {
      const d = this.guide.direction;
      if (d.x * direction.x + d.y * direction.y < .6) { this.release(); return null; }
    }
    if (!this.guide) {
      const ahead = { x: here.x + direction.x * 34, y: here.y + direction.y * 34 };
      const h = this.inside(ahead);
      if (!h) { this.skipped = undefined; return null; }
      if (this.skipped === h) return null;
      // 路過牆角或順著牆走時，不把人帶開。
      if (!h.edges.some(e => side(here, e) >= -1e-6 && e.nx * direction.x + e.ny * direction.y < -.5)) return null;
      const goal = this.walkable(h.door) ? h.door : h.gate.at;
      const way = this.around(h, here, goal, [units(goal)]);
      if (!way.length) { this.skipped = h; return null; }
      this.guide = { direction, way };
    }
    const { way } = this.guide;
    while (way.length) {
      const p = pixels(way[0]!), d = distance(p, here);
      if (d > 7) return { x: power * (p.x - here.x) / d, y: power * (p.y - here.y) / d };
      way.shift();
    }
    return { x: 0, y: 0 };
  }

  // 沿路走的第一段由原野接回路網，可能隔著一整座屋子。只在起步時搜尋附近六個轉角。
  turns = 0;
  join(from: Pt, path: Pt[]): Pt[] {
    this.turns = 0;
    if (!path.length) return path;
    const a = pixels(from), b = pixels(path[0]!);
    const h = this.houses.find(h => crosses(h, a, b)) ??
      this.houses.find(h => distance(a, h.gate) < 550 && !this.realm.dryLand(...units(h.gate.at)));
    if (!h) return path;
    const way = this.around(h, a, b, path);
    if (way.length) { this.turns = way.length - path.length; return way; }

    // 有些路口架在湖上。從岸邊出發時，先接回同一條路落在陸地上的一端。
    const banks: Pt[] = [];
    for (const line of this.realm.roads.lines) for (const p of line) {
      if (distance(pixels(p), a) < 28*S && this.realm.dryLand(...p, .2)) banks.push(p);
    }
    banks.sort((p, q) => distance(a, pixels(p)) - distance(a, pixels(q)));
    for (const bank of banks.slice(0, 6)) {
      const leg = this.around(h, a, pixels(bank), [bank]);
      if (!leg.length) continue;
      const to = path.at(-1)!, rest = this.realm.route(bank, to);
      if (!rest.length) continue;
      this.turns = leg.length;
      return leg.concat(rest.slice(1), [to]);
    }
    return [];
  }

  private around(h: House, a: Point, b: Point, path: Pt[]): Pt[] {
    const pts = [a, b, ...h.corners.filter(p => this.walkable(p))];
    const clear = (p: Point, q: Point) => {
      if (this.houses.some(h => crosses(h, p, q))) return false;
      const steps = Math.ceil(distance(p, q) / 12);
      for (let i = 1; i < steps; i++) {
        if (!paceOf(this.realm.ground((p.x + (q.x - p.x)*i/steps)/S, (p.y + (q.y - p.y)*i/steps)/S))) return false;
      }
      return true;
    };
    const dist = pts.map(() => Infinity), prev = pts.map(() => -1), pending = new Set(pts.keys());
    dist[0] = 0;
    while (pending.size) {
      let i = -1;
      for (const j of pending) if (dist[j]! < (dist[i] ?? Infinity)) i = j;
      if (i < 0) return [];
      if (i === 1) break;
      pending.delete(i);
      for (const j of pending) {
        const d = dist[i]! + distance(pts[i]!, pts[j]!);
        if (d < dist[j]! && clear(pts[i]!, pts[j]!)) { dist[j] = d; prev[j] = i; }
      }
    }
    const turns: Pt[] = [];
    for (let i = prev[1]!; i > 0; i = prev[i]!) turns.push(units(pts[i]!));
    return turns.reverse().concat(path);
  }
}
