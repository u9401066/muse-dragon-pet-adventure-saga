/**
 * 世界的痕跡：任務做完以後一直留在那裡、看得見的改變（docs/traces.md）。純函式，不碰畫面。
 * 存檔不必多記什麼：做完了哪些事，痕跡就在哪裡，舊存檔也會立刻看到。
 */
import type { Quest, Trace, TraceFile, Zone, ZoneObject } from '../content/schema.ts';
import type { SaveData } from '../save/types.ts';
import { has } from './quest.ts';

type Progress = Pick<SaveData['progress'], 'flags' | 'story'>;

/** 這個地方自己的事，做完了幾成（主線每一幕與支線各算一件） */
export function shareOf(zone: Pick<Zone, 'id' | 'story'>, quests: readonly Pick<Quest, 'questId' | 'zone'>[], p: Progress): number {
  const own = [zone.story, ...quests.filter((q) => q.zone === zone.id).map((q) => q.questId)];
  // 只有兩件事的小地方，正在做的那一件算半件，中間那一階才看得到
  const part = own.length < 3 ? own.filter((id) => p.story[id] && !p.story[id]!.ending && p.story[id]!.beat > 0).length / 2 : 0;
  return (own.filter((id) => p.story[id]?.ending).length + part) / own.length;
}
/** 全王國的主線走了幾成 */
export const kingdomShare = (main: readonly string[], p: Progress): number => main.filter((id) => p.story[id]?.ending).length / Math.max(1, main.length);
/** 第幾階：最後一個達到的門檻。第 0 階是還沒開始 */
export const stageOf = (file: Pick<TraceFile, 'stages'>, share: number): number => file.stages.reduce((n, s, i) => (share + 1e-9 >= s.share ? i : n), 0);

/** 現在該在場的痕跡，依事情做完的先後排 */
type Mark = Pick<Trace, 'from' | 'ending'>;
export function activeTraces<T extends Mark>(file: { traces: readonly T[] }, p: Progress, stage: number): T[] {
  const order = Object.keys(p.story), when = (t: Mark) => (t.from.startsWith('stage:') ? -1 : order.indexOf(t.from.slice(5)));
  return file.traces.filter((t) => (t.from.startsWith('stage:') ? stage >= Number(t.from.slice(6)) : has(p, t.ending ? `${t.from}:${t.ending}` : t.from))).sort((a, b) => when(a) - when(b));
}

/** 有自己的新圖就用新圖的代號；圖還沒交件時，畫面會退回 sprite（src/ui/world/props.ts） */
export const artOf = (t: Pick<Trace, 'art' | 'sprite'>): string => { const id = t.art && /^[a-z0-9-]+/.exec(t.art)?.[0]; return id ? `trace-${id}|${t.sprite ?? 'crate'}` : t.sprite ?? 'crate'; };
const cellsOf = (o: Pick<ZoneObject, 'at' | 'size'>): string[] => { const [w, h] = o.size ?? [1, 1]; return Array.from({ length: w * h }, (_, i) => `${o.at[0] + (i % w)},${o.at[1] + Math.floor(i / w)}`); };
const solid = (o: ZoneObject) => o.kind !== 'building' && !o.buried;

/**
 * 把痕跡擺進一個地方。任務永遠優先：格子已經有人或東西、正擋在門口、或那個人正要跟你說話，就先不擺。
 * busy 是進行中任務要找的物件。
 */
export function leaveTraces(zone: Zone, traces: readonly Trace[], busy: ReadonlySet<string> = new Set()): Zone {
  if (!traces.length) return zone;
  const place = (list: readonly ZoneObject[], mine: readonly Trace[], shut: ReadonlySet<string>): ZoneObject[] => {
    const out = list.map((o) => ({ ...o }));
    for (const t of mine) {
      if (t.on) { const host = out.find((o) => o.id === t.on); if (host) host.left = [...(host.left ?? []), t]; continue; }
      const old = t.replaces ? out.find((o) => o.id === t.replaces) : undefined;
      // 換掉的是疊在別的東西上的那一件（屋簷下的燕子窩）：留在原來的位置，換成新的
      const host = t.kind === 'swap' && !old ? out.find((o) => o.left?.some((l) => l.id === t.replaces)) : undefined;
      if (host) { host.left = host.left!.map((l) => (l.id === t.replaces ? { ...l, id: t.id, sprite: t.sprite ?? l.sprite, art: t.art, name: t.name ?? l.name, talk: t.talk ?? l.talk } : l)); continue; }
      if (t.kind === 'swap') { if (old) Object.assign(old, { ...(t.sprite ? { sprite: artOf(t) } : {}), ...(t.name ? { name: t.name } : {}), ...(t.wall ? { wall: t.wall } : {}), ...(t.talk && !busy.has(old.id) ? { talk: t.talk, later: undefined, changed: true } : {}) }); continue; }
      if (t.kind === 'move' && (!old || busy.has(old.id))) continue;
      const at = t.at!, cells = cellsOf({ at, size: t.size }), taken = new Set(out.filter((o) => o !== old && solid(o)).flatMap(cellsOf));
      if (cells.some((c) => taken.has(c) || shut.has(c))) continue;
      if (t.kind === 'move') { Object.assign(old!, { at, path: undefined, ...(t.talk ? { talk: t.talk, later: undefined, changed: true } : {}) }); continue; }
      if (t.kind === 'npc' && out.some((o) => o.name === t.name)) continue;
      out.push({ id: t.id, kind: t.kind === 'npc' ? 'npc' : 'clue', sprite: artOf(t), name: t.name!, at, ...(t.size ? { size: t.size } : {}), talk: t.talk! });
    }
    return out;
  };
  const doors = new Set([...zone.objects.flatMap((o) => (o.door ? [`${o.door.at[0]},${o.door.at[1] + 1}`] : [])), ...(zone.exits ?? []).map((e) => e.at.join(',')), zone.spawn.join(',')]);
  return {
    ...zone,
    objects: place(zone.objects, traces.filter((t) => !t.room), doors),
    rooms: zone.rooms?.map((r) => ({ ...r, objects: place(r.objects, traces.filter((t) => t.room === r.id), new Set([r.door.join(','), r.spawn.join(',')])) })),
  };
}
