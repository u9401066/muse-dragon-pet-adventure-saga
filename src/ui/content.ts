/** 內容載入：JSON 經 Zod 驗證後才進遊戲 */
import chinese3 from '../../data/questions/chinese-grade3.json';
import chinese3hub from '../../data/questions/chinese-grade3-hub.json';
import chinese5 from '../../data/questions/chinese-grade5.json';
import chinese5hub from '../../data/questions/chinese-grade5-hub.json';
import math3 from '../../data/questions/math-grade3.json';
import math3cong from '../../data/questions/math-grade3-congcong.json';
import math3hub from '../../data/questions/math-grade3-hub.json';
import math5 from '../../data/questions/math-grade5.json';
import math5hub from '../../data/questions/math-grade5-hub.json';
import science5hub from '../../data/questions/science-grade5-hub.json';
import science3hub from '../../data/questions/science-grade3-hub.json';
import english3 from '../../data/questions/english-grade3.json';
import english3hub from '../../data/questions/english-grade3-hub.json';
import english5 from '../../data/questions/english-grade5.json';
import english5hub from '../../data/questions/english-grade5-hub.json';
import social3hub from '../../data/questions/social-grade3-hub.json';
import social5hub from '../../data/questions/social-grade5-hub.json';
import foeJson from '../content/foes.json';
import gearJson from '../content/gear.json';
import { files as goods } from '../content/goods/index.ts';
import haggleJson from '../content/haggles.json';
import itemJson from '../content/items.json';
import kingdomJson from '../content/maps/kingdom.json';
import terrainJson from '../content/maps/kingdom-terrain.json';
import { files as zoneFiles } from '../content/maps/index.ts';
import { files as questFiles } from '../content/quests/index.ts';
import { files as storyFiles } from '../content/story/index.ts';
import { foeFileSchema, haggleFileSchema, itemFileSchema, kingdomSchema, questionFileSchema, questSchema, readingSchema, setFileSchema, shopFileSchema, storyChapterSchema, terrainSchema, zoneSchema, type Foe, type Item, type Quest, type Question, type ReadingLevel, type StoryChapter, type StoryNode, type Zone } from '../content/schema.ts';
import { files as readingFiles } from '../content/readings/index.ts';
import setJson from '../content/sets.json';
import shopJson from '../content/shops.json';
import type { Difficulty } from '../engine/battle.ts';
import { KIND_SUBJECT } from '../engine/foe.ts';
import { objectsOf } from '../engine/map.ts';
import type { Content } from '../save/actions.ts';
import type { Subject } from '../save/types.ts';
import type { PlaceMark } from './world/link.ts';

const TERMS: readonly Zone['term'][] = ['first', 'winter', 'second', 'summer'];
export const kingdom = kingdomSchema.parse(kingdomJson);
export const terrain = terrainSchema.parse(terrainJson);
const need = <T,>(v: T | undefined, what: string): T => { if (v === undefined) throw new Error(`找不到${what}`); return v; };

const stories = storyFiles.map((s) => storyChapterSchema.parse(s)).filter((s) => s.status === 'published');
/** 可以走進去的地區，每個地區對應一章；劇本還是草稿的地區不開放 */
export const zones: Zone[] = zoneFiles.map((z) => zoneSchema.parse(z)).filter((z) => stories.some((s) => s.chapterId === z.story)).sort((a, b) => a.grade - b.grade || TERMS.indexOf(a.term) - TERMS.indexOf(b.term));
export const quests: Quest[] = questFiles.map((q) => questSchema.parse(q)).filter((q) => q.status === 'published' && zones.some((z) => z.id === q.zone));
/** 主線與支線的劇本，供證物與題目查詢 */
export const scripts: (StoryChapter | Quest)[] = [...stories, ...quests];
/** 正在走的一份劇本：主線的段落寫在地圖，支線的寫在自己檔案裡 */
export interface Script { id: string; title: string; nodes: Record<string, StoryNode>; beats: Zone['beats']; quest: Quest | null; /** 這份劇本裡通用小人的名字 */ cast: Readonly<Record<string, string | undefined>> }
const toScript = (id: string): Script | undefined => {
  const quest = quests.find((q) => q.questId === id), zone = zones.find((z) => z.story === id), ch = stories.find((s) => s.chapterId === id);
  return quest ? { id, title: quest.title, nodes: quest.nodes, beats: quest.beats, quest, cast: quest.cast ?? {} } : ch && zone ? { id, title: ch.title, nodes: ch.nodes, beats: zone.beats, quest: null, cast: ch.cast ?? {} } : undefined;
};
const byId = new Map<string, Script>();
export const scriptOf = (id: string): Script => { let s = byId.get(id); if (!s) byId.set(id, (s = need(toScript(id), `劇本 ${id}`))); return s; };
export const zoneById = (id: string): Zone => need(zones.find((z) => z.id === id), `地區 ${id}`);
export const zoneNamed = (name: string | undefined): Zone | undefined => zones.find((z) => z.name === name);
export const storyOf = (zone: Zone) => need(stories.find((s) => s.chapterId === zone.story), `劇本 ${zone.story}`);
/** 建議的旅程順序：先走最接近自己程度的地方 */
export const journey = (grade: number): Zone[] => [...zones].sort((a, b) => Math.abs(a.grade - grade) - Math.abs(b.grade - grade) || a.grade - b.grade || TERMS.indexOf(a.term) - TERMS.indexOf(b.term));

export const { foes } = foeFileSchema.parse(foeJson);
export const foeById = (id: string): Foe => need(foes.find((f) => f.id === id), `對手 ${id}`);

const items = new Map<string, Item>([...itemFileSchema.parse(itemJson).items, ...itemFileSchema.parse(gearJson).items, ...goods.flatMap((f) => itemFileSchema.parse(f).items)].map((i) => [i.id, i]));
export const itemById = (id: string): Item | undefined => items.get(id);
export const { sets } = setFileSchema.parse(setJson);
const { shops } = shopFileSchema.parse(shopJson);
const { haggles } = haggleFileSchema.parse(haggleJson);

const banks = [
  math3, math3cong, math3hub, math5, math5hub, chinese3, chinese3hub, chinese5, chinese5hub,
  english3, english3hub, english5, english5hub, science3hub, science5hub, social3hub, social5hub,
].map((f) => questionFileSchema.parse(f));
/** 對手種類決定學科，程度決定年級（WORLD §7.2.1） */
export const questionsFor = (foe: Foe, seen: Readonly<Record<string, number>>): Question[] => {
  const all = banks.filter((b) => b.subject === KIND_SUBJECT[foe.kind] && b.grade === foe.level).flatMap((b) => b.questions);
  // 先出沒答對過的；剩太少時才混入舊題
  const fresh = all.filter((q) => !seen[q.id]);
  return fresh.length >= 30 ? fresh : all;
};

/** 解咒戰的對手：借用墨漬鬼影的身形，名字與句子來自物品 */
export const curseFoe = (item: string): Foe => {
  const i = itemById(item), base = foeById('ink-wraith');
  if (i?.kind !== 'gear' || !i.curse) throw new Error(`${item} 沒有詛咒`);
  return { ...base, name: i.curse.name, intro: i.curse.intro, inscription: i.curse.inscription, restored: i.curse.restored, hp: 150, power: 16, period: 3 };
};
/** 早期自編題標成「困難」的其實不難，解咒只用兩個匯入題庫，以及日後編號含 hard 的難題 */
const REALLY_HARD = /-(hard|hub|cc\d+)-/;
/** 解咒只出自己程度裡最難的題，五科輪流，不讓題數多的科目佔滿 */
export const hardQuestions = (grade: number, seen: Readonly<Record<string, number>>): Question[] => {
  const level = grade >= 5 ? 5 : 3, all = banks.filter((b) => b.grade === level).flatMap((b) => b.questions).filter((q) => q.difficulty === 3 && q.type === 'choice' && REALLY_HARD.test(q.id));
  const fresh = all.filter((q) => !seen[q.id]), from = fresh.length >= 12 ? fresh : all, bySubject = new Map<string, Question[]>();
  for (const q of from) { const s = index.get(q.id)!.subject; bySubject.set(s, [...(bySubject.get(s) ?? []), q]); }
  return [...bySubject.values()].flatMap((list) => list.map((q) => [Math.random(), q] as const).sort((a, b) => a[0] - b[0]).slice(0, 8).map(([, q]) => q));
};

const NAMES: Record<string, string> = { thomas: '湯瑪', sylvie: '希爾薇', dragon: '幼龍', glenn: '葛蘭', bart: '巴特', finn: '芬恩', clerk: '燭匠', rose: '蘿絲', boy: '小布', mira: '米菈' };
/** 通用小人在每份劇本裡是不同的人，要帶那份劇本的 cast 才叫得對名字 */
export const nameOf = (speaker: string, cast?: Readonly<Record<string, string | undefined>>): string => cast?.[speaker] ?? NAMES[speaker] ?? speaker;

interface Entry { subject: Subject; difficulty: Difficulty; answer: number; prompt: string; right: string; explanation: string; /** 閱讀題的層次 */ level?: ReadingLevel; /** 聽寫題的答案 */ word?: string }
const index = new Map<string, Entry>();
for (const b of banks) for (const q of b.questions)
  if (q.choices && typeof q.answer === 'number') index.set(q.id, { subject: b.subject, difficulty: q.difficulty, answer: q.answer, prompt: q.prompt, right: q.choices[q.answer]!, explanation: q.explanation });
/** 殘卷閱讀題算國語；提取與推論為中等，詮釋與評鑑為困難 */
for (const s of scripts) for (const n of Object.values(s.nodes)) if (n.type === 'passage') for (const q of n.questions)
  index.set(q.id, { subject: 'chinese', level: q.level, difficulty: q.level === 'retrieve' || q.level === 'infer' ? 2 : 3, answer: q.answer, prompt: `〈${n.title}〉${q.prompt}`, right: q.choices[q.answer]!, explanation: q.explanation });
/** 書庫短篇：通過盲測的才進遊戲 */
export const readings = readingFiles.map((f) => readingSchema.parse(f)).filter((r) => r.status === 'verified');
for (const r of readings) for (const q of r.questions)
  index.set(q.id, { subject: 'chinese', level: q.level, difficulty: q.level === 'retrieve' || q.level === 'infer' ? 2 : 3, answer: q.answer, prompt: `〈${r.title}〉${q.prompt}`, right: q.choices[q.answer]!, explanation: q.explanation });
/** 聽寫字：一份劇本裡標了 listen 的句子 */
export interface Heard { id: string; key: string; speaker: string; /** 說話的人；旁白為 null */ who: string | null; en: string; word: string; zh: string }
export const heardIn = (script: Script): Heard[] => Object.entries(script.nodes).flatMap(([node, n]) =>
  ((n.type === 'line' || n.type === 'narration') && n.en && n.listen ? [{ id: `listen:${script.id}/${node}`, key: `${script.id}/${node}`, speaker: n.type === 'line' ? n.speaker : 'narrator', who: n.type === 'line' ? nameOf(n.speaker, script.cast) : null, en: n.en, word: n.listen, zh: n.text }] : []));
/** 把聽寫字換成底線 */
export const gap = (en: string, word: string): string => en.replace(new RegExp(`\\b${word}\\b`, 'i'), '＿＿＿');
for (const s of scripts) for (const h of heardIn(scriptOf('questId' in s ? s.questId : s.chapterId)))
  index.set(h.id, { subject: 'english', difficulty: 1, answer: -1, word: h.word, prompt: `聽寫：${gap(h.en, h.word)}`, right: h.word, explanation: h.zh });
/** 所有閱讀題，供學習紀錄統計四個層次 */
export const readingLevels: readonly [string, ReadingLevel][] = [...index].flatMap(([id, e]) => (e.level ? [[id, e.level] as [string, ReadingLevel]] : []));
export const lookup = (id: string): Entry | undefined => index.get(id);

/** 結算時查詢的內容（src/save/actions.ts） */
export const content: Content = {
  question: lookup,
  foeLevel: (id) => foes.find((f) => f.id === id)?.level,
  ending(chapter, ending) {
    const quest = quests.find((q) => q.questId === chapter);
    const n = Object.values((quest ?? stories.find((s) => s.chapterId === chapter))?.nodes ?? {}).find((e) => e.type === 'ending' && e.endingId === ending);
    if (n?.type !== 'ending') return undefined;
    const got = { coins: 0, items: [] as string[], quest: !!quest };
    for (const r of n.rewards ?? []) { if (r.kind === 'coins') got.coins += r.amount; if (r.kind === 'item') got.items.push(r.id); }
    return got;
  },
  item: itemById,
  sets,
  shop: (id) => shops.find((s) => s.id === id),
  chest(zone, object) {
    const loot = zones.filter((z) => z.id === zone).flatMap(objectsOf).find((o) => o.id === object)?.loot;
    return loot && { coins: loot.coins ?? 0, items: loot.items ?? [] };
  },
  haggle(date, grade) {
    const list = haggles.filter((h) => h.band === (grade >= 5 ? 'high' : 'low'));
    return list[Math.floor(Date.parse(date) / 86_400_000) % list.length]!;
  },
};

export const places: PlaceMark[] = [
  { ...kingdom.center, grade: 0 },
  kingdom.practice,
  ...kingdom.villages.map((v) => ({ ...v, grade: 0 })),
  ...kingdom.regions.flatMap((r) => r.stops),
];
