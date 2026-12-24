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
import { KIND_SUBJECT } from '../engine/foe.ts';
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
export const questionsFor = (foe: Foe): Question[] =>
  banks.filter((b) => b.subject === KIND_SUBJECT[foe.kind] && b.grade === foe.level).flatMap((b) => b.questions);

export const places: PlaceMark[] = [
  { ...kingdom.center, grade: 0 },
  kingdom.practice,
  ...kingdom.villages.map((v) => ({ ...v, grade: 0 })),
  ...kingdom.regions.flatMap((r) => r.stops),
];

const NAMES: Record<string, string> = { thomas: '湯瑪', sylvie: '希爾薇', dragon: '幼龍', glenn: '葛蘭' };
export const nameOf = (speaker: string): string => NAMES[speaker] ?? speaker;
