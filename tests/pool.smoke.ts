/** Smoke：戰鬥與解咒的題池，含現出的題目 */
import { describe, expect, test } from 'bun:test';
import { files } from '../src/content/banks.ts';
import { questionFileSchema } from '../src/content/schema.ts';
import { KIND_SUBJECT } from '../src/engine/foe.ts';
import { SUBJECTS_MADE } from '../src/engine/made.ts';
import { apply } from '../src/save/actions.ts';
import { defaultSave } from '../src/save/types.ts';
import '../src/ui/packs-all.ts';
import { content, foes, hardQuestions, lookup, questionsFor } from '../src/ui/content.ts';

const made = (id: string) => id.includes('-gen-');
describe('題池', () => {
  test('每個對手都有足夠的題目，而且結算查得到', () => {
    for (const f of foes) { const pool = questionsFor(f, {}); expect(pool.length).toBeGreaterThan(20); for (const q of pool.filter((e) => e.type === 'choice')) expect(lookup(q.id)?.answer).toBe(q.answer as number); }
  });
  test('有出題程式的科目會混入現出的題目，其他科目不會', () => {
    for (const f of foes.filter((e) => e.level === 3 || e.level === 5)) expect(questionsFor(f, {}).some((q) => made(q.id))).toBe(SUBJECTS_MADE.includes(KIND_SUBJECT[f.kind]));
  });
  test('答錯的現出題會記進錯題本、再次出現，答對後劃掉且不佔存檔', () => { for (const kind of ['stone', 'wild', 'relic']) {
    const foe = foes.find((f) => f.kind === kind && f.level === 3)!, q = questionsFor(foe, {}).find((e) => made(e.id))!, now = new Date('2026-12-24T12:00:00Z');
    const bad = apply(defaultSave(now.toISOString()), { type: 'answer', id: q.id, choice: ((q.answer as number) + 1) % 4 }, now, content).save;
    expect(bad.progress.wrongBook).toEqual([q.id]);
    expect(questionsFor(foe, {}, bad.progress.wrongBook).at(-1)?.prompt).toBe(q.prompt);
    const good = apply(bad, { type: 'answer', id: q.id, choice: q.answer as number }, now, content).save;
    expect(good.progress.wrongBook).toEqual([]);
    expect(good.progress.seen[q.id]).toBeUndefined();
  } });
  test('解咒只出最難的題，五科都有', () => {
    for (const g of [3, 5]) { const pool = hardQuestions(g, {}); expect(pool.every((q) => q.difficulty === 3)).toBe(true); expect(new Set(pool.map((q) => lookup(q.id)!.subject)).size).toBe(5); }
  });
});

test('整科都練習過仍可輪到，僅剩的一題新題也會保留', () => {
  const banks = files.map(file => questionFileSchema.parse(file));
  for (const grade of [3, 5]) {
    const ids = banks.filter(b => b.grade === grade && b.subject === 'english').flatMap(b => b.questions.map(q => q.id));
    const seen: Record<string, number> = Object.fromEntries(ids.map(id => [id, 1]));
    const old = hardQuestions(grade, seen).filter(q => lookup(q.id)?.subject === 'english');
    expect(old.length).toBe(8);
    delete seen[old[0]!.id];
    expect(hardQuestions(grade, seen).some(q => q.id === old[0]!.id)).toBe(true);
  }
});
