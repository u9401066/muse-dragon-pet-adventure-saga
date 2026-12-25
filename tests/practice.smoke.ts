/** 學科練習（docs/practice.md） */
import { expect, test } from 'bun:test';
import curriculum from '../data/curriculum.json';
import { apply } from '../src/save/actions.ts';
import { defaultSave, type Subject } from '../src/save/types.ts';
import { content, practiceQuestions } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';

const now = new Date('2026-12-25T00:00:00Z'), SUBJECTS: Subject[] = ['chinese', 'math', 'english', 'science', 'social'];
test('五科、三年級到國一都練得滿一回；單元有名字，題目都能作答', () => {
  const names = new Set(curriculum.subjects.flatMap((s) => s.units.map((u) => u.id)));
  for (const s of SUBJECTS) for (const g of [3, 4, 5, 6, 7]) {
    const all = practiceQuestions(s, g, null, 'all');
    expect(all.length, `${s} ${g}`).toBeGreaterThanOrEqual(10);
    expect([...new Set(all.map((q) => q.unitId))].filter((u) => !names.has(u)), `${s} ${g} 沒有名字的單元`).toEqual([]);
    for (const q of all) expect(q.choices?.[q.answer as number], q.id).toBeDefined();
  }
});
test('可以只練一個單元，或只練消失的知識', () => {
  const unit = practiceQuestions('math', 3, null, 'bank')[0]!.unitId;
  expect(practiceQuestions('math', 3, unit, 'all').every((q) => q.unitId === unit)).toBe(true);
  for (const s of SUBJECTS) expect(practiceQuestions(s, 5, null, 'lost').length, s).toBeGreaterThanOrEqual(10);
});
test('練習不給經驗和金幣，錯題照記', () => {
  const q = practiceQuestions('math', 3, null, 'bank')[0]!, right = q.answer as number, s = defaultSave(now.toISOString());
  const good = apply(s, { type: 'answer', id: q.id, choice: right, drill: true }, now, content);
  expect([good.save.dragon.xp, good.save.sylvie.knightXp, good.save.player.coins]).toEqual([s.dragon.xp, s.sylvie.knightXp, s.player.coins]);
  expect(apply(s, { type: 'answer', id: q.id, choice: (right + 1) % 4, drill: true }, now, content).save.progress.wrongBook).toContain(q.id);
});
