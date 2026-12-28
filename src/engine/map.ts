/** 地區地圖規則：碰撞、移動、可達性（純函式，不依賴 Phaser） */
import type { Kingdom, Terrain, Zone, ZoneObject } from '../content/schema.ts';

export const TILE = 48;
const BLOCKED = new Set(['#', 'T', '~', 'H', 'W']);

export const tileAt = (zone: Zone, col: number, row: number): string => zone.rows[row]?.[col] ?? '#';

const covers = (o: ZoneObject, col: number, row: number): boolean => {
  const c = col - o.at[0], r = row - o.at[1];
  return c >= 0 && r >= 0 && c < (o.size?.[0] ?? 1) && r < (o.size?.[1] ?? 1);
};

/** 站著的人、擺著的東西會擋路；對手可以靠近，會走動的鎮民由場景處理 */
export const solid = (o: ZoneObject): boolean => o.kind === 'clue' || (o.kind === 'chest' && !o.buried) || (o.kind === 'npc' && !o.path);
/** 站著人或擺著東西的格子也不能穿過 */
export function isBlocked(zone: Zone, col: number, row: number): boolean {
  if (BLOCKED.has(tileAt(zone, col, row))) return true;
  return zone.objects.some((o) => solid(o) && covers(o, col, row));
}

/** 依故事是否解開，只留下這時候在場的物件（室內也一樣） */
export function present(zone: Zone, solved: boolean): Zone {
  const keep = (list: ZoneObject[]) => list.filter((o) => !o.when || (o.when === 'after') === solved);
  const objects = keep(zone.objects);
  // 換馬亭重現後，樹林與草地由實牆接手。只封住房子本身，門前仍可走。
  const relay = objects.find(o => o.id === 'relay-house' && o.kind === 'building');
  let rows = zone.rows;
  if (relay?.size) {
    const [x,y] = relay.at, [w,h] = relay.size;
    rows = rows.map((row,r) => r < y || r >= y+h ? row : row.slice(0,x)+'H'.repeat(w)+row.slice(x+w));
  }
  return { ...zone, rows, objects, rooms: zone.rooms?.map((r) => ({ ...r, objects: keep(r.objects) })) };
}

/** 地區與所有房間裡的物件 */
export const objectsOf = (zone: Zone): ZoneObject[] => [...zone.objects, ...(zone.rooms ?? []).flatMap((r) => r.objects)];

// ── 門與出口 ─────────────────────────────────────────

/** 走近時會出現按鈕的通道；x、y 是感應點 */
export interface Gate { kind: 'gate'; id: string; label: string; to: 'room' | 'town' | 'kingdom' | 'zone'; /** 通往哪一張圖 */ zone?: string; /** 開在地圖邊上，要真的走到邊 */ edge?: true; x: number; y: number; dir: 'north' | 'south' | 'east' | 'west' }

/** 把房間當成一張小地圖，碰撞與移動沿用同一套規則 */
export function roomZone(zone: Zone, id: string): Zone {
  const room = zone.rooms?.find((r) => r.id === id);
  if (!room) throw new Error(`${zone.id} 沒有房間 ${id}`);
  return { ...zone, name: room.name, rows: room.rows, spawn: room.spawn, objects: room.objects, rooms: undefined, exits: undefined };
}

/** 建築門外的那一格；從房間出來，或在室內關閉遊戲後重開，都站在這裡 */
export function doorstep(zone: Zone, room: string): [number, number] {
  const door = zone.objects.find((o) => o.door?.to === room)?.door;
  return door ? [door.at[0], door.at[1] + 1] : zone.spawn;
}

const EDGE = { north: [0.5, 0], south: [0.5, 1], west: [0, 0.5], east: [1, 0.5] } as const;

const rim = (zone: Zone, e: { at: readonly number[] }) => e.at[0] === 0 || e.at[1] === 0 || e.at[0] === zone.rows[0]!.length - 1 || e.at[1] === zone.rows.length - 1;
/** 這張圖（或這間房）的所有通道 */
export function gatesOf(zone: Zone, room: string | null): Gate[] {
  if (room) {
    const [c, r] = zone.rooms!.find((e) => e.id === room)!.door;
    return [{ kind: 'gate', id: room, label: '走出門外', to: 'town', x: (c + 0.5) * TILE, y: (r + 0.7) * TILE, dir: 'south' }];
  }
  return [
    ...zone.objects.flatMap((o): Gate[] => (o.door
      ? [{ kind: 'gate', id: o.door.to, label: o.door.label ?? `走進${o.name}`, to: 'room', x: (o.door.at[0] + 0.5) * TILE, y: (o.door.at[1] + 1) * TILE, dir: 'north' }] : [])),
    ...(zone.exits ?? []).map((e, i): Gate => ({ kind: 'gate', id: `exit-${i}`, label: e.label, ...(e.to ? { to: 'zone', zone: e.to } : { to: 'kingdom' }), ...(rim(zone, e) ? { edge: true } : {}), x: (e.at[0] + EDGE[e.dir][0]) * TILE, y: (e.at[1] + EDGE[e.dir][1]) * TILE, dir: e.dir })),
  ];
}

/** 從隔壁那張圖走過來，站在哪裡：對面那個出口往裡面一格多，才不會一到就又碰到出口。沒有路接回去就是 null */
export function arrival(zone: Zone, from: string): [number, number] | null {
  const back = zone.exits?.find((e) => e.to === from);
  if (!back) return null;
  const [dx, dy] = { north: [0, 1], south: [0, -1], west: [1, 0], east: [-1, 0] }[back.dir] as [number, number];
  return [(back.at[0] + 0.5 + dx) * TILE, (back.at[1] + 0.5 + dy) * TILE];
}

/** 站在這裡碰不碰得到這個通道。邊緣出口要真的走到邊上，免得一進地圖就冒出按鈕 */
export function atGate(g: Gate, x: number, y: number): boolean {
  const dx = Math.abs(x - g.x), dy = Math.abs(y - g.y);
  if (!g.edge) return Math.hypot(dx, dy) < 34;
  return g.dir === 'north' || g.dir === 'south' ? dy < 22 && dx < TILE : dx < 22 && dy < TILE;
}

/** 帶路到通道：先走到哪一格，再走到哪一點。邊緣出口的感應點壓在地圖邊上，只站在格子中央碰不到 */
export function approach(zone: Zone, g: Gate): { tile: [number, number]; end: [number, number] } {
  const inside = (v: number, n: number, pad: number) => Math.min(Math.max(v, pad), n * TILE - pad), W = zone.rows[0]!.length, H = zone.rows.length;
  const end: [number, number] = [inside(g.x, W, 12), inside(g.y, H, 12)];
  return { tile: [Math.floor(end[0] / TILE), Math.floor(end[1] / TILE)], end };
}

/** 幾像素以內算手邊 */
const REACH = 54;
/**
 * 站在這裡，按鈕該給誰。at 給會走動的人目前的位置；skip 是看不到或已安撫的物件；
 * seen 是剛剛站在這裡看過的，排到手邊還沒看過的後面；都看過了就照原本的遠近。只排先後，不改每件東西幾步內碰得到；門和任務目標不受影響。
 */
export function nearest(objects: readonly ZoneObject[], gates: readonly Gate[], x: number, y: number, targets: ReadonlySet<string>, skip: (o: ZoneObject) => boolean = () => false, at: (o: ZoneObject) => { x: number; y: number } | undefined = () => undefined, seen: (o: ZoneObject) => boolean = () => false): ZoneObject | Gate | null {
  let best: ZoneObject | Gate | null = null, bestD = Infinity, goal: ZoneObject | null = null, goalD = 60, door: Gate | null = null, doorD = 0;
  for (const g of gates) if (atGate(g, x, y)) { door = g; doorD = Math.hypot(x - g.x, y - g.y); best = g; bestD = g.edge ? 0 : doorD - 20; }
  for (const o of objects) {
    if (skip(o)) continue;
    const p = at(o), [w, h] = o.size ?? [1, 1];
    const l = p ? p.x : o.at[0] * TILE + (o.size ? 0 : TILE / 2), t = p ? p.y : o.at[1] * TILE + (o.size ? 0 : TILE / 2);
    const r = o.size ? l + w * TILE : l, b = o.size ? t + h * TILE : t;
    let d = Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - b));
    if (o.kind === 'building') d += 14;
    if (o.kind === 'npc') d -= 18; // 人站在桌邊時，先和人說話
    // 目標在手邊就先給目標，不會被旁邊的桌椅搶走
    if (targets.has(o.id) && d < goalD) { goal = o; goalD = d; }
    if (d >= REACH) continue;
    if (seen(o)) d += REACH;
    if (d < bestD) { best = o; bestD = d; }
  }
  // 門與目標都在手邊：目標就是這扇門，先演劇情；否則看誰近，免得擋住進出
  if (door && goal && goal.door?.to !== door.id && doorD <= goalD) return best;
  return goal ?? best;
}

/** 地面材質：四周沒有草的路是石板大廳，緊鄰建築門前的路鋪卵石，其餘是泥路 */
export type Ground = 'grass' | 'dirt' | 'cobble' | 'flag' | 'water' | 'rock';
export function groundAt(zone: Zone, col: number, row: number): Ground {
  // 地圖外沿用最靠邊的那一格，道路與樹林才會一路延伸出去
  const at = (c: number, r: number) => tileAt(zone, Math.min(Math.max(c, 0), zone.rows[0]!.length - 1), Math.min(Math.max(r, 0), zone.rows.length - 1));
  const t = at(col, row);
  if (t === '#') return 'rock';
  if (t === '~' || t === 'B') return 'water';
  if (t === ':') return 'flag';
  if (t !== '=' && t !== 'H') return 'grass';
  let green = false;
  for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) if ('.T'.includes(at(col + c, row + r))) green = true;
  if (!green) return 'flag';
  if (t === 'H') return 'grass';
  return at(col, row - 1) === 'H' ? 'cobble' : 'dirt';
}

function hit(zone: Zone, x: number, y: number, half = 11): boolean {
  const left = Math.floor((x - half) / TILE), right = Math.floor((x + half) / TILE);
  const top = Math.floor((y - half / 2) / TILE), bottom = Math.floor((y + half / 2) / TILE);
  return isBlocked(zone, left, top) || isBlocked(zone, right, top)
    || isBlocked(zone, left, bottom) || isBlocked(zone, right, bottom);
}

/** 以腳下的小矩形判定；兩軸分開處理，貼牆時能滑行 */
export function step(zone: Zone, x: number, y: number, dx: number, dy: number, half = 11): { x: number; y: number } {
  const nx = hit(zone, x + dx, y, half) ? x : x + dx;
  return { x: nx, y: hit(zone, nx, y + dy, half) ? y : y + dy };
}

type Point = [number, number];
const center = ([c, r]: Point): Point => [(c + 0.5) * TILE, (r + 0.5) * TILE];

/** 廣度優先走四個方向，不抄過牆角。找到最近的目標就停，沒指定則走遍全區。 */
function search(zone: Zone, start: Point, goals?: Set<string>) {
  const queue: Point[] = [];
  const previous = new Map<string, Point | null>();
  // 擺著東西的格子先記好，走一遍地圖才不必每一格都把所有物件問一次
  const taken = new Set<string>();
  for (const o of zone.objects) if (solid(o)) for (let r = 0; r < (o.size?.[1] ?? 1); r++) for (let c = 0; c < (o.size?.[0] ?? 1); c++) taken.add(`${o.at[0] + c},${o.at[1] + r}`);
  const visit = (at: Point, from: Point | null) => {
    const key = `${at[0]},${at[1]}`;
    if (previous.has(key) || BLOCKED.has(tileAt(zone, at[0], at[1])) || taken.has(key)) return;
    previous.set(key, from);
    queue.push(at);
  };
  visit(start, null);
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i]!, [c, r] = at;
    if (goals?.has(at.join())) return { previous, queue, end: at };
    visit([c, r - 1], at);
    visit([c + 1, r], at);
    visit([c, r + 1], at);
    visit([c - 1, r], at);
  }
  return { previous, queue, end: null };
}

/** 從起點走得到的所有格子 */
export function reachable(zone: Zone): Set<string> {
  return new Set(search(zone, zone.spawn).previous.keys());
}

/** 讀檔或支線換景後，若腳下多了障礙或成了孤島，退到最近且能走回入口的格心。 */
export function safePosition(zone: Zone, at?: readonly [number, number] | null): Point {
  if (!at) return center(zone.spawn);
  const [x, y] = at, { previous, queue } = search(zone, zone.spawn);
  if (previous.has([Math.floor(x / TILE), Math.floor(y / TILE)].join()) && !hit(zone, x, y)) return [x, y];
  let closest = center(zone.spawn), distance = Infinity;
  for (const tile of queue) {
    const p = center(tile), d = Math.hypot(p[0] - x, p[1] - y);
    if (d < distance) { closest = p; distance = d; }
  }
  return closest;
}

/** 起點為像素，目標為可互動的格座標。依序走到每個格心（含起點），無路回傳空陣列。 */
export function routeTo(zone: Zone, x: number, y: number, goals: readonly Point[]): Point[] {
  if (!goals.length) return [];
  const { previous, end } = search(zone, [Math.floor(x / TILE), Math.floor(y / TILE)], new Set(goals.map(p => p.join())));
  const route: Point[] = [];
  for (let at = end; at; at = previous.get(at.join()) ?? null) route.push(center(at));
  return route.reverse();
}

/** 物件四周可以站著互動的格子 */
export function standTiles(o: Zone['objects'][number]): [number, number][] {
  const [w, h] = o.size ?? [1, 1];
  const out: [number, number][] = [];
  for (let c = 0; c < w; c++) out.push([o.at[0] + c, o.at[1] - 1], [o.at[0] + c, o.at[1] + h]);
  for (let r = 0; r < h; r++) out.push([o.at[0] - 1, o.at[1] + r], [o.at[0] + w, o.at[1] + r]);
  return out;
}

// ── 大地圖 ───────────────────────────────────────────

/** 各地形的行走速度倍率；0 為不可走 */
const PACE: Record<string, number> = { '=': 1.5, b: 1.5, '.': 1, t: 0.6 };

export const terrainAt = (g: Terrain, x: number, y: number): string => g.terrain[Math.floor(y / g.cell)]?.[Math.floor(x / g.cell)] ?? '~';
export const paceAt = (g: Terrain, x: number, y: number): number => PACE[terrainAt(g, x, y)] ?? 0;

/** 大地圖移動：依腳下地形調整速度，貼著山崖或海岸時能滑行 */
export function travel(g: Terrain, x: number, y: number, dx: number, dy: number): { x: number; y: number } {
  const pace = paceAt(g, x, y) || 1;
  const nx = paceAt(g, x + dx * pace, y) ? x + dx * pace : x;
  return { x: nx, y: paceAt(g, nx, y + dy * pace) ? y + dy * pace : y };
}

/** 兩地直線距離（公里）與八方位，供地理任務與旅程紀錄使用 */
export function bearing(geo: Kingdom['geo'], from: readonly [number, number], to: readonly [number, number]): { km: number; dir: string } {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const names = ['東', '東南', '南', '西南', '西', '西北', '北', '東北'];
  return { km: Math.round(Math.hypot(dx, dy) * geo.kmPerUnit), dir: names[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]! };
}

/** 經緯度（度）；北緯、東經為正 */
export function latLon(k: Pick<Kingdom, 'geo' | 'center'>, at: readonly [number, number]): { lat: number; lon: number } {
  return {
    lat: k.geo.centerLat + (k.center.at[1] - at[1]) / k.geo.latHalf / 2,
    lon: (at[0] - k.center.at[0]) / k.geo.lonHalf / 2,
  };
}
