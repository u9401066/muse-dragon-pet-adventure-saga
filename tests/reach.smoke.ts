/** 各科程度與抽題比例（docs/difficulty.md 第 2 節） */
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { gradeOf, levelAt, reachAfter, reachFrom, shares, TUNE } from '../src/engine/reach.ts';
import { KIND_SUBJECT } from '../src/engine/foe.ts';
import { apply } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { defaultSave, SUBJECTS } from '../src/save/types.ts';
import { content, foes, lookup, questionsFor } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';

/** 一個程度固定的孩子，連續答 n 題以後估成多少 */
const settle = (real: number, n: number) => {
  let r: number = TUNE.start, x = 7;
  const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    let pick = rnd(), grade = 3; for (const s of shares(r)) { grade = s.grade; if ((pick -= s.share) < 0) break; }
    const d = (1 + Math.floor(rnd() * 3)) as 1 | 2 | 3, chance = 0.25 + 0.75 / (1 + Math.exp(-TUNE.slope * (real - grade - (d - 2) * TUNE.step)));
    r = reachAfter(r, i, rnd() < chance, grade, d);
  }
  return r;
};

test('新的一本先出三年級、摻一點四年級；程度高了就往上移，比例合計是 1', () => {
  const first = shares(TUNE.start);
  expect(first.map((s) => s.grade)).toEqual([3, 4]); expect(first[0]!.share).toBeGreaterThan(0.65);
  for (let r = 3; r <= 7; r += 0.1) { const all = shares(r); expect(all.reduce((n, s) => n + s.share, 0)).toBeCloseTo(1); expect(all.length).toBeLessThanOrEqual(3); expect(all.some((s) => s.grade === levelAt(r))).toBe(true); }
});
test('六年級的孩子開新書，三十題左右就遇到自己程度的題；三年級的孩子不會被推上去', () => {
  expect(settle(6.2, 30)).toBeGreaterThan(5); expect(settle(3.2, 60)).toBeLessThan(4.3); expect(settle(6.2, 90)).toBeLessThan(7.01);
});
test('戰鬥的題照比例混年級，學科不變；沒有給程度就出對手自己的年級', () => {
  for (const foe of [3, 5].flatMap((l) => foes.filter((f) => f.level === l).slice(0, 6))) for (const reach of [3.2, 4.5, 6.8]) {
    const pool = questionsFor(foe, {}, [], {}, reach), want = shares(reach);
    expect(pool.length).toBeGreaterThan(20);
    for (const q of pool) expect(lookup(q.id)?.subject).toBe(KIND_SUBJECT[foe.kind]);
    for (const { grade, share } of want) expect(Math.abs(pool.filter((q) => gradeOf(q.id) === grade).length / pool.length - share)).toBeLessThan(0.25);
    expect(pool.every((q) => want.some((w) => w.grade === gradeOf(q.id)))).toBe(true);
  }
});
test('答題只動那一科；重做同一題不算；劇情題不算', () => {
  const s = defaultSave(), foe = foes.find((f) => f.kind === 'stone' && f.level === 3)!, q = questionsFor(foe, {}).find((e) => !e.id.includes('-gen-'))!;
  const one = apply(s, { type: 'answer', id: q.id, choice: q.answer as number }, new Date(), content).save;
  expect(one.progress.subjects.math.reach).toBeGreaterThan(TUNE.start);
  for (const x of SUBJECTS.filter((e) => e !== 'math')) expect(one.progress.subjects[x].reach).toBe(TUNE.start);
  const two = apply(one, { type: 'answer', id: q.id, choice: q.answer as number }, new Date(), content).save;
  expect(two.progress.subjects.math.reach).toBe(one.progress.subjects.math.reach);
  expect(gradeOf('m7-who-missed-it-b21-2')).toBeUndefined();
});
test('舊存檔照讀的那一卷和成績換算；走山路的存檔原地續讀', () => {
  const old = JSON.parse(readFileSync('dev-saves/midgame.json', 'utf-8')), now = parseSave(old);
  for (const x of SUBJECTS) expect(now.progress.subjects[x].reach).toBeGreaterThanOrEqual(4.6);
  expect(now.progress.flags).toContain('volume-5'); expect(now.player.grade).toBe(5);
  expect(reachFrom(5, { answered: 40, correct: 38 })).toBe(5.4);
  // 讀到第四卷，程度不會跟著一起升
  const up = apply(defaultSave(), { type: 'grade', grade: 4 }, new Date(), content).save;
  expect(up.progress.subjects.math.reach).toBe(TUNE.start);
});
