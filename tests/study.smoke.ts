/** Smoke：記到單元、隔幾天再遇到、弱的單元多一點（src/engine/study.ts） */
import { afterEach, describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import '../src/ui/packs-all.ts';
import type { Question } from '../src/content/schema.ts';
import { madeBatch } from '../src/engine/made.ts';
import { dueNow, kinOf, owedBy, pickSpread, reviewed, schedule, standing, STUDY, unitAfter, weightOf, type UnitRecord } from '../src/engine/study.ts';
import { apply } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import type { Backend } from '../src/save/book.ts';
import { content, foes, lookup, owedQuestions, questionsFor } from '../src/ui/content.ts';
import { Peek } from '../src/ui/Peek.tsx';
import { BOOKS, forgetMissed, hardest, KEY, MISSED, MOST, PER_BOOK, tallied, tally } from '../src/ui/tally.ts';
import { useShelf, type Shelf } from '../src/ui/useShelf.ts';
import { drawer, giveBack, lend } from './kit/borrow.ts';
import { onPage } from './page.ts';

afterEach(giveBack);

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

describe('每題答對率（src/ui/tally.ts）：只記在這臺裝置', () => {
  const [one, two] = questionsFor(foes.find((f) => f.kind === 'stone' && f.level === 3)!, {}).filter((q) => !q.id.includes('-gen-')).map((q) => q.id) as [string, string];
  const pick = (id: string, right: boolean) => ({ type: 'answer' as const, id, choice: right ? lookup(id)!.answer : (lookup(id)!.answer + 1) % 4 });
  const answer = (s: SaveData, id: string, right: boolean): SaveData => { const a = pick(id, right), r = apply(s, a, at('2026-12-01'), content); tally(s, a, r); return r.save; };
  test('只算每一本書第一次答；補對、再答一次都不算；現場出的題照種類合起來', () => {
    lend('localStorage', drawer());
    let s = answer(defaultSave('小騎士', 3), one, false);
    s = answer(answer(s, one, true), one, true); s = answer(s, two, true);
    expect(tallied()).toEqual({ [one]: [1, 0], [two]: [1, 1] });
    answer(defaultSave('另一本', 3), one, true); expect(tallied()[one]).toEqual([2, 1]);
    const [a, b] = madeBatch('math', 3, 6, Math.random).filter((q, _, all) => q.id.includes('-gen-') && all.some((o) => o.id !== q.id && kinOf(o.id) === kinOf(q.id))).sort((x, y) => (kinOf(x.id) < kinOf(y.id) ? -1 : 1));
    answer(answer(s, a!.id, true), b!.id, false); expect(tallied()[kinOf(a!.id)]).toEqual([2, 1]);
    expect(hardest(tallied()).map((r) => r.id)).not.toContain(two);
    expect(hardest({ x: [1, 0], y: [3, 0], z: [2, 1] }).map((r) => r.id)).toEqual(['y', 'x', 'z']);
  });
  test('答錯、到「寫錯的題」答對劃掉、又遇到同一題：還是只算第一次；別本書照算，書拿掉就一起忘記', () => {
    const rows = new Map<string, string>(); lend('localStorage', drawer(rows));
    const book = (id: string) => { const s = defaultSave('小騎士', 3); return { ...s, sync: { ...s.sync, book: id } }; };
    const strike = (s: SaveData): SaveData => { const a = { ...pick(one, true), strike: true as const }, r = apply(s, a, at('2026-12-01'), content); tally(s, a, r); return r.save; };
    const struck = strike(answer(book('甲'), one, false)); expect([struck.progress.wrongBook, struck.progress.seen[one]]).toEqual([[], undefined]);
    const s = answer(struck, one, true); expect(tallied()).toEqual({ [one]: [1, 0] });
    // 再錯一次、再劃掉，也還是同一次
    answer(strike(answer(struck, one, false)), one, true); expect(tallied()).toEqual({ [one]: [1, 0] });
    answer(book('乙'), one, true); expect(tallied()[one]).toEqual([2, 1]);
    expect(JSON.stringify(s)).not.toContain(MISSED); expect(JSON.parse(rows.get(MISSED)!)).toEqual({ 甲: [one] });
    forgetMissed('甲'); expect(JSON.parse(rows.get(MISSED)!)).toEqual({});
    // 不會越記越多；內容壞掉也照常答題
    rows.set(MISSED, JSON.stringify(Object.fromEntries(Array.from({ length: BOOKS }, (_, i) => [`b${i}`, Array.from({ length: PER_BOOK }, (_, k) => `q${k}`)]))));
    answer(book('b0'), one, false); answer(book('丙'), one, false);
    const kept = JSON.parse(rows.get(MISSED)!) as Record<string, string[]>; expect(Object.keys(kept)).toEqual(['b2', 'b3', 'b0', '丙']); expect([kept.b0!.length, kept.b0!.at(-1)]).toEqual([PER_BOOK, one]);
    rows.set(MISSED, '{壞掉'); answer(book('丁'), one, false); expect(JSON.parse(rows.get(MISSED)!)).toEqual({ 丁: [one] });
  });
  test('不能存、存滿了、原來的內容壞掉，都不影響答題；記太多時先放掉一直答對的', () => {
    lend('localStorage', drawer(new Map(), true)); expect(answer(defaultSave('小騎士', 3), one, true).progress.seen[one]).toBe(1);
    lend('localStorage', drawer(new Map([[KEY, '{壞掉']]))); expect(tallied()).toEqual({});
    const rows = new Map([[KEY, JSON.stringify(Object.fromEntries(Array.from({ length: MOST }, (_, i) => [`q${i}x`, i === 5 ? [1, 1] : [1, 0]])))]]); lend('localStorage', drawer(rows));
    answer(defaultSave('小騎士', 3), one, false);
    const left = tallied(); expect([Object.keys(left).length, 'q5x' in left, one in left]).toEqual([MOST, false, true]);
    expect(rows.get(KEY)!.length).toBeLessThan(150_000);
  });
  test('真的答一題：記在裝置上，存檔裡沒有；檢查面板看得到，「複製回報」不帶走', async () => {
    const rows = new Map<string, string>(), written: string[] = []; let shelf: Shelf | null = null, copied = '';
    lend('localStorage', drawer(rows)); lend('innerWidth', 390); lend('innerHeight', 844); lend('devicePixelRatio', 1);
    lend('navigator', { userAgent: '', platform: '', clipboard: { writeText: async (t: string) => { copied = t; } } });
    const backend: Backend = { where: 'device', read: async () => null, write: async (_, s) => { written.push(JSON.stringify(s)); }, remove: async () => undefined, aside: null };
    const Room = () => { shelf = useShelf(backend); return createElement(Peek, { read: () => null }); };
    await onPage(createElement(Room), async (doc, step) => {
      const press = (say: string) => step(() => [...doc.querySelectorAll('button')].find((b) => b.textContent!.startsWith(say))!.click());
      await step(() => shelf!.open(0, defaultSave('小騎士', 3)));
      await step(() => shelf!.act(pick(one, false))); await step(() => shelf!.book.current!.saveNow());
      expect(JSON.parse(rows.get(KEY)!)).toEqual({ [one]: [1, 0] });
      expect(written.length).toBeGreaterThan(0); expect(written.join('')).not.toContain('tally');
      await press('檢查'); expect(doc.body.textContent).not.toContain(one);
      await press('每題答對率'); expect(doc.body.textContent).toContain(`${one}　0／1`); expect(doc.body.textContent).toContain(lookup(one)!.right!);
      await press('複製回報'); expect(copied).toContain('【遊戲回報】'); expect(copied).not.toContain(one);
      shelf!.book.current!.close();
    });
  });
});
