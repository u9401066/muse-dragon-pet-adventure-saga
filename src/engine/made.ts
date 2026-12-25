/** 會自己出題的科目都登記在這裡。畫面與戰鬥只認這一份，不必知道是哪一支程式出的題 */
import type { Question } from '../content/schema.ts';
import type { Difficulty } from './battle.ts';
import { mathBatch, mathById } from './mathgen.ts';
import { scienceBatch, scienceById } from './sciencegen.ts';
import { socialBatch, socialById } from './socialgen.ts';

interface Maker {
  batch: (grade: number, per: number, rnd: () => number, levels?: Difficulty[]) => Question[];
  byId: (id: string) => Question | undefined;
}
/** 一科可以有好幾支，題號的技能名稱不可重複 */
const MAKERS: Readonly<Record<string, readonly Maker[]>> = {
  math: [{ batch: mathBatch, byId: mathById }],
  science: [{ batch: scienceBatch, byId: scienceById }],
  social: [{ batch: socialBatch, byId: socialById }],
};

export const SUBJECTS_MADE = Object.keys(MAKERS);
/** 每種技能、每個難度各現出幾題；還沒有出題程式的科目是空的 */
export const madeBatch = (subject: string, grade: number, per: number, rnd: () => number, levels?: Difficulty[]): Question[] =>
  (MAKERS[subject] ?? []).flatMap((m) => m.batch(grade, per, rnd, levels));

const ID = /^([a-z]+)-g(\d)-gen-/;
/** 由題號還原現出的題目；題庫裡的題號回傳 undefined */
export function madeById(id: string): { subject: string; grade: number; question: Question } | undefined {
  const [, subject, grade] = ID.exec(id) ?? [];
  for (const m of MAKERS[subject ?? ''] ?? []) { const question = m.byId(id); if (question) return { subject: subject!, grade: Number(grade), question }; }
  return undefined;
}
