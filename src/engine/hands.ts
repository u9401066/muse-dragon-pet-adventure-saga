/**
 * 動手題的出題機：同樣的年級、技能、難度、種子，永遠是同一題。
 * 題號 `<學科>-g<年級>-gen-hand-<技能>-<難度>-<種子>`；存檔只記題號，錯題本靠它還原整題。
 * 目前只有「學科練習」會用（docs/practice.md）。
 */
import type { Subject } from '../save/types.ts';
import type { Difficulty } from './battle.ts';
import { neat, SEEDS } from './gen.ts';
import type { Hand, HandSkill, Task } from './hands-core.ts';
import { SCIENCE, SOCIAL } from './hands-lore.ts';
import { MATH3, MATH5 } from './hands-math.ts';
import { MATH4, MATH6, MATH7 } from './hands-math467.ts';
import { CHINESE3, CHINESE5, ENGLISH3, ENGLISH5 } from './hands-words.ts';
import { CHINESE4, CHINESE6, CHINESE7, ENGLISH4, ENGLISH6, ENGLISH7 } from './hands-words467.ts';
import { rng } from './mathgen-core.ts';

export { judge, valueOf, written, type Hand } from './hands-core.ts';

const ALL: Readonly<Partial<Record<Subject, Readonly<Record<number, readonly HandSkill[]>>>>> = {
  chinese: { 3: CHINESE3, 4: CHINESE4, 5: CHINESE5, 6: CHINESE6, 7: CHINESE7 }, math: { 3: MATH3, 4: MATH4, 5: MATH5, 6: MATH6, 7: MATH7 },
  english: { 3: ENGLISH3, 4: ENGLISH4, 5: ENGLISH5, 6: ENGLISH6, 7: ENGLISH7 }, science: SCIENCE, social: SOCIAL,
};
/** 這個年級有哪些動手題；不是三到七年級就是空的 */
export const handSkills = (subject: Subject, grade: number): readonly HandSkill[] => ALL[subject]?.[grade] ?? [];

export function hand(subject: Subject, grade: number, skill: string, level: Difficulty, seed: number): Hand | undefined {
  const s = handSkills(subject, grade).find((x) => x.id === skill), makes = s?.make[level];
  if (!s || !makes?.length || !Number.isInteger(seed) || seed < 0 || seed >= SEEDS) return undefined;
  const key = `hand/${subject}/${grade}/${skill}/${level}/${seed}`, r = rng(key);
  for (let i = 0; i < 5000; i++) {
    const d = r.of(makes)(r);
    if (!d) continue;
    const { q, s: why, unitId = s.unitId, shown, accept, ...task } = d;
    return { ...(task as Task), id: `${subject}-g${grade}-gen-hand-${skill}-${level}-${`${seed}`.padStart(3, '0')}`, unitId, difficulty: level, prompt: neat(q), accept, shown, explanation: neat(why) };
  }
  throw new Error(`湊不出題目：${key}`);
}

const ID = /^([a-z]+)-g(\d)-gen-hand-([a-z]+)-([123])-(\d{3,6})$/;
/** 由題號還原動手題；不是動手題或技能已經不在了，回傳 undefined */
export function handById(id: string): { subject: Subject; grade: number; hand: Hand } | undefined {
  const [, subject, grade, skill, level, seed] = ID.exec(id) ?? [];
  if (!subject || !Object.hasOwn(ALL, subject)) return undefined;
  const h = hand(subject as Subject, Number(grade), skill!, Number(level) as Difficulty, Number(seed));
  return h?.id === id ? { subject: subject as Subject, grade: Number(grade), hand: h } : undefined;
}
/** 每種技能、每個難度各出 each 題 */
export const handBatch = (subject: Subject, grade: number, each: number, rnd: () => number): Hand[] =>
  handSkills(subject, grade).flatMap((s) => ([1, 2, 3] as const).filter((d) => s.make[d].length).flatMap((d) => Array.from({ length: each }, () => hand(subject, grade, s.id, d, Math.floor(rnd() * SEEDS))!)));
