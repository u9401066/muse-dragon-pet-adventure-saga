/** 現在該做什麼：目標、標記、線索與下一站。只從存檔推算，不碰畫面 */
import type { Zone, ZoneObject } from '../content/schema.ts';
import { objectsOf, present } from '../engine/map.ts';
import { activeTraces, leaveTraces, shareOf, stageOf } from '../engine/trace.ts';
import { questZones } from '../content/catalog.ts';
import { actOf, beatOf, dress, nextStop, onOffer, partsDone, stateOf, trackedOf } from '../engine/quest.ts';
import type { SaveData } from '../save/types.ts';
import { journey, quests, traceFiles, zoneById } from './content.ts';
import type { Pin } from './world/ZoneScene.ts';

type Progress = SaveData['progress'];
/** 這個地區現在該擺出來的東西：主線解開前後不同，支線也會添上人和物件 */
export const viewOf = (z: Zone, p: Progress): Zone => {
  const offer = onOffer(quests, p), goal = z.beats[p.story[z.story]?.beat ?? 0];
  const busy = new Set([...(goal ? [goal.object] : []), ...offer.filter((q) => q.zone === z.id && stateOf(q, p) !== 'done').flatMap((q) => { const b = beatOf(q, p); return b ? [b.object] : []; })]);
  return leaveTraces(dress(present(z, !!p.story[z.story]?.ending), offer, p), townOf(z, p)?.traces ?? [], busy);
};
const TOWN_QUESTS = questZones.map((q) => ({ questId: q.id, zone: q.zone }));
const SAW = (id: string) => `saw:${id}`;
/** 還沒走近看過的痕跡，依擺著它的物件分 */
export const freshIn = (shown: Zone, p: Progress): string[] => objectsOf(shown).filter((o) => tracesAt(o).some((id) => !p.flags.includes(SAW(id)))).map((o) => o.id);
/** 這個物件身上的痕跡 */
export const tracesAt = (o: ZoneObject): string[] => [...(o.id.startsWith('tr-') ? [o.id] : []), ...(o.changed ? [`${o.id}~${o.sprite}`] : []), ...(o.left ?? []).map((t) => t.id)];
export const sawFlags = (o: ZoneObject, p: Progress): string[] => tracesAt(o).map(SAW).filter((f) => !p.flags.includes(f));
/** 這個地方現在第幾階、留下了哪些痕跡；還沒下載或還沒寫的是 undefined */
export const townOf = (z: Zone, p: Progress) => {
  const file = traceFiles.find((t) => t.zone === z.id);
  if (!file) return undefined;
  const stage = stageOf(file, shareOf(z, TOWN_QUESTS, p));
  return { stage, text: file.stages[stage]!.text, traces: activeTraces(file, p, stage) };
};
export const completedOf = (p: Progress) => Object.keys(p.story).filter((id) => p.story[id]?.ending);

export function aimsOf(save: SaveData, zone: Zone) {
  const { progress: p, player: { grade } } = save;
  const told = p.story[zone.story] ?? { beat: 0, at: null, ending: null }, goal = zone.beats[told.beat];
  // 第一幕走完之後，接著演的那一幕
  const act2 = goal ? undefined : actOf(quests, zone.id, p), scene = act2 && beatOf(act2, p);
  const local = onOffer(quests, p).filter((q) => q.zone === zone.id).map((q) => ({ q, state: stateOf(q, p), beat: beatOf(q, p) }));
  /** 還埋在地下的目標不標出來，讓幼龍去聞 */
  const hidden = (id: string) => !p.opened.includes(`${zone.id}/${id}`) && objectsOf(viewOf(zone, p)).some((e) => e.id === id && e.buried);
  const pins: Pin[] = [
    ...(goal ? [{ id: goal.object, kind: 'main' as const, shy: !!goal.trail || hidden(goal.object) }] : []),
    ...local.flatMap(({ q, state, beat }): Pin[] => (beat && (state === 'taken' || state === 'open')
      ? [{ id: beat.object, kind: q.thread === 'main' ? 'main' : state, shy: (state === 'taken' || q.thread === 'main') && (!!beat.trail || hidden(beat.object)) }] : []))];
  const following = trackedOf(quests, p), followed = following?.zone === zone.id ? beatOf(following, p) : undefined;
  /** 正在循的線索：跟著的任務優先 */
  const trail = followed?.trail ?? goal?.trail ?? scene?.trail ?? local.find((l) => l.state === 'taken' && l.beat?.trail)?.beat?.trail ?? null;
  /** 上方說的、「帶路」走的是同一件事：跟著的支線最優先，再來是主線、已接下的支線 */
  const aim = followed ?? goal ?? scene ?? local.find((l) => l.state === 'taken')?.beat;
  const heading = following ? zoneById(following.zone) : nextStop(journey(grade), quests, p, grade);
  const waiting = local.filter((l) => l.state === 'open').length, parts = partsDone(journey(grade), quests, p, grade);
  return {
    goal, pins, trail, following, aim, heading, restored: told.ending !== null,
    guide: aim && !aim.trail && !hidden(aim.object) ? aim.object : undefined,
    /** 這裡沒有要做的事時，說清楚下一站 */
    onward: following ? `〈${following.title}〉還在${zoneById(following.zone).name}等你` : heading && heading.id !== zone.id ? `接下來去${heading.name}，按「離開」上路` : waiting ? `還有 ${waiting} 個人想找你幫忙` : '可以四處走走，或回到大地圖',
    /** 走完的最後一部，以及還沒看過的結尾頁 */
    ended: parts.at(-1), unread: parts.find((x) => !p.flags.includes(x.flag)),
  };
}
export type Aims = ReturnType<typeof aimsOf>;
/** 大地圖上往哪走 */
export const wayTo = (a: Aims, dir: string | undefined) => a.heading && `往${dir ?? '北'}方走，${a.following ? `回${a.heading.name}找${a.following.giver}` : `找到${a.heading.name}`}`;
