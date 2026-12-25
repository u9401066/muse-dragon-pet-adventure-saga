/** Smoke：戰鬥與解咒的題池，含現出的題目 */
import { describe, expect, test } from 'bun:test';
import { files } from '../src/content/banks.ts';
import { questionFileSchema } from '../src/content/schema.ts';
import { KIND_SUBJECT } from '../src/engine/foe.ts';
import { roadTales } from '../src/content/catalog.ts';
import { knowledge } from '../src/content/knowledge.ts';
import { isLost, madeBatch, recallBatch, SUBJECTS_MADE } from '../src/engine/made.ts';
import { draw, lostDue } from '../src/engine/duel.ts';
import { apply } from '../src/save/actions.ts';
import { defaultSave } from '../src/save/types.ts';
import '../src/ui/packs-all.ts';
import { content, foes, hardQuestions, lookup, questionsFor, recalled, toldIn } from '../src/ui/content.ts';

const made = (id: string) => id.includes('-gen-');
describe('題池', () => {
  test('每個對手都有足夠的題目，而且結算查得到', () => {
    for (const f of foes) { const pool = questionsFor(f, {}); expect(pool.length).toBeGreaterThan(20); for (const q of pool.filter((e) => e.type === 'choice')) expect(lookup(q.id)?.answer).toBe(q.answer as number); }
  });
  test('有出題程式的科目會混入現出的題目，其他科目不會', () => {
    for (const f of foes.filter((e) => e.level === 3 || e.level === 5)) expect(questionsFor(f, {}).some((q) => made(q.id))).toBe(SUBJECTS_MADE.includes(KIND_SUBJECT[f.kind]));
  });
  test('每一科都常遇到消失題，每個難度都有', () => {
    for (const kind of ['stone', 'paper', 'sea', 'wild', 'relic']) for (const level of [3, 5]) {
      const foe = foes.find((f) => f.kind === kind && f.level === level); if (!foe) continue;
      const pool = questionsFor(foe, {}), lost = pool.filter((q) => isLost(q.id));
      expect(new Set(lost.map((q) => q.difficulty)).size).toBe(3);
      expect(lost.length / pool.length).toBeGreaterThan(0.1); expect(lost.length / pool.length).toBeLessThan(0.45);
      for (const q of lost) expect(lookup(q.id)?.answer).toBe(q.answer as number);
    }
  });
  test('答錯的現出題會記進錯題本、再次出現，答對後劃掉且不佔存檔', () => { for (const kind of ['stone', 'paper', 'sea', 'wild', 'relic']) {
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

test('整科題庫都練習過，解咒仍出滿八題，而且只出沒看過的', () => {
  const banks = files.map(file => questionFileSchema.parse(file));
  for (const grade of [3, 5]) for (const subject of SUBJECTS_MADE) {
    const ids = banks.filter(b => b.grade === grade && b.subject === subject).flatMap(b => b.questions.map(q => q.id));
    const seen: Record<string, number> = Object.fromEntries(ids.map(id => [id, 1]));
    const pool = hardQuestions(grade, seen).filter(q => lookup(q.id)?.subject === subject), fresh = pool.filter(q => !seen[q.id]);
    expect(pool.length).toBe(8);
    // 現出的新題夠八題就全是新題；不夠時才由舊題補滿
    expect(fresh.length).toBe(Math.min(8, madeBatch(subject, grade, 1, Math.random, [3]).length));
  }
});

test('每場的前三題裡一定有消失題；沒有消失題的年級照常出題', () => {
  const foe = foes.find((f) => f.kind === 'wild' && f.level === 3)!, pool = questionsFor(foe, {});
  for (let round = 0; round < 60; round++) {
    const used = new Set<string>();
    for (let i = 0; i < 3; i++) used.add(draw(lostDue(pool, used, round % 3, isLost), used, 1, Math.random).id);
    expect(used.size).toBe(3); expect([...used].some(isLost)).toBe(true);
  }
  const plain = pool.filter((q) => !isLost(q.id));
  expect(lostDue(plain, new Set(), 0, isLost)).toBe(plain);
});

test('讀過的路邊故事會在同科同年級的戰鬥裡回來，沒讀過的不提', () => {
  const read = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, { ending: 'e1' }])), of = (kind: string, level: number) => foes.find((f) => f.kind === kind && f.level === level)!;
  const wild = of('wild', 5), story = read('w3-walking-pinecone', 'w5-letters-in-the-grass'), back = recalled(wild, story);
  expect(back.map((q) => toldIn(q, story)).sort()).toEqual(['會走的松果', '草叢裡的暗號'].sort());
  for (const q of back) { expect(lookup(q.id)?.answer).toBe(q.answer as number); expect(q.id.startsWith('science-g5-')).toBe(true); expect(toldIn(q, {})).toBeUndefined(); }
  expect(recalled(wild, {})).toEqual([]);
  expect(recalled(wild, { 'w3-walking-pinecone': { ending: null } })).toEqual([]);
  expect(recalled(of('stone', 5), story)).toEqual([]);
});
test('知識卡指到的路邊故事都存在，而且每一則都出得了題', () => {
  for (const k of knowledge) {
    const ids = [...new Set([...k.lost.cards, ...k.kinds.flatMap((x) => x.cards)].flatMap((c) => c.story ?? []))], story = Object.fromEntries(ids.map((id) => [id, { ending: 'e1' }]));
    for (const id of ids) { const back = recallBatch(k.subject, k.grade, (t) => t === id, Math.random); expect({ id, title: back[0] && toldIn(back[0], story) }).toEqual({ id, title: roadTales.find((t) => t.id === id)?.title }); }
  }
});
