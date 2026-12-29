/** 支線與劇情旗標：純函式，不碰畫面（docs/story-format.md） */
import { apart, shelved } from './company.ts';
import type { Quest, StoryNode, Zone, ZoneObject } from '../content/schema.ts';
import type { SaveData } from '../save/types.ts';
import { beatNow } from './retell.ts';

type Progress = Pick<SaveData['progress'], 'flags' | 'story' | 'seen' | 'wrongBook'>;

/** 劇情旗標，或「done:<id>」「done:<id>:<結局>」 */
export function has(p: Pick<Progress, 'flags' | 'story'>, flag: string): boolean {
  if (!flag.startsWith('done:')) return p.flags.includes(flag);
  const [, id, ending] = flag.split(':'), got = p.story[id!]?.ending;
  return !!got && (!ending || got === ending);
}

/** 店裡擺出來了沒有：貨的說明會說破後面的事時，走完那一幕才擺 */
export const onShelf = (item: { after?: string | undefined }, p: Pick<Progress, 'flags' | 'story'>): boolean => !item.after || has(p, item.after);

/** 小站上輪到哪一則：還沒聽完、條件也到了的第一則。都聽完了是 null，就在這裡歇腳 */
export const nextTale = <T extends { id: string; needs?: readonly string[] | undefined }>(list: readonly T[], p: Pick<Progress, 'flags' | 'story'>): T | null =>
  apart(p) ? null : list.find((t) => !p.story[t.id]?.ending && (t.needs ?? []).every((f) => has(p, f))) ?? null;

export type QuestState = 'hidden' | 'open' | 'taken' | 'done';
/** open：可以接下，手札還沒有記；taken：走過第一段 */
export function stateOf(q: Quest, p: Progress): QuestState {
  const s = p.story[q.questId];
  if (s?.ending) return 'done';
  // 旅伴不在身邊的那幾幕，委託先收著
  if (q.thread !== 'main' && shelved(q, p)) return 'hidden';
  if (s && (s.beat > 0 || s.at)) return 'taken';
  return (q.needs ?? []).every((f) => has(p, f)) ? 'open' : 'hidden';
}
export const beatOf = (q: Quest, p: Progress) => stepOf(q.questId, q.beats, p);
/** 現在走到哪一步；走完的沒有下一步。改版後步數可能變多或變少，舊存檔只記得當時的步數 */
export function stepOf<T>(id: string, beats: readonly T[], p: Pick<Progress, 'story'>): T | undefined { const s = p.story[id]; return s?.ending ? undefined : beats[beatNow(beats.length, s)]; }

type Journey = Pick<Progress, 'story'> & Partial<Pick<SaveData['progress'], 'questsDone' | 'mapUnlocked'>>;
// v1 還沒有逐幕紀錄，孵化主線和已開放的野外地區一起作證。電子寵物的等級不作通行證。
const legacyJourney = (p:Journey) => !!p.questsDone?.includes('main-01-hatch') && !!p.mapUnlocked?.length;

/** 初次離開王都。與希爾薇談完就開始同行，等家人送行才開城門。
 * 使用正式進度，重讀的 again 和其他支線都不影響隊伍。 */
export function departure(z: Zone, p: Journey, zones: readonly Zone[] = []) {
  // 城區借用母城的序章。認得外地的主線就已經上過路，回頭補讀不關城門。
  if (z.ward) z = zones.find(city => city.id === z.ward) ?? z;
  if (z.home && !p.story[z.story]?.ending && (legacyJourney(p) || zones.some(o => !o.home && !o.ward && p.story[o.story])))
    return { alone: false, locked: false, next: undefined };
  const first = p.story[z.story];
  if (!z.home || first?.ending) return { alone: false, locked: false, next: undefined };
  const meeting = z.beats.findIndex(b => b.object === 'sylvie');
  const alone = meeting < 0 || (first?.beat ?? 0) <= meeting;
  return { alone, locked: true, next: stepOf(z.story, z.beats, p) };
}

/** 序章是後來才加的：沒有序章紀錄、別的故事卻已經開始，就是早就上路的舊存檔 */
const setOut = (home: Zone, p: Journey): boolean => !p.story[home.story] && (legacyJourney(p) || Object.keys(p.story).length > 0);
/** 還沒遇見希爾薇和小龍。去過城外的舊存檔早就認識她們，回頭補看序章時也不會忽然不見。城區借用城的那一章，不算去過城外 */
export const unmet = (z: Zone, p: Pick<Progress, 'story'>, zones: readonly Zone[]): boolean =>
  departure(z, p, zones).alone;

/** 一個地方同時進行（等人接或已接下）的支線上限。再多，孩子就不知道該先找誰 */
export const AT_ONCE = 4;
/** 劇本不變的事只算一次：誰要先做什麼、接了幾層、主線誰接在誰後面。任務是一包一包加進同一個陣列的，多了就重算；玩家進度每次重讀。 */
interface Links { size: number; byId: Map<string, Quest>; /** 支線的先決條件與深度 */ ranks: Map<Quest, { needs: string[]; depth: number }>; /** 做完這一篇以後接著演的主線 */ after: Map<string, string[]> }
const linked = new WeakMap<readonly Quest[], Links>();
function linksOf(quests: readonly Quest[]): Links {
  const ready = linked.get(quests);
  if (ready?.size === quests.length) return ready;
  const byId = new Map<string, Quest>(), ranks: Links['ranks'] = new Map(), after: Links['after'] = new Map();
  for (const q of quests) {
    if (!byId.has(q.questId)) byId.set(q.questId, q);
    if (q.thread === 'main') for (const id of new Set((q.needs ?? []).filter((f) => f.startsWith('done:')).map((f) => f.split(':')[1]!))) after.set(id, [...(after.get(id) ?? []), q.questId]);
  }
  function rank(q: Quest): number {
    const known = ranks.get(q);
    if (known) return known.depth;
    const needs = (q.needs ?? []).map(f => f.split(':')[1] ?? '');
    const depth = Math.max(0, ...needs.map(id => { const from = byId.get(id); return 1 + (from ? rank(from) : 0); }));
    ranks.set(q, { needs, depth });
    return depth;
  }
  for (const q of quests) if (q.thread !== 'main') rank(q);
  const links = { size: quests.length, byId, ranks, after };
  linked.set(quests, links);
  return links;
}
/**
 * 現在看得到的任務。主線、已接下與做完的都在；還沒接的支線，每個地方補到 AT_ONCE 條為止，
 * 而且同一個人身上一次只有一件事。做完一條，下一條才出現。
 */
export function onOffer(quests: readonly Quest[], p: Progress): Quest[] {
  const { ranks } = linksOf(quests), state = new Map(quests.map((q) => [q, stateOf(q, p)])), kept = new Set(quests.filter((q) => q.thread === 'main' || state.get(q) !== 'open'));
  const count = new Map<string, number>(), busy = new Set<string>();
  const take = (q: Quest) => { kept.add(q); count.set(q.zone, (count.get(q.zone) ?? 0) + 1); busy.add(`${q.zone}/${q.beats[0]!.object}`); };
  const side = quests.filter((q) => q.thread !== 'main');
  side.filter((q) => state.get(q) === 'taken').forEach(take);
  // 先取較早解鎖的任務，避免後來才開放的短支線擠掉舊委託。story 按結局完成順序寫入，和 changedTalk 相同。
  const order = new Map(Object.keys(p.story).map((id, i) => [id, i + 1]));
  const choices = side.filter(q => state.get(q) === 'open').map(q => {
    const { needs, depth } = ranks.get(q)!;
    const start = Math.max(0, ...needs.map(id => order.get(id) ?? 0));
    return { q, start, depth };
  });
  choices.sort((a, b) => a.start - b.start || a.depth - b.depth || (a.q.questId < b.q.questId ? -1 : a.q.questId > b.q.questId ? 1 : 0));
  for (const { q } of choices)
    if ((count.get(q.zone) ?? 0) < AT_ONCE && !busy.has(`${q.zone}/${q.beats[0]!.object}`)) take(q);
  return quests.filter((q) => kept.has(q));
}

/**
 * 補看：這一幕是後來才補寫的，存檔已經走過接在它後面的幕。照樣可以看，但不擋路，也不叫人回頭。
 * 主線一條接一條，正常走的人不會遇到。
 *
 * 三種情形要分清楚：
 * - 編號 q 開頭的主線是支線升格的，從前早就可以先做，所以做過它不代表走過它前面那一幕，要看它後面的幕。
 *   但前面那一幕要是標了 late（升格以後才補寫的），存檔裡有升格的那一幕，就真的已經走過這裡了。
 * - 城區不是下一個地方：它的 story 是城裡自己的那一幕，算進來就會一開始演就當成走過了。
 * - 接在最後面的一幕沒有下一幕可以看，就看這一部的結尾頁讀過了沒（回家演的幕每一卷都有，不這樣看）。
 */
export function passed(id: string, quests: readonly Quest[], zones: readonly Zone[], p: Pick<Progress, 'story' | 'flags'>, seen: Set<string> = new Set()): boolean {
  if (seen.has(id)) return false;
  seen.add(id);
  const { after, byId } = linksOf(quests), next = [...(after.get(id) ?? []), ...zones.filter((z) => !z.ward && z.after === id).map((z) => z.story)];
  if (!next.length) {
    const own = zones.find((z) => z.id === byId.get(id)?.zone), i = PARTS.findIndex((x) => (x.terms as readonly string[]).includes(own?.term ?? ''));
    return !!own && !own.home && i >= 0 && p.flags.includes(partFlag(i, own.grade));
  }
  const late = byId.get(id)?.late;
  return next.some((n) => (!!p.story[n] && (late || !n.startsWith('q'))) || passed(n, quests, zones, p, seen));
}
/** 這個地方接下來的一幕主線；補看的不算 */
export const actOf = (quests: readonly Quest[], zone: string, p: Progress, zones: readonly Zone[] = []): Quest | undefined =>
  quests.filter((q) => q.thread === 'main' && q.zone === zone && ['open', 'taken'].includes(stateOf(q, p)) && !passed(q.questId, quests, zones, p)).sort((a, b) => a.act! - b.act!)[0];

/** 故事分部：第一部是上學期與寒假，第二部是下學期，第三部是暑假。每一卷（年級）各記各的，旗標記住結尾頁看過了沒 */
export const PARTS = [{ id: 'one', terms: ['first', 'winter'], mark: 'part-one-read' }, { id: 'two', terms: ['second'], mark: 'part-two-read' }, { id: 'three', terms: ['summer'], mark: 'part-three-read' }] as const;
export type Part = (typeof PARTS)[number] & { /** 第幾卷 */ grade: number; flag: string };
const partFlag = (i: number, grade: number) => `${PARTS[i]!.mark}-${grade}`;
/** 五卷故事，都從第一卷讀起（主人 2026-12-26 定） */
const VOLUMES = [3, 4, 5, 6, 7];
/** 走到第幾卷了。設定或升卷時記下，讓那一卷在長明城的戲只給那一卷的人看 */
export const volumeFlag = (grade: number) => `volume-${grade}`;
/** 這個程度讀的是哪一卷；那一卷還沒寫好，就讀前面最近的一卷 */
export const volumeOf = (route: readonly Zone[], grade: number): number => (route.some((z) => !z.home && z.grade === grade) ? grade : grade >= 5 ? 5 : 3);
/** 上一卷還沒讀完，這一卷整卷都不該先看到。從前走山路直接讀第五卷的存檔，記著 volume-5，照常往下讀 */
export const sealed = (z: Zone, p: Pick<Progress, 'flags'>): boolean => !z.home && z.grade !== 3 && !VOLUMES.some((g) => (g >= z.grade - 1 && p.flags.includes(partFlag(2, g))) || (g >= z.grade && p.flags.includes(volumeFlag(g))));
/** 路口還封著：春天的地方要看過第一部的結尾頁，夏天的地方要看過第二部的。讀到更後面一卷的也算。已經走進去過的存檔照常 */
export const tooEarly = (z: Zone, p: Progress): boolean => {
  const i = PARTS.findIndex((x) => (x.terms as readonly string[]).includes(z.term));
  return sealed(z, p) || (i > 0 && !VOLUMES.some((g) => g >= z.grade && p.flags.includes(partFlag(i - 1, g))));
};
/** 城區寫了 after，就等那一幕整個走完才開；只看有沒有開始，序章走到一半就會走進去 */
export const closedTo = (z: Zone, p: Progress): boolean => z.ward && z.after ? !p.story[z.after]?.ending : !z.home && !p.story[z.story] && (tooEarly(z, p) || (!!z.after && !p.story[z.after]?.ending));
/** 這個地方還有主線沒走完 */
export const unfinished = (z: Zone, quests: readonly Quest[], p: Progress, zones: readonly Zone[] = []): boolean => (!p.story[z.story]?.ending && !passed(z.story, quests, zones, p)) || !!actOf(quests, z.id, p, zones);
/** 正在跟著走的支線：接下後自動跟著，做完或改走主線就放開 */
export const trackedOf = (quests: readonly Quest[], p: Progress & Pick<SaveData['progress'], 'tracked'>): Quest | undefined => quests.find((q) => q.questId === p.tracked && stateOf(q, p) === 'taken');
/** 接下來的主線在哪裡；route 依建議順序排好。太難的、還封著的不算 */
export const nextStop = (route: readonly Zone[], quests: readonly Quest[], p: Progress, grade: number): Zone | undefined => {
  // 序章是後來才加的：已經上路的舊存檔不必回頭補，但後面幾卷在長明城的戲照走
  const home = route.find((z) => z.home);
  // 已在走序章時，手上多一件委託也不能把下一站提前指到城外。
  const begun = home && setOut(home, p);
  return route.find((z) => z.grade <= grade && !closedTo(z, p) && (z.home && begun ? !!actOf(quests, z.id, p, route) : unfinished(z, quests, p, route)));
};
/** 自己這一卷的主線走完了哪幾部。前一部沒走完，後一部不算；還封著的地方也不算。看過結尾頁的，之後補了新的幕也算走完 */
export const partsDone = (route: readonly Zone[], quests: readonly Quest[], p: Progress, grade: number): Part[] => {
  const out: Part[] = [], volume = volumeOf(route, grade);
  for (const [i, part] of PARTS.entries()) {
    const own = route.filter((z) => !z.home && z.grade === volume && (part.terms as readonly string[]).includes(z.term)), flag = partFlag(i, volume);
    if (!p.flags.includes(flag) && (!own.length || own.some((z) => closedTo(z, p) || unfinished(z, quests, p, route)))) break;
    out.push({ ...part, grade: volume, flag });
  }
  return out;
};
/** 該記成第幾卷：一卷讀完、下一卷也寫好了，就往下一卷走；舊存檔沒記過的，記下現在這一卷 */
export const turnTo = (route: readonly Zone[], p: Pick<Progress, 'flags'>, grade: number): number | undefined => {
  const now = volumeOf(route, grade), next = now + 1;
  if (p.flags.includes(partFlag(2, now)) && route.some((z) => !z.home && z.grade === next)) return next;
  return p.flags.includes(volumeFlag(grade)) ? undefined : grade;
};

/** 把支線的物件擺進地區。還沒出現的支線不擺；時候沒到的門先不開 */
export function dress(zone: Zone, quests: readonly Quest[], p: Progress): Zone {
  const town: ZoneObject[] = [], rooms = new Map<string, ZoneObject[]>();
  for (const q of quests) {
    const state = stateOf(q, p);
    if (q.zone !== zone.id || state === 'hidden') continue;
    for (const { room, flag, ...o } of q.adds ?? []) {
      if (flag && !has(p, flag)) continue;
      if (o.when && (o.when === 'after') !== (state === 'done')) continue;
      const { when: _, ...plain } = o;
      if (room) rooms.set(room, [...(rooms.get(room) ?? []), plain]); else town.push(plain);
    }
  }
  // 走了的人不再站在原地；補看舊的一幕還要找他時，先讓他留著
  const here = quests.filter((q) => q.zone === zone.id), needed = new Set(here.flatMap((q) => (stateOf(q, p) === 'done' ? [] : [beatOf(q, p)?.object])));
  const left = new Set(here.flatMap((q) => (stateOf(q, p) === 'done' ? q.leaves ?? [] : [])).filter((id) => !needed.has(id))), stays = (o: ZoneObject) => !left.has(o.id);
  const shut = ({ door, ...o }: ZoneObject): ZoneObject => (door && !(door.needs && !has(p, door.needs)) ? { ...o, door } : o);
  return { ...zone, objects: [...zone.objects.map(shut), ...town].filter(stays), rooms: zone.rooms?.map((r) => ({ ...r, objects: [...r.objects.filter(stays), ...(rooms.get(r.id) ?? [])] })) };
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
