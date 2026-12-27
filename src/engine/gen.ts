/**
 * 各科共用的出題機：同樣的年級、技能、難度、種子，永遠是同一題。
 * 題號 `<學科>-g<年級>-gen-<技能>-<難度>-<種子>` 就足以還原整題，存檔只要記題號。
 * 各科的句型分開放（mathgen-*.ts 等），這裡不寫任何題目。
 */
import type { Question } from '../content/schema.ts';
import type { Subject } from '../save/types.ts';
import { arrange, rng, type Level, type Rng, type Skill } from './mathgen-core.ts';

const LEVELS: readonly Level[] = [1, 2, 3];
/** 種子的個數；六位數讓題號短，一種技能一個難度就有一百萬題 */
export const SEEDS = 1_000_000;
/** 「少了什麼」的題目（docs/vanished.md）：技能名稱都叫 lost，或以 lore 開頭 */
export const isLost = (id: string): boolean => /-gen-(lost|lorelost|loreif)-/.test(id);
/** 答案是照少了規則的算法算出來的：先提醒現在還沒回來，解析一開頭就把消失時和回來以後分開說 */
const AWAY = '還沒回來以前，';
const away = (q: string): string => q.replace(/([^。]+)$/, `${AWAY}$1`);
const apart = (now: string, real: string, s: string): string => `${AWAY}會算成 ${now}；回來以後，正確答案是 ${real}。${s}`;
export type Skills = Readonly<Record<number, readonly Skill[]>>;
export interface MadeSkill { id: string; unitId: string; codes: string[]; difficulties: Level[]; name: string }

/** 中文和數字之間空一格，「又」與標點旁邊不空，和題庫一致 */
export const neat = (text: string): string => text.replace(/([\u4e00-\u9fff])(?=\d)/g, (c) => (c === '又' ? c : `${c} `)).replace(/(\d)(?=[\u4e00-\u9fff])(?!又)/g, '$1 ').replace(/([\u4e00-\u9fff]) +(?=[\u4e00-\u9fff])/g, '$1').replace(/(^|[^=]) +(?=[，。、；：？）])/g, '$1');

export function maker(subject: Subject, all: Skills, author: string) {
  /** 這個年級能出的技能；還沒有句型的年級是空的 */
  const skills = (grade: number): MadeSkill[] =>
    (all[grade] ?? []).map(({ id, unitId, codes, name, make }) => ({ id, unitId, codes, name, difficulties: LEVELS.filter((d) => make[d].length > 0) }));

  function question(grade: number, skill: string, difficulty: Level, seed: number): Question {
    const s = all[grade]?.find((x) => x.id === skill), makes = s?.make[difficulty];
    if (!s || !makes?.length || !Number.isInteger(seed) || seed < 0 || seed >= SEEDS) throw new Error(`沒有這種題目：${grade} 年級 ${skill} 難度 ${difficulty} 種子 ${seed}`);
    const key = `${grade}/${skill}/${difficulty}/${seed}`, r: Rng = rng(key), make = r.of(makes);
    // 有些數字湊不出合理的題目，就用同一串亂數換一組，所以還是只由種子決定
    for (let i = 0; i < 5000; i++) {
      const draft = make(r), set = draft && arrange(draft, grade, r);
      if (!set) continue;
      return {
        id: `${subject}-g${grade}-gen-${skill}-${difficulty}-${`${seed}`.padStart(3, '0')}`, unitId: s.unitId, type: 'choice', prompt: neat(set.real ? away(draft.q) : draft.q), choices: set.choices, answer: set.answer,
        explanation: neat(set.real ? apart(set.choices[set.answer]!, set.real, draft.s) : draft.s), ...(set.real && { real: set.real }), difficulty, status: 'published', author, sourceNote: '程式依種子產生的原創題目', zhuyin: false, curriculumCodes: s.codes, ...(draft.figure ? { figure: draft.figure } : {}),
      };
    }
    throw new Error(`湊不出題目：${key}`);
  }

  /** 由題號還原題目；不是這一科現出的題，或技能已經不在了，回傳 undefined */
  function byId(id: string): Question | undefined {
    const m = /^([a-z]+)-g(\d)-gen-([a-z]+)-([123])-(\d{3,6})$/.exec(id);
    if (!m || m[1] !== subject) return undefined;
    const [, , grade, skill, level, seed] = m;
    if (!all[Number(grade)]?.find((s) => s.id === skill)?.make[Number(level) as Level].length) return undefined;
    const q = question(Number(grade), skill!, Number(level) as Level, Number(seed));
    return q.id === id ? q : undefined;
  }

  /** 開戰前備好的一疊題目：每種技能、每個難度各出 each 題 */
  const batch = (grade: number, each: number, rnd: () => number, levels: readonly Level[] = LEVELS): Question[] =>
    skills(grade).flatMap((s) => s.difficulties.filter((d) => levels.includes(d)).flatMap((d) => Array.from({ length: each }, () => question(grade, s.id, d, Math.floor(rnd() * SEEDS)))));
  return { skills, question, byId, batch };
}
