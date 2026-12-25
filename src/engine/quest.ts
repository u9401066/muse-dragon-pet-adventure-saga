/** 支線與劇情旗標：純函式，不碰畫面（docs/story-format.md） */
import type { Quest, StoryNode, Zone, ZoneObject } from '../content/schema.ts';
import type { SaveData } from '../save/types.ts';

type Progress = Pick<SaveData['progress'], 'flags' | 'story' | 'seen' | 'wrongBook'>;

/** 劇情旗標，或「done:<id>」「done:<id>:<結局>」 */
export function has(p: Pick<Progress, 'flags' | 'story'>, flag: string): boolean {
  if (!flag.startsWith('done:')) return p.flags.includes(flag);
  const [, id, ending] = flag.split(':'), got = p.story[id!]?.ending;
  return !!got && (!ending || got === ending);
}

export type QuestState = 'hidden' | 'open' | 'taken' | 'done';
/** open：可以接下，手札還沒有記；taken：走過第一段 */
export function stateOf(q: Quest, p: Progress): QuestState {
  const s = p.story[q.questId];
  if (s?.ending) return 'done';
  if (s && (s.beat > 0 || s.at)) return 'taken';
  return (q.needs ?? []).every((f) => has(p, f)) ? 'open' : 'hidden';
}
export const beatOf = (q: Quest, p: Progress) => q.beats[p.story[q.questId]?.beat ?? 0];

/** 一個地方同時進行（等人接或已接下）的支線上限。再多，孩子就不知道該先找誰 */
export const AT_ONCE = 4;
/** 前面排了幾件事：淺的先出現，後來才開放的不會把先出現的擠掉 */
const depthOf = (q: Quest, all: ReadonlyMap<string, Quest>): number =>
  Math.max(0, ...(q.needs ?? []).map((f) => { const from = all.get(f.split(':')[1] ?? ''); return 1 + (from ? depthOf(from, all) : 0); }));
/**
 * 現在看得到的任務。主線、已接下與做完的都在；還沒接的支線，每個地方補到 AT_ONCE 條為止，
 * 而且同一個人身上一次只有一件事。做完一條，下一條才出現。
 */
export function onOffer(quests: readonly Quest[], p: Progress): Quest[] {
  const all = new Map(quests.map((q) => [q.questId, q])), state = new Map(quests.map((q) => [q, stateOf(q, p)])), kept = new Set(quests.filter((q) => q.thread === 'main' || state.get(q) !== 'open'));
  const count = new Map<string, number>(), busy = new Set<string>();
  const take = (q: Quest) => { kept.add(q); count.set(q.zone, (count.get(q.zone) ?? 0) + 1); busy.add(`${q.zone}/${q.beats[0]!.object}`); };
  const side = quests.filter((q) => q.thread !== 'main');
  side.filter((q) => state.get(q) === 'taken').forEach(take);
  for (const { q } of side.filter((q) => state.get(q) === 'open').map((q) => ({ q, depth: depthOf(q, all) })).sort((a, b) => a.depth - b.depth))
    if ((count.get(q.zone) ?? 0) < AT_ONCE && !busy.has(`${q.zone}/${q.beats[0]!.object}`)) take(q);
  return quests.filter((q) => kept.has(q));
}

/** 這個地方接下來的一幕主線 */
export const actOf = (quests: readonly Quest[], zone: string, p: Progress): Quest | undefined =>
  quests.filter((q) => q.thread === 'main' && q.zone === zone && ['open', 'taken'].includes(stateOf(q, p))).sort((a, b) => a.act! - b.act!)[0];

/** 碰到這個物件時該說的事：主線最優先，再來是已接下的支線 */
export function questAt(quests: readonly Quest[], zone: string, object: string, p: Progress): Quest | undefined {
  const here = quests.filter((q) => q.zone === zone && beatOf(q, p)?.object === object), main = here.find((q) => q.thread === 'main' && ['open', 'taken'].includes(stateOf(q, p)));
  if (main) return main;
  return here.find((q) => stateOf(q, p) === 'taken') ?? here.find((q) => stateOf(q, p) === 'open');
}

/** 把支線的物件擺進地區。還沒出現的支線不擺 */
export function dress(zone: Zone, quests: readonly Quest[], p: Progress): Zone {
  const town: ZoneObject[] = [], rooms = new Map<string, ZoneObject[]>();
  for (const q of quests) {
    const state = stateOf(q, p);
    if (q.zone !== zone.id || state === 'hidden') continue;
    for (const { room, ...o } of q.adds ?? []) {
      if (o.when && (o.when === 'after') !== (state === 'done')) continue;
      const { when: _, ...plain } = o;
      if (room) rooms.set(room, [...(rooms.get(room) ?? []), plain]); else town.push(plain);
    }
  }
  return { ...zone, objects: [...zone.objects, ...town], rooms: zone.rooms?.map((r) => ({ ...r, objects: [...r.objects, ...(rooms.get(r.id) ?? [])] })) };
}

/** 完成支線之後，這個人改說什麼；後完成的蓋過先完成的 */
export const changedTalk = (quests: readonly Quest[], zone: string, object: string, p: Progress): string[] | undefined =>
  quests.filter((q) => q.zone === zone && stateOf(q, p) === 'done').flatMap((q) => {
    // 指定結局的優先，沒有才用共用版
    const mine = q.changes.filter((c) => c.object === object), got = p.story[q.questId]!.ending;
    return mine.find((c) => c.ending === got) ?? mine.find((c) => !c.ending) ?? [];
  }).at(-1)?.talk;

type Passage = Extract<StoryNode, { type: 'passage' }>;
/** 證物：每一題都答過的殘卷 */
export const evidenceOf = (scripts: readonly { nodes: Record<string, StoryNode> }[], p: Progress): Passage[] =>
  scripts.flatMap((s) => Object.values(s.nodes)).filter((n): n is Passage => n.type === 'passage' && n.questions.every((q) => p.seen[q.id] !== undefined || p.wrongBook.includes(q.id)));
