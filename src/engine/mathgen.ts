/**
 * 數學題產生器：同樣的年級、技能、難度、種子，永遠是同一題。
 * 句型在 mathgen-g3.ts 與 mathgen-g5.ts；題號 `math-g3-gen-<技能>-<難度>-<種子>` 就足以還原整題，存檔只要記題號。
 */
import type { Question } from '../content/schema.ts';
import { arrange, rng, type Level, type Rng, type Skill } from './mathgen-core.ts';
import { GRADE3 } from './mathgen-g3.ts';
import { GRADE5 } from './mathgen-g5.ts';

const SKILLS: Readonly<Record<number, readonly Skill[]>> = { 3: GRADE3, 5: GRADE5 };
const LEVELS: readonly Level[] = [1, 2, 3];
/** 種子的個數；六位數讓題號短，一種技能一個難度就有一百萬題 */
export const SEEDS = 1_000_000;

/** 中文和數字之間空一格，「又」與標點旁邊不空，和題庫一致 */
const neat = (text: string): string => text.replace(/([\u4e00-\u9fff])(?=\d)/g, (c) => (c === '又' ? c : `${c} `)).replace(/(\d)(?=[\u4e00-\u9fff])(?!又)/g, '$1 ').replace(/([\u4e00-\u9fff]) +(?=[\u4e00-\u9fff])/g, '$1').replace(/(?<!=) +(?=[，。、；：？）])/g, '');

export interface MathSkill { id: string; unitId: string; codes: string[]; difficulties: Level[]; name: string }
/** 這個年級能出的技能；還沒有句型的年級是空的 */
export const mathSkills = (grade: number): MathSkill[] =>
  (SKILLS[grade] ?? []).map(({ id, unitId, codes, name, make }) => ({ id, unitId, codes, name, difficulties: LEVELS.filter((d) => make[d].length > 0) }));

export function mathQuestion(grade: number, skill: string, difficulty: Level, seed: number): Question {
  const s = SKILLS[grade]?.find((x) => x.id === skill), makes = s?.make[difficulty];
  if (!s || !makes?.length || !Number.isInteger(seed) || seed < 0 || seed >= SEEDS) throw new Error(`沒有這種題目：${grade} 年級 ${skill} 難度 ${difficulty} 種子 ${seed}`);
  const key = `${grade}/${skill}/${difficulty}/${seed}`, r: Rng = rng(key), make = r.of(makes);
  // 有些數字湊不出合理的題目，就用同一串亂數換一組，所以還是只由種子決定
  for (let i = 0; i < 5000; i++) {
    const draft = make(r), set = draft && arrange(draft, grade, r);
    if (!set) continue;
    return {
      id: `math-g${grade}-gen-${skill}-${difficulty}-${`${seed}`.padStart(3, '0')}`, unitId: s.unitId, type: 'choice', prompt: neat(draft.q), choices: set.choices, answer: set.answer,
      explanation: neat(draft.s), difficulty, status: 'published', author: 'mathgen', sourceNote: '程式依種子產生的原創題目', zhuyin: false, curriculumCodes: s.codes,
    };
  }
  throw new Error(`湊不出題目：${key}`);
}

/** 由題號還原題目；不是程式出的題，或技能已經不在了，回傳 undefined */
export function mathById(id: string): Question | undefined {
  const m = /^math-g(\d)-gen-([a-z]+)-([123])-(\d{3,6})$/.exec(id);
  if (!m) return undefined;
  const [, grade, skill, level, seed] = m;
  if (!SKILLS[Number(grade)]?.some((s) => s.id === skill)) return undefined;
  const q = mathQuestion(Number(grade), skill!, Number(level) as Level, Number(seed));
  return q.id === id ? q : undefined;
}

/** 開戰前備好的一疊題目：每種技能、每個難度各出 each 題 */
export const mathBatch = (grade: number, each: number, rnd: () => number, levels: readonly Level[] = LEVELS): Question[] =>
  mathSkills(grade).flatMap((s) => s.difficulties.filter((d) => levels.includes(d)).flatMap((d) => Array.from({ length: each }, () => mathQuestion(grade, s.id, d, Math.floor(rnd() * SEEDS)))));
