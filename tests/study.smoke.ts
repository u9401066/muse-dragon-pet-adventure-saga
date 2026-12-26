/** Smoke：記到單元、隔幾天再遇到、弱的單元多一點（src/engine/study.ts） */
import { describe, expect, test } from 'bun:test';
import '../src/ui/packs-all.ts';
import type { Question } from '../src/content/schema.ts';
import { madeBatch } from '../src/engine/made.ts';
import { dueNow, kinOf, owedBy, pickSpread, reviewed, schedule, standing, STUDY, unitAfter, weightOf, type UnitRecord } from '../src/engine/study.ts';
import { apply } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { content, foes, lookup, owedQuestions, questionsFor } from '../src/ui/content.ts';

const run = (s: string): UnitRecord => [...s].reduce<UnitRecord | undefined>((u, c) => unitAfter(u, c === '1'), undefined)!;
const at = (day: string) => new Date(`${day}T04:00:00Z`);
const give = (s: SaveData, id: string, right: boolean, day: string): SaveData => { const q = lookup(id)!, r = apply(s, { type: 'answer', id, choice: right ? q.answer : (q.answer + 1) % 4 }, at(day), content); expect(r.refused).toBeNull(); return r.save; };

describe('單元紀錄', () => {
  test('只看最近十題；題數不夠不下判斷', () => {
    expect([standing(undefined), standing(run('111')), standing(run('111111')), standing(run('110010')), standing(run('0000001111111111'))]).toEqual(['unmet', 'few', 'firm', 'practising', 'firm']);
    expect(run('0000001111111111')).toEqual({ n: 16, ok: 10, run: '1111111111' });
    expect([weightOf(run('000111')), weightOf(run('110110'.repeat(2))), weightOf(run('1111111'))]).toEqual([STUDY.weight.shaky, STUDY.weight.middling, STUDY.weight.firm]);
  });
  test('弱的單元多抽，但同一單元不超過四成；題數不夠時照樣抽滿', () => {
    const q = (id: string, unitId: string) => ({ id, unitId } as Question), list = ['a', 'b', 'c', 'd', 'e'].flatMap((u) => Array.from({ length: 40 }, (_, i) => q(`${u}${i}`, u)));
    const n: Record<string, number> = {};
    for (let k = 0; k < 200; k++) { const got = pickSpread(list, 20, { a: run('000000'), b: run('111111'), c: run('111111'), d: run('111111'), e: run('111111') }, Math.random); expect(new Set(got.map((x) => x.id)).size).toBe(20); const a = got.filter((x) => x.unitId === 'a').length; expect(a).toBeLessThanOrEqual(8); for (const x of got) n[x.unitId] = (n[x.unitId] ?? 0) + 1; }
    expect(n['a']! / n['b']!).toBeGreaterThan(1.5);
    expect(pickSpread(list.slice(0, 40), 20, {}, Math.random).length).toBe(20);
  });
});

describe('隔幾天再遇到', () => {
  const plain = () => { const s = defaultSave('小騎士', 3); return s; };
  const bank = questionsFor(foes.find((f) => f.kind === 'stone' && f.level === 3)!, {}).find((q) => !q.id.includes('-gen-'))!.id;
  test('錯 → 補對 → 隔 1、3、7 天都對 → 學會', () => {
    let s = give(plain(), bank, false, '2026-12-01');
    expect([s.progress.wrongBook, s.progress.review]).toEqual([[bank], {}]);
    s = give(s, bank, true, '2026-12-01');
    expect([s.progress.wrongBook, s.progress.review]).toEqual([[], { [bank]: { step: 0, due: '2026-12-02' } }]);
    // 還沒到日子，答對不算
    expect(give(s, bank, true, '2026-12-01').progress.review).toEqual(s.progress.review);
    s = give(s, bank, true, '2026-12-05'); expect(s.progress.review[bank]).toEqual({ step: 1, due: '2026-12-08' });
    s = give(s, bank, true, '2026-12-08'); expect(s.progress.review[bank]).toEqual({ step: 2, due: '2026-12-15' });
    s = give(s, bank, true, '2026-12-15'); expect(s.progress.review).toEqual({});
  });
  test('中間答錯，回到錯題本從頭來過', () => {
    let s = give(give(plain(), bank, false, '2026-12-01'), bank, true, '2026-12-01');
    s = give(s, bank, false, '2026-12-02');
    expect([s.progress.wrongBook, s.progress.review]).toEqual([[bank], {}]);
  });
  test('現場出的題換數字也算；別的技能、別的難度不算', () => {
    const made = madeBatch('math', 3, 2, Math.random).filter((q) => q.id.includes('-gen-')), [a, b] = made.filter((q) => kinOf(q.id) === kinOf(made[0]!.id)), other = made.find((q) => kinOf(q.id) !== kinOf(a!.id))!;
    let s = give(give(plain(), a!.id, false, '2026-12-01'), a!.id, true, '2026-12-01');
    expect(give(s, other.id, true, '2026-12-03').progress.review[a!.id]!.step).toBe(0);
    s = give(s, b!.id, true, '2026-12-03'); expect(s.progress.review[a!.id]!.step).toBe(1);
  });
  test('第二次換同單元、同難度的另一題也算，第一次不算', () => {
    const about = (id: string) => ({ unit: 'u', difficulty: (id === 'z' ? 3 : 1) as 1 | 3 });
    expect([owedBy({ x: { step: 1, due: '2026-12-02' } }, 'y', about), owedBy({ x: { step: 0, due: '2026-12-02' } }, 'y', about), owedBy({ x: { step: 1, due: '2026-12-02' } }, 'z', about)]).toEqual(['x', undefined, undefined]);
  });
  test('名單有上限，先放掉最早的；到期的由舊到新', () => {
    let r = {}; for (let i = 0; i < STUDY.keep + 5; i++) r = schedule(r, `q${i}`, `2026-${String(1 + Math.floor(i / 28)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`);
    expect(Object.keys(r).length).toBe(STUDY.keep); expect('q0' in r).toBe(false);
    expect(dueNow({ a: { step: 0, due: '2026-12-05' }, b: { step: 0, due: '2026-12-02' }, c: { step: 0, due: '2026-12-09' } }, '2026-12-05')).toEqual(['b', 'a']);
    expect(reviewed({}, 'x', true, '2026-12-05')).toEqual({});
  });
  test('戰鬥裡出現的還題：同一科、已經到期、最多兩題，每一題都對得回名單', () => {
    const foe = foes.find((f) => f.kind === 'stone' && f.level === 3)!, ids = questionsFor(foe, {}).filter((q) => q.id.includes('-gen-')).slice(0, 4).map((q) => q.id);
    const review = Object.fromEntries([...ids, bank].map((id, i) => [id, { step: i % 2, due: i < 4 ? '2026-12-01' : '2027-01-01' }]));
    for (let i = 0; i < 30; i++) { const got = owedQuestions(foe, review, {}, '2026-12-10'); expect(got.length).toBeLessThanOrEqual(STUDY.perDuel); expect(got.length).toBeGreaterThan(0); for (const q of got) expect(owedBy(review, q.id, (id) => lookup(id))).toBeDefined(); }
    expect(owedQuestions(foes.find((f) => f.kind === 'sea')!, review, {}, '2026-12-10')).toEqual([]);
  });
});

test('舊存檔沒有這兩格也讀得進來；單元跟著答題記下來', () => {
  const old = JSON.parse(JSON.stringify(defaultSave('小騎士', 3))) as { progress: Record<string, unknown> }; delete old.progress['units']; delete old.progress['review'];
  const s = parseSave(old); expect([s.progress.units, s.progress.review]).toEqual([{}, {}]);
  const q = questionsFor(foes[0]!, {})[0]!, unit = lookup(q.id)!.unit!;
  expect(give(s, q.id, true, '2026-12-01').progress.units[unit]).toEqual({ n: 1, ok: 1, run: '1' });
});
