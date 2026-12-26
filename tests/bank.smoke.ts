/** Smoke：題庫整體的品質（docs/release-0.5.md 第一節）：量、單元、看圖題、猜不猜得到。選項位置每次出題都會重排，不必檢查 */
import { describe, expect, test } from 'bun:test';
import curriculum from '../data/curriculum.json';
import { files } from '../src/content/banks.ts';
import { questionFileSchema, type Question } from '../src/content/schema.ts';

const SUBJECTS = ['chinese', 'math', 'english', 'science', 'social'] as const, GRADES = [3, 4, 5, 6, 7];
const bank = new Map<string, Question[]>();
for (const f of files) { const b = questionFileSchema.parse(f), key = `${b.subject}-${b.grade}`; bank.set(key, [...(bank.get(key) ?? []), ...b.questions.filter((q) => q.status === 'published' && q.type === 'choice')]); }
const each = SUBJECTS.flatMap((s) => GRADES.map((g) => [`${s}-${g}`, s, g] as const));
/** 正解是唯一最長的選項 */
const longest = (q: Question): boolean => q.choices!.every((c, i) => i === q.answer || c.length < q.choices![q.answer as number]!.length);

describe('題庫', () => {
  test.each(each)('%s：至少兩百題，猜最長的選項不划算', (key) => {
    const qs = bank.get(key)!;
    expect(qs.length).toBeGreaterThanOrEqual(200);
    expect(qs.filter(longest).length / qs.length).toBeLessThanOrEqual(0.3);
  });
  test('每一題都歸在真正的單元，每個單元至少二十五題', () => {
    const count = new Map<string, number>();
    for (const q of [...bank.values()].flat()) count.set(q.unitId, (count.get(q.unitId) ?? 0) + 1);
    const units = curriculum.subjects.filter((s) => (SUBJECTS as readonly string[]).includes(s.id)).flatMap((s) => s.units).filter((u) => u.grades.some((g) => GRADES.includes(g)));
    expect(units.filter((u) => (count.get(u.id) ?? 0) < 25).map((u) => `${u.id} ${count.get(u.id) ?? 0}`)).toEqual([]);
    expect([...count.keys()].filter((id) => !units.some((u) => u.id === id))).toEqual([]);
  });
  test.each(each.filter(([, s]) => s === 'math' || s === 'science' || s === 'social'))('%s：至少二十題要看圖才會答', (key) => { expect(bank.get(key)!.filter((q) => q.figure).length).toBeGreaterThanOrEqual(20); });
});
