/** 會自己出題的科目都登記在這裡。畫面與戰鬥只認這一份，不必知道是哪一支程式出的題 */
import type { Question } from '../content/schema.ts';
import type { Difficulty } from './battle.ts';
import { chineseBatch, chineseById } from './chinesegen.ts';
import { englishBatch, englishById } from './englishgen.ts';
import { SEEDS } from './gen.ts';
import { loreScience, loreSocial } from './loregen.ts';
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
  chinese: [{ batch: chineseBatch, byId: chineseById }],
  english: [{ batch: englishBatch, byId: englishById }],
  science: [{ batch: scienceBatch, byId: scienceById }, loreScience],
  social: [{ batch: socialBatch, byId: socialById }, loreSocial],
};

export const SUBJECTS_MADE = Object.keys(MAKERS);
/** 每種技能、每個難度各現出幾題；還沒有出題程式的科目是空的 */
export const madeBatch = (subject: string, grade: number, per: number, rnd: () => number, levels?: Difficulty[]): Question[] =>
  (MAKERS[subject] ?? []).flatMap((m) => m.batch(grade, per, rnd, levels));

/** 「少了什麼」的題目（docs/vanished.md）：技能名稱都叫 lost，或以 lore 開頭 */
export const isLost = (id: string): boolean => /-gen-(lost|lorelost|loreif)-/.test(id);
/** 消失題是這個世界的主題，題庫再大也要常遇到：每個難度另外多備 each 題 */
export function lostBatch(subject: string, grade: number, each: number, rnd: () => number): Question[] {
  const one = (MAKERS[subject] ?? []).flatMap((m) => m.batch(grade, 1, rnd).filter((q) => isLost(q.id)).map((q) => ({ m, q })));
  return ([1, 2, 3] as const).flatMap((d) => {
    const from = one.filter(({ q }) => q.difficulty === d);
    return from.length ? Array.from({ length: each }, (_, i) => { const { m, q } = from[i % from.length]!; return m.byId(q.id.replace(/\d+$/, `${Math.floor(rnd() * SEEDS)}`.padStart(3, '0')))!; }) : [];
  });
}

const LORE = { science: loreScience, social: loreSocial } as const;
/** 讀過的路邊故事，換一個樣子在戰鬥裡回來 */
export const recallBatch = (subject: string, grade: number, read: (story: string) => boolean, rnd: () => number): Question[] => (subject in LORE ? LORE[subject as keyof typeof LORE].recall(grade, read, rnd) : []);
/** 這一題問的事，在哪一則路邊故事裡 */
export const taleOf = (q: Question): string | undefined => { const s = q.id.split('-')[0]!; return s in LORE ? LORE[s as keyof typeof LORE].taleOf(q) : undefined; };

const ID = /^([a-z]+)-g(\d)-gen-/;
/** 由題號還原現出的題目；題庫裡的題號回傳 undefined */
export function madeById(id: string): { subject: string; grade: number; question: Question } | undefined {
  const [, subject, grade] = ID.exec(id) ?? [];
  for (const m of MAKERS[subject ?? ''] ?? []) { const question = m.byId(id); if (question) return { subject: subject!, grade: Number(grade), question }; }
  return undefined;
}
