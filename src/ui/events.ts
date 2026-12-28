/** 事件回顧：做完的事在哪裡、結果怎樣、當時選了什麼（docs/quest-board.md）。只從存檔推算，不碰畫面 */
import { questZones } from '../content/catalog.ts';
import type { Zone } from '../content/schema.ts';
import { shutOn } from '../engine/closing.ts';
import { closedTo, nextStop, sealed, tooEarly, unfinished, volumeOf } from '../engine/quest.ts';
import { retell } from '../engine/retell.ts';
import type { SaveData } from '../save/types.ts';
import { acts, foeById, inMist, journey, quests, scriptOf, towns, zones } from './content.ts';
import { VOLUME } from './saga.ts';

type Progress = SaveData['progress'];
export interface Count { done: number; all: number }
const placeOf = new Map([...questZones.map((q) => [q.id, q.zone] as const), ...towns.map((z) => [z.story, z.id] as const)]);
const SIDE = questZones.filter((q) => !q.title);
const count = (ids: readonly string[], p: Progress): Count => ({ done: ids.filter((id) => p.story[id]?.ending).length, all: ids.length });
/** 這個地方的主線，只算到現在這一卷：後面幾卷還會回來的，先不說 */
const actsAt = (zone: string, volume: number, only = false) => acts.filter((a) => placeOf.get(a.id) === zone && (only ? a.volume === volume : a.volume <= volume)).map((a) => a.id);

/** 主線走到哪裡：這一卷的每一個地方各走了幾幕。數目全部看目錄，不看下載了沒有 */
export interface Stop extends Count { id: string; name: string; state: 'done' | 'now' | 'ahead'; /** 還沒走的那一幕是第幾幕 */ next: number; why: string }
const whyShut = (z: Zone, p: Progress): string => (!closedTo(z, p) ? '' : !tooEarly(z, p) ? '還要先去別的地方' : z.term === 'summer' ? '夏天才走得到' : '雪融化了才走得到');
export function sagaOf(save: SaveData) {
  const { progress: p, player: { grade } } = save, route = journey(grade), volume = volumeOf(route, grade), here = shutOn(p) ? undefined : nextStop(route, quests, p, grade)?.id;
  const stops = route.flatMap((z): Stop[] => {
    const ids = actsAt(z.id, volume, true);
    if (!ids.length || inMist(z, p) || (sealed(z, p) && z.grade !== volume)) return [];
    const c = count(ids, p), begun = ids.some((id) => p.story[id]);
    return [{ ...c, id: z.id, name: z.name, state: c.done === c.all || (begun && !unfinished(z, quests, p, zones)) ? 'done' : begun || z.id === here ? 'now' : 'ahead', next: ids.findIndex((id) => !p.story[id]?.ending) + 1, why: whyShut(z, p) }];
  });
  return { volume, title: VOLUME[volume]!, stops, done: stops.reduce((n, s) => n + s.done, 0), all: stops.reduce((n, s) => n + s.all, 0), last: acts.filter((a) => p.story[a.id]?.ending).at(-1) };
}

export interface Pick { ask: string; said: string }
export interface Event { id: string; main: boolean; /** 走到哪個結果 */ result: string; /** 手札日記：發生了什麼 */ entry: string; picks: Pick[]; /** 替誰喚回了名字 */ foes: string[] }
/** 做完的一件事。改版以前的存檔可能沒有記下選了什麼，那就不列 */
export function eventOf(id: string, p: Progress): Event | undefined {
  const s = p.story[id], main = acts.some((a) => a.id === id);
  if (!s?.ending) return undefined;
  const script = scriptOf(id), end = Object.values(script.nodes).find((n) => n.type === 'ending' && n.endingId === s.ending), told = retell(script, s);
  // 同一個問題想了不只一次，只留最後說的那一句
  const picks = new Map<string, Pick>();
  for (const t of told) if (t.node.type === 'choice' && t.chosen) picks.set(t.id, { ask: t.node.prompt, said: t.chosen });
  return { id, main, result: end?.type === 'ending' ? end.title : '', entry: end?.type === 'ending' ? end.entry : '', picks: [...picks.values()], foes: [...new Set(told.flatMap((t) => (t.node.type === 'battle' ? [foeById(t.node.foe).name] : [])))] };
}

/** 做完的事，一個地方一疊。主線照幕次，委託照做完的先後 */
export interface Pile { zone: string; name: string; main: Count; side: Count; acts: { id: string; /** 這個地方的第幾幕 */ n: number }[]; errands: string[] }
export function pilesOf(save: SaveData): Pile[] {
  const { progress: p, player: { grade } } = save, volume = volumeOf(journey(grade), grade), ended = Object.keys(p.story).filter((id) => p.story[id]?.ending);
  return zones.flatMap((z) => {
    const seen = actsAt(z.id, 7).map((id, i) => ({ id, n: i + 1 })).filter((a) => p.story[a.id]?.ending), errands = ended.filter((id) => SIDE.some((q) => q.id === id && q.zone === z.id));
    if (!seen.length && !errands.length) return [];
    return [{ zone: z.id, name: z.name, main: { done: seen.length, all: Math.max(seen.length, actsAt(z.id, volume).length) }, side: count(SIDE.filter((q) => q.zone === z.id).map((q) => q.id), p), acts: seen, errands }];
  });
}
