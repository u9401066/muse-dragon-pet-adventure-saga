/** 內容載入：JSON 經 Zod 驗證後才進遊戲 */
import chinese3 from '../../data/questions/chinese-grade3.json';
import chinese3hub from '../../data/questions/chinese-grade3-hub.json';
import math3 from '../../data/questions/math-grade3.json';
import math3hub from '../../data/questions/math-grade3-hub.json';
import math5 from '../../data/questions/math-grade5.json';
import math5hub from '../../data/questions/math-grade5-hub.json';
import foeJson from '../content/foes.json';
import kingdomJson from '../content/maps/kingdom.json';
import terrainJson from '../content/maps/kingdom-terrain.json';
import millstoneJson from '../content/maps/millstone.json';
import { foeFileSchema, kingdomSchema, questionFileSchema, storyChapterSchema, terrainSchema, zoneSchema, type Foe, type Question } from '../content/schema.ts';
import storyJson from '../content/story/ch-g3-millstone-wall.json';
import type { Difficulty } from '../engine/battle.ts';
import { KIND_SUBJECT } from '../engine/foe.ts';
import type { Content } from '../save/actions.ts';
import type { Subject } from '../save/types.ts';
import type { PlaceMark } from './world/link.ts';

export const kingdom = kingdomSchema.parse(kingdomJson);
export const terrain = terrainSchema.parse(terrainJson);
export const zone = zoneSchema.parse(millstoneJson);
export const story = storyChapterSchema.parse(storyJson);
export const { foes } = foeFileSchema.parse(foeJson);
export const foeById = (id: string): Foe => {
  const foe = foes.find((f) => f.id === id);
  if (!foe) throw new Error(`找不到對手 ${id}`);
  return foe;
};

const banks = [math3, math3hub, math5, math5hub, chinese3, chinese3hub].map((f) => questionFileSchema.parse(f));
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
for (const n of Object.values(story.nodes)) if (n.type === 'passage') for (const q of n.questions)
  index.set(q.id, { subject: 'chinese', difficulty: q.level === 'retrieve' || q.level === 'infer' ? 2 : 3, answer: q.answer, prompt: `〈${n.title}〉${q.prompt}`, right: q.choices[q.answer]!, explanation: q.explanation });
export const lookup = (id: string): Entry | undefined => index.get(id);

/** 結算時查詢的內容（src/save/actions.ts） */
export const content: Content = {
  question: lookup,
  foeLevel: (id) => foes.find((f) => f.id === id)?.level,
  endingCoins(chapter, ending) {
    if (chapter !== zone.story) return undefined;
    const n = Object.values(story.nodes).find((e) => e.type === 'ending' && e.endingId === ending);
    return n?.type === 'ending' ? (n.rewards ?? []).reduce((sum, r) => sum + (r.kind === 'coins' ? r.amount : 0), 0) : undefined;
  },
};

export const places: PlaceMark[] = [
  { ...kingdom.center, grade: 0 },
  kingdom.practice,
  ...kingdom.villages.map((v) => ({ ...v, grade: 0 })),
  ...kingdom.regions.flatMap((r) => r.stops),
];

const NAMES: Record<string, string> = { thomas: '湯瑪', sylvie: '希爾薇', dragon: '幼龍', glenn: '葛蘭' };
export const nameOf = (speaker: string): string => NAMES[speaker] ?? speaker;
