/** Smoke：題庫整體的品質（docs/release-0.5.md 第一節）：量、單元、看圖題、猜不猜得到。選項位置每次出題都會重排，不必檢查 */
import { describe, expect, test } from 'bun:test';
import curriculum from '../data/curriculum.json';
import { files } from '../src/content/banks.ts';
import { questionFileSchema, type Question } from '../src/content/schema.ts';
import { type Asked, calc, doubtsIn, doubtsOf, seen, sums, unseen } from '../scripts/bank-doubts.ts';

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

describe('答案有沒有標錯一格（scripts/bank-doubts.ts）', () => {
  const all = files.flatMap((f) => questionFileSchema.parse(f).questions), found = doubtsIn(all);
  test('標的答案和解說對得上；對不上的先看題目，真的沒有錯才記到 data/bank-seen.tsv', () => {
    expect(unseen(found).map((d) => `${d.id} ${d.kind}：${d.say}`)).toEqual([]);
  });
  test('看過的那幾行都還用得上：標的答案或解說講的選項變了，就要重看', () => {
    expect(seen().filter(([id, say, why]) => !why || !found.some((d) => d.id === id && d.say === say)).map(([id]) => id)).toEqual([]);
  });
  test('故意標錯一格，大多數的數學題抓得到', () => {
    const math = all.filter((q) => q.id.startsWith('math') && q.choices && typeof q.answer === 'number' && !doubtsOf(q).length);
    const caught = math.filter((q) => doubtsOf({ ...q, answer: ((q.answer as number) + 1) % q.choices!.length }).length);
    expect(caught.length / math.length).toBeGreaterThan(0.6);
  });
  test('每一種對不上都認得；單位換算、餘數、比、故意舉的錯例子不會誤報', () => {
    const q = (more: Partial<Asked>): Asked => ({ id: 'x', prompt: '一共有幾個？', choices: ['12 個', '7 個', '3 個', '4 個'], answer: 0, explanation: '3 × 4 = 12（個）。', ...more }), kinds = (more: Partial<Asked>) => doubtsOf(q(more)).map((d) => d.kind);
    expect(kinds({})).toEqual([]);
    expect(kinds({ answer: 1 })).toEqual(['算出來是別的選項']);
    expect(kinds({ explanation: '3 × 4 = 13，所以是 12 個。' })).toEqual(['算式不對']);
    expect(kinds({ prompt: '3 × 4 = ？', choices: ['12', '7', '3', '4'], answer: 1, explanation: '要用乘的。' })).toEqual(['直接算的不一樣']);
    expect(kinds({ choices: ['1/2', '0.5', '2/3', '3/4'], explanation: '一半。' })).toEqual(['兩個選項一樣大']);
    expect(kinds({ choices: ['甲地', '甲地', '乙地', '丙地'], explanation: '甲地最高。' })).toEqual(['選項重複']);
    expect(kinds({ choices: ['牡丹社事件', '霧社事件', '中法戰爭', '郭懷一事件'], answer: 1, explanation: '這是牡丹社事件。霧社事件在 1930 年。' })).toEqual(['解說說的是別的選項']);
    expect(doubtsIn([q({}), q({ id: 'y', answer: 1, explanation: '數一數。' })]).map((d) => d.kind)).toEqual(['同一題兩種答案']);
    for (const say of ['1 公分 = 10 毫米。', '23 ÷ 4 = 5 … 3。', '36：48 = 3：4。', '5 支＝8×5＝40 元。', '1 − 1/3 = 2/3。', '2³ × 2² = 2⁵。']) expect(sums(say).filter((s) => !s.ok)).toEqual([]);
    expect([sums('1 公分 = 100 毫米。'), sums('23 ÷ 4 = 5 … 2。')].map(([s]) => s?.ok)).toEqual([false, false]);
    expect([calc('2又1/4 + 3/4'), calc('(8 + 5) × 2'), calc('5 ÷'), calc('x + 1')]).toEqual([3, 26, null, null]);
  });
});
