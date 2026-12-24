/** 地區地圖規則：碰撞、移動、可達性（純函式，不依賴 Phaser） */
import type { Kingdom, Terrain, Zone } from '../content/schema.ts';

export const TILE = 48;
const BLOCKED = new Set(['#', 'T', '~', 'H']);

export const tileAt = (zone: Zone, col: number, row: number): string => zone.rows[row]?.[col] ?? '#';

/** 站著人或石頭的格子也不能穿過；對手可以靠近 */
export function isBlocked(zone: Zone, col: number, row: number): boolean {
  if (BLOCKED.has(tileAt(zone, col, row))) return true;
  return zone.objects.some((o) => (o.kind === 'npc' || o.kind === 'clue' || o.kind === 'chest') && o.at[0] === col && o.at[1] === row);
}

/** 依故事是否解開，只留下這時候在場的物件 */
export const present = (zone: Zone, solved: boolean): Zone =>
  ({ ...zone, objects: zone.objects.filter((o) => !o.when || (o.when === 'after') === solved) });

/** 以腳下的小矩形判定；兩軸分開處理，貼牆時能滑行 */
export function step(zone: Zone, x: number, y: number, dx: number, dy: number, half = 11): { x: number; y: number } {
  const hit = (px: number, py: number) =>
    [[-half, -half / 2], [half, -half / 2], [-half, half / 2], [half, half / 2]].some(([ox, oy]) =>
      isBlocked(zone, Math.floor((px + ox!) / TILE), Math.floor((py + oy!) / TILE)));
  const nx = hit(x + dx, y) ? x : x + dx;
  return { x: nx, y: hit(nx, y + dy) ? y : y + dy };
}

/** 從起點走得到的所有格子 */
export function reachable(zone: Zone): Set<string> {
  const seen = new Set<string>();
  const queue: [number, number][] = [zone.spawn];
  while (queue.length > 0) {
    const [c, r] = queue.pop()!;
    const key = `${c},${r}`;
    if (seen.has(key) || isBlocked(zone, c, r)) continue;
    seen.add(key);
    queue.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  return seen;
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
