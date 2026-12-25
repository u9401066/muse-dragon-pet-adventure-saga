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

/** 小站上輪到哪一則：還沒聽完、條件也到了的第一則。都聽完了是 null，就在這裡歇腳 */
export const nextTale = <T extends { id: string; needs?: readonly string[] | undefined }>(list: readonly T[], p: Pick<Progress, 'flags' | 'story'>): T | null =>
  list.find((t) => !p.story[t.id]?.ending && (t.needs ?? []).every((f) => has(p, f))) ?? null;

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
  // 同一層先取較早解鎖的任務。story 按結局完成順序寫入，和 changedTalk 相同。
  const order = new Map(Object.keys(p.story).map((id, i) => [id, i + 1]));
  const since = (q: Quest) => Math.max(0, ...(q.needs ?? []).map(f => order.get(f.split(':')[1] ?? '') ?? 0));
  for (const { q } of side.filter((q) => state.get(q) === 'open').map((q) => ({ q, depth: depthOf(q, all), start: since(q) })).sort((a, b) => a.depth - b.depth || a.start - b.start))
    if ((count.get(q.zone) ?? 0) < AT_ONCE && !busy.has(`${q.zone}/${q.beats[0]!.object}`)) take(q);
  return quests.filter((q) => kept.has(q));
}

/** 這個地方接下來的一幕主線 */
export const actOf = (quests: readonly Quest[], zone: string, p: Progress): Quest | undefined =>
  quests.filter((q) => q.thread === 'main' && q.zone === zone && ['open', 'taken'].includes(stateOf(q, p))).sort((a, b) => a.act! - b.act!)[0];

/** 路口還封著：春天的地方要看過第一部的結尾頁，夏天的地方要看過第二部的。已經走進去過的存檔照常 */
export const tooEarly = (z: Zone, p: Progress): boolean => !p.flags.includes(z.term === 'summer' ? 'part-two-read' : 'part-one-read');
export const closedTo = (z: Zone, p: Progress): boolean => !!z.closed && !p.story[z.story] && (tooEarly(z, p) || (!!z.after && !p.story[z.after]?.ending));
/** 這個地方還有主線沒走完 */
export const unfinished = (z: Zone, quests: readonly Quest[], p: Progress): boolean => !p.story[z.story]?.ending || !!actOf(quests, z.id, p);
/** 正在跟著走的支線：接下後自動跟著，做完或改走主線就放開 */
export const trackedOf = (quests: readonly Quest[], p: Progress & Pick<SaveData['progress'], 'tracked'>): Quest | undefined => quests.find((q) => q.questId === p.tracked && stateOf(q, p) === 'taken');
/** 接下來的主線在哪裡；route 依建議順序排好。太難的、還封著的不算 */
export const nextStop = (route: readonly Zone[], quests: readonly Quest[], p: Progress, grade: number): Zone | undefined => {
  // 序章是後來才加的：已經上路的舊存檔不必回頭補
  const home = route.find((z) => z.home), begun = Object.keys(p.story).some((id) => id !== home?.story);
  return route.find((z) => z.grade <= grade && !closedTo(z, p) && !(z.home && begun) && unfinished(z, quests, p));
};
/** 故事分部：第一部是上學期與寒假，第二部是下學期，第三部是暑假。旗標記住結尾頁看過了沒 */
export const PARTS = [{ id: 'one', terms: ['first', 'winter'], flag: 'part-one-read' }, { id: 'two', terms: ['second'], flag: 'part-two-read' }, { id: 'three', terms: ['summer'], flag: 'part-three-read' }] as const;
export type Part = (typeof PARTS)[number];
/** 自己程度的主線走完了哪幾部。前一部沒走完，後一部不算；還封著的地方也不算 */
export const partsDone = (route: readonly Zone[], quests: readonly Quest[], p: Progress, grade: number): Part[] => {
  const out: Part[] = [];
  for (const part of PARTS) {
    const own = route.filter((z) => !z.home && z.grade === (grade >= 5 ? 5 : 3) && (part.terms as readonly string[]).includes(z.term));
    if (!own.length || own.some((z) => closedTo(z, p) || unfinished(z, quests, p))) break;
    out.push(part);
  }
  return out;
};

/** 碰到這個物件時該說的事：主線最優先，再來是已接下的支線 */
export function questAt(quests: readonly Quest[], zone: string, object: string, p: Progress): Quest | undefined {
  const here = quests.filter((q) => q.zone === zone && beatOf(q, p)?.object === object), main = here.find((q) => q.thread === 'main' && ['open', 'taken'].includes(stateOf(q, p)));
  if (main) return main;
  return here.find((q) => stateOf(q, p) === 'taken') ?? here.find((q) => stateOf(q, p) === 'open');
}

/** 把支線的物件擺進地區。還沒出現的支線不擺；時候沒到的門先不開 */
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
  const shut = ({ door, ...o }: ZoneObject): ZoneObject => (door && !(door.needs && !has(p, door.needs)) ? { ...o, door } : o);
  return { ...zone, objects: [...zone.objects.map(shut), ...town], rooms: zone.rooms?.map((r) => ({ ...r, objects: [...r.objects, ...(rooms.get(r.id) ?? [])] })) };
}

/** 完成支線之後，這個人改說什麼；後完成的蓋過先完成的 */
export const changedTalk = (quests: readonly Quest[], zone: string, object: string, p: Progress): string[] | undefined => {
  // 一個人身上可能有十件事：說的是最近做完的那一件。story 的順序就是完成的先後（actions.ts「ending」）
  const order = Object.keys(p.story);
  return quests.filter((q) => q.zone === zone && stateOf(q, p) === 'done').sort((a, b) => order.indexOf(a.questId) - order.indexOf(b.questId)).flatMap((q) => {
    // 指定結局的優先，沒有才用共用版
    const mine = q.changes.filter((c) => c.object === object), got = p.story[q.questId]!.ending;
    return mine.find((c) => c.ending === got) ?? mine.find((c) => !c.ending) ?? [];
  }).at(-1)?.talk;
};

type Passage = Extract<StoryNode, { type: 'passage' }>;
/** 證物：每一題都答過的殘卷 */
export const evidenceOf = (scripts: readonly { nodes: Record<string, StoryNode> }[], p: Progress): Passage[] =>
  scripts.flatMap((s) => Object.values(s.nodes)).filter((n): n is Passage => n.type === 'passage' && n.questions.every((q) => p.seen[q.id] !== undefined || p.wrongBook.includes(q.id)));
