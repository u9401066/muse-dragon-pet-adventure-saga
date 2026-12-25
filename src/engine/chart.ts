/** 城鎮地圖、驛馬與「上次說到」的規則：純函式，不碰畫面（docs/small-map.md） */
import type { Quest, Terrain, Zone, ZoneObject } from '../content/schema.ts';
import type { SaveData } from '../save/types.ts';
import { gatesOf, TILE, terrainAt } from './map.ts';
import { closedTo, trackedOf } from './quest.ts';
import type { Told } from './retell.ts';

type Tile = readonly [number, number];
/** 站在一格上，看得清楚的範圍（格） */
export const SIGHT = 4.5;
/** 隔幾格記一點。看得到的範圍比它大，足跡之間不會留下空隙 */
const STRIDE = 2;

/** 走到新的一格：離記過的點夠遠才多記一點，沒有變就回傳 null */
export function trace(points: readonly Tile[], x: number, y: number): [number, number][] | null {
  const c = Math.floor(x / TILE), r = Math.floor(y / TILE);
  return points.some((p) => Math.hypot(p[0] - c, p[1] - r) < STRIDE) ? null : [...points.map(([a, b]): [number, number] => [a, b]), [c, r]];
}
export const charted = (points: readonly Tile[], c: number, r: number): boolean => points.some((p) => Math.hypot(p[0] - c, p[1] - r) <= SIGHT);

/** 城鎮地圖上可以點的地方。c、r 是格座標，可以有小數 */
export interface Landmark { id: string; name: string; kind: 'npc' | 'building' | 'exit'; c: number; r: number }
/** 只列走過、看得到的人、房屋與出口；箱子和線索要自己去找 */
export function landmarks(zone: Zone, points: readonly Tile[]): Landmark[] {
  const mid = (o: ZoneObject) => [o.at[0] + (o.size?.[0] ?? 1) / 2, o.at[1] + (o.size?.[1] ?? 1) / 2] as const;
  const things = zone.objects.filter((o) => o.kind === 'npc' || (o.kind === 'building' && (o.door || o.talk))).map((o): Landmark => { const [c, r] = mid(o); return { id: o.id, name: o.name, kind: o.kind as 'npc' | 'building', c, r }; });
  const exits = gatesOf(zone, null).filter((g) => g.to === 'kingdom').map((g): Landmark => ({ id: g.id, name: g.label, kind: 'exit', c: g.x / TILE, r: g.y / TILE }));
  return [...things, ...exits].filter((l) => charted(points, Math.floor(l.c), Math.floor(l.r)));
}
/** 目標在地圖上的位置；在屋裡就標在門口 */
export function spotOn(zone: Zone, id: string): [number, number] | null {
  const o = zone.objects.find((e) => e.id === id);
  if (o) return [o.at[0] + (o.size?.[0] ?? 1) / 2, o.at[1] + (o.size?.[1] ?? 1) / 2];
  const room = zone.rooms?.find((r) => r.objects.some((e) => e.id === id)), door = zone.objects.find((e) => room && e.door?.to === room.id)?.door;
  return door ? [door.at[0] + 0.5, door.at[1] + 0.5] : null;
}

// ── 驛馬 ─────────────────────────────────────────────

/** 去過的地方：記過足跡，或那裡的故事已經開始（更新前的存檔沒有足跡） */
export const visited = (z: Zone, p: SaveData['progress']): boolean => !!p.explored[z.id]?.length || !!p.story[z.story];
/** 驛馬只走大道：要站在路上、橋上，或城鎮旁邊才叫得到 */
export const onRoad = (g: Terrain, at: Tile, stops: readonly Tile[]): boolean =>
  '=b'.includes(terrainAt(g, at[0], at[1])) || stops.some((s) => Math.hypot(s[0] - at[0], s[1] - at[1]) < 46);
export type Ride = 'ok' | 'here' | 'unknown' | 'closed' | 'wild';
export function rideTo(z: Zone, here: string | null, road: boolean, p: SaveData['progress']): Ride {
  if (closedTo(z, p)) return 'closed';
  if (z.id === here) return 'here';
  if (!visited(z, p)) return 'unknown';
  return road ? 'ok' : 'wild';
}

// ── 上次說到 ──────────────────────────────────────────

/** 隔這麼久再打開，才提醒故事走到哪裡 */
export const AWAY_HOURS = 6;
export const beenAway = (updatedAt: string, now: Date): boolean => now.getTime() - Date.parse(updatedAt) >= AWAY_HOURS * 3_600_000;

const latest = <T,>(list: readonly T[], ok: (x: T) => boolean): T | undefined => [...list].reverse().find(ok);
/** 最近在讀的是哪一份劇本：讀到一半的、正在跟著的，最後才是最近寫完的 */
export function lastRead(quests: readonly Quest[], p: SaveData['progress']): string | undefined {
  const ids = Object.keys(p.story), begun = (id: string) => { const s = p.story[id]!; return !s.ending && (s.beat > 0 || !!s.at); };
  return latest(ids, (id) => begun(id) && !!p.story[id]!.at) ?? trackedOf(quests, p)?.questId ?? latest(ids, (id) => !!p.story[id]!.ending) ?? latest(ids, begun);
}
/** 最後聽到的一句話。太長的旁白只取前兩句 */
export function lastWords(told: readonly Told[]): { who: string | null; text: string } | null {
  const n = latest(told, (t) => t.node.type === 'line' || t.node.type === 'narration')?.node;
  if (!n || (n.type !== 'line' && n.type !== 'narration')) return null;
  const text = n.text.replaceAll('\n', '');
  return { who: n.type === 'line' ? n.speaker : null, text: text.length <= 60 ? text : (text.match(/[^。！？]*[。！？][」』]?/g)?.slice(0, 2).join('') || text) };
}
