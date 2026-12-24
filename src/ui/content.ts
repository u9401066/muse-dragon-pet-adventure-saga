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
import haggleJson from '../content/haggles.json';
import itemJson from '../content/items.json';
import kingdomJson from '../content/maps/kingdom.json';
import terrainJson from '../content/maps/kingdom-terrain.json';
import { files as zoneFiles } from '../content/maps/index.ts';
import { files as questFiles } from '../content/quests/index.ts';
import { files as storyFiles } from '../content/story/index.ts';
import { foeFileSchema, haggleFileSchema, itemFileSchema, kingdomSchema, questionFileSchema, questSchema, readingSchema, shopFileSchema, storyChapterSchema, terrainSchema, zoneSchema, type Foe, type Item, type Quest, type Question, type Zone } from '../content/schema.ts';
import { files as readingFiles } from '../content/readings/index.ts';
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
export const scripts = [...stories, ...quests];
export const zoneById = (id: string): Zone => need(zones.find((z) => z.id === id), `地區 ${id}`);
export const zoneNamed = (name: string | undefined): Zone | undefined => zones.find((z) => z.name === name);
export const storyOf = (zone: Zone) => need(stories.find((s) => s.chapterId === zone.story), `劇本 ${zone.story}`);
/** 建議的旅程順序：先走最接近自己程度的地方 */
export const journey = (grade: number): Zone[] => [...zones].sort((a, b) => Math.abs(a.grade - grade) - Math.abs(b.grade - grade) || a.grade - b.grade || TERMS.indexOf(a.term) - TERMS.indexOf(b.term));

export const { foes } = foeFileSchema.parse(foeJson);
export const foeById = (id: string): Foe => need(foes.find((f) => f.id === id), `對手 ${id}`);

const items = new Map<string, Item>([...itemFileSchema.parse(itemJson).items, ...itemFileSchema.parse(gearJson).items].map((i) => [i.id, i]));
export const itemById = (id: string): Item | undefined => items.get(id);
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

interface Entry { subject: Subject; difficulty: Difficulty; answer: number; prompt: string; right: string; explanation: string }
const index = new Map<string, Entry>();
for (const b of banks) for (const q of b.questions)
  if (q.choices && typeof q.answer === 'number') index.set(q.id, { subject: b.subject, difficulty: q.difficulty, answer: q.answer, prompt: q.prompt, right: q.choices[q.answer]!, explanation: q.explanation });
/** 殘卷閱讀題算國語；提取與推論為中等，詮釋與評鑑為困難 */
for (const s of scripts) for (const n of Object.values(s.nodes)) if (n.type === 'passage') for (const q of n.questions)
  index.set(q.id, { subject: 'chinese', difficulty: q.level === 'retrieve' || q.level === 'infer' ? 2 : 3, answer: q.answer, prompt: `〈${n.title}〉${q.prompt}`, right: q.choices[q.answer]!, explanation: q.explanation });
/** 書庫短篇：通過盲測的才進遊戲 */
export const readings = readingFiles.map((f) => readingSchema.parse(f)).filter((r) => r.status === 'verified');
for (const r of readings) for (const q of r.questions)
  index.set(q.id, { subject: 'chinese', difficulty: q.level === 'retrieve' || q.level === 'infer' ? 2 : 3, answer: q.answer, prompt: `〈${r.title}〉${q.prompt}`, right: q.choices[q.answer]!, explanation: q.explanation });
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

const NAMES: Record<string, string> = { thomas: '湯瑪', sylvie: '希爾薇', dragon: '幼龍', glenn: '葛蘭', bart: '巴特', finn: '芬恩', clerk: '燭匠', rose: '蘿絲', boy: '小布', mira: '米菈' };
for (const s of scripts) for (const [id, name] of Object.entries(s.cast ?? {})) if (name) NAMES[id] ??= name;
export const nameOf = (speaker: string): string => NAMES[speaker] ?? speaker;
