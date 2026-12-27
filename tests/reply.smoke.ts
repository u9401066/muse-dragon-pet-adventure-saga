/** Smoke：讀錯了以後怎麼辦——指到哪一段、寫錯的題翻得回原文、答完讀屏聽得到（docs/reading.md、docs/access.md） */
import { afterEach, describe, expect, test } from 'bun:test';
import * as React from 'react';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/ui/packs-all.ts';
import { mathQuestion } from '../src/engine/mathgen.ts';
import { spotOf, type Spot } from '../src/engine/spot.ts';
import { logged, tried } from '../src/engine/tries.ts';
import { apply } from '../src/save/actions.ts';
import { batchSchema } from '../src/save/server.ts';
import { defaultSave } from '../src/save/types.ts';
import { content, pageOf, practiceQuestions, readings, scripts } from '../src/ui/content.ts';
import { useBack } from '../src/ui/back.ts';
import { useNext, useSheetFocus } from '../src/ui/focus.ts';
import { Missed } from '../src/ui/Journal.tsx';
import { Choices } from '../src/ui/Quiz.tsx';
import { Page } from '../src/ui/StoryPanel.tsx';

const none = () => undefined;
const asked = [...scripts.flatMap((s) => Object.values(s.nodes)).flatMap((n) => (n.type === 'passage' ? n.questions.map((q) => ({ text: n.text, q })) : [])), ...readings.flatMap((r) => r.questions.map((q) => ({ text: r.text, q })))];
const book = (...wrong: string[]) => { const s = defaultSave(); s.progress.wrongBook = wrong; return s; };

describe('答案在哪一段附近', () => {
  const q = { prompt: '橋為什麼不能走？', choices: ['木板鬆了', '下雪'], answer: 0 }, text = '早上很冷。\n\n守橋人說：「第三塊木板鬆了，先別過去。」\n\n大家只好坐船。';
  test('解說引用了原文，就用那一句找，標點不同也算', () => expect(spotOf(text, { ...q, explanation: '他說「第三塊木板鬆了先別過去」，所以不能走。' })).toEqual({ at: 1, by: 'answer' }));
  test('沒有引用就挑字最像的一段；都不像，寧可不指', () => {
    expect(spotOf(text, { ...q, explanation: '守橋人發現第三塊木板鬆了。' })).toEqual({ at: 1, by: 'answer' });
    expect(spotOf(text, { prompt: '這篇在說什麼？', choices: ['要小心'], answer: 0, explanation: '整篇讀完才知道。' })).toBeUndefined();
    expect(spotOf('只有一段。', { ...q, explanation: '「只有一段」' })).toBeUndefined();
  });
  test('只有題目引用的句子對得到，不可以說答案在那裡', () => {
    const who = '守橋人叫大家走另一條路。\n\n我心裡想，好險。\n\n媽媽說：「還好有他。」';
    expect(spotOf(who, { prompt: '「還好有他」，說的是誰？', choices: ['守橋人', '媽媽'], answer: 0, explanation: '沒有他，大家就會掉下去。' })).toEqual({ at: 2, by: 'asked' });
  });
  test('真的指錯過的題：指到答案那一段，或老實說只是題目的那句話', () => {
    const at = (id: string) => { const a = asked.find((x) => x.q.id === id)!; return spotOf(a.text, a.q); };
    // 題目引的是最後一段，答案在前面的名單或紙條裡
    for (const id of ['q6-pumpkin-queue-p01-1', 'q6-pumpkin-queue-p01-2', 'q6-boots-for-spring-p01-2']) expect(at(id), id).toEqual({ at: 1, by: 'answer' });
    // 答案要自己比，或在另一篇
    expect(at('m7-pass-the-papers-p2-2')).toEqual({ at: 2, by: 'asked' }); expect(at('m5-window-room-p03-3')).toEqual({ at: 3, by: 'asked' });
    // 解說順口引用了別段的話：答案那一段緊接著，就從前面那一段看起
    expect(at('q3-wet-prints-p01-3')).toEqual({ at: 6, by: 'answer' }); expect(at('m3-what-to-write-p02-2')).toEqual({ at: 1, by: 'answer' });
    // 隔得遠，兩邊都有道理，就不指
    expect(at('q5-eleven-donkeys-p01-4')).toBeUndefined();
    // 「描了兩遍」就在第七段（從 0 起算）；信開頭的「費茲爵士：」不算答案
    expect(at('read-r5-006-1')).toEqual({ at: 7, by: 'answer' });
  });
  test('全作的閱讀題，七成以上指得出來，六成以上指得到答案', () => {
    const spots = asked.map(({ text, q }) => spotOf(text, q));
    expect(asked.length).toBeGreaterThan(4000);
    expect(spots.filter(Boolean).length / asked.length).toBeGreaterThan(0.7);
    expect(spots.filter((s) => s?.by === 'answer').length / asked.length).toBeGreaterThan(0.6);
  });
  test('翻回文章時說明白，但不標句子', () => {
    const page = (spot?: Spot) => renderToStaticMarkup(h(Page, { node: { title: '橋', text }, done: '回到題目', onDone: none, ...(spot !== undefined && { spot }) }));
    const right = page({ at: 1, by: 'answer' }), source = page({ at: 1, by: 'asked' });
    expect(right).toContain('答案在這一段附近');
    expect(right).toContain('data-p="1"');
    expect(right).not.toContain('<mark');
    expect(source).toContain('題目說的那句話在這一段，答案不一定也在這裡'); expect(source).not.toContain('答案在這一段附近');
    expect(page()).not.toContain('這一段');
  });
});

describe('錯幾次就翻開解說', () => {
  test('第一次錯，請他再讀；第二次才對也是答對；第二次還是錯，就翻開解說', () => {
    expect(tried([], 2)).toEqual({ missed: 0, right: false, done: false });
    expect(tried([2], 2)).toEqual({ missed: 0, right: true, done: true });
    expect(tried([0], 2)).toEqual({ missed: 1, right: false, done: false });
    expect(tried([0, 2], 2)).toEqual({ missed: 1, right: true, done: true });
    expect(tried([0, 1], 2)).toEqual({ missed: 2, right: false, done: true });
  });
  test('只有第一次列入紀錄；從寫錯的題翻回來，第二次答對再劃掉', () => {
    expect([logged([], 2, 2, false), logged([], 0, 2, false), logged([], 0, 2, true)]).toEqual(['first', 'first', 'first']);
    expect([logged([0], 2, 2, false), logged([0], 1, 2, true)]).toEqual([null, null]);
    expect(logged([0], 2, 2, true)).toBe('strike');
  });
});

/** 只給這一個 hook 用的 React：記住它要做的事，再叫它做 */
function hooked<T>(hook: () => T): { got: T; run: () => void } {
  const inner = (React as unknown as Record<string, { H: unknown }>).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE!, was = inner.H, jobs: (() => unknown)[] = [];
  inner.H = { useRef: (current: unknown) => ({ current }), useEffect: (job: () => unknown) => { jobs.push(job); } };
  try { return { got: hook(), run: () => jobs.forEach((job) => { job(); }) }; } finally { inner.H = was; }
}
describe('焦點與 Esc', () => {
  const g = globalThis as { document?: unknown; window?: unknown }, was = { document: g.document, window: g.window };
  afterEach(() => { Object.assign(g, was); });
  test('答完把焦點移到「下一題」；還沒答完不動；按住 Enter 不放不會連著按', () => {
    let on = 0; const button = { focus: () => { on++; } } as HTMLButtonElement;
    const go = (ready: boolean) => { const { got, run } = hooked(() => useNext(ready)); got.ref.current = button; run(); return got; };
    go(false); expect(on).toBe(0); const next = go(true); expect(on).toBe(1);
    let held = 0; const press = (repeat: boolean) => next.onKeyDown({ repeat, preventDefault: () => { held++; } } as never);
    press(false); expect(held).toBe(0); press(true); expect(held).toBe(1);
  });
  /** 開著面板的畫面：App 裡管焦點和管返回的一起裝上。每按一顆關閉鈕，那一層就不見 */
  const opened = (...layers: string[]) => {
    const clicks: string[] = [], heard: ((e: object) => void)[] = [], quiet = { addEventListener: () => undefined, removeEventListener: () => undefined };
    const keys = () => layers.map((id) => ({ dataset: { back: 'true' }, closest: () => null, click: () => { clicks.push(id); layers = layers.filter((x) => x !== id); } }));
    const hear = (what: string, f: (e: object) => void) => { if (what === 'keydown') heard.push(f); };
    g.document = { ...quiet, addEventListener: hear, body: null, activeElement: null, querySelector: () => null, querySelectorAll: (s: string) => (/data-(back|esc)/.test(s) ? keys() : []) };
    g.window = { ...quiet, addEventListener: hear, history: { state: null, length: 1, go: () => undefined, pushState: () => undefined } };
    hooked(() => { useSheetFocus({ kind: 'bag' }); useBack(true, () => clicks.push('再按一次就離開')); }).run();
    return { clicks, press: (key: string, target: object = { matches: () => false }) => heard.forEach((f) => f({ key, target, preventDefault: () => undefined })) };
  };
  test('面板裡又翻開一張：Esc 按一次只關最上面那一張，不會兩張一起關', () => {
    const { clicks, press } = opened('行囊', '物品卡');
    press('Enter'); expect(clicks).toEqual([]);
    press('Escape'); expect(clicks).toEqual(['物品卡']);
    press('Escape'); expect(clicks).toEqual(['物品卡', '行囊']);
  });
  test('正在打字時，Esc 先離開輸入框', () => {
    const { clicks, press } = opened('面板'); let left = 0;
    press('Escape', { matches: () => true, blur: () => { left++; } }); expect([left, clicks.length]).toEqual([1, 0]);
    press('Escape'); expect(clicks).toEqual(['面板']);
  });
});

describe('寫錯的題', () => {
  const story = asked[0]!.q, short = readings.find((r) => r.genre !== 'letter')!.questions[0]!, bank = practiceQuestions('math', 3, null, 'bank')[0]!, made = mathQuestion(3, 'add', 1, 7);
  const html = (...ids: string[]) => renderToStaticMarkup(h(Missed, { save: book(...ids), onOpen: none }));
  test('文章題有「翻回那一頁」，別的題沒有', () => {
    expect(html(story.id, short.id).match(/>翻回那一頁</g)).toHaveLength(2);
    expect(html(bank.id, made.id)).not.toContain('翻回那一頁');
  });
  test('不再說每一題都會自己回來', () => {
    const says = html(story.id);
    expect(says).not.toContain('過幾天，它會換個樣子再來找你');
    expect(says).toContain('文章題、聽寫和動手題不會自己回來');
  });
  test('翻回去的是原文，只再答那一題', () => {
    for (const { text, q } of asked) { const p = pageOf(q.id)!; expect(p.node.text, q.id).toBe(text); expect(p.node.questions.map((x) => x.id)).toEqual([q.id]); }
    expect(pageOf(bank.id)).toBeUndefined();
  });
  test('讀錯記進錯題本、不扣東西；翻回去答對就劃掉，不給經驗金幣，也不排進複習', () => {
    const before = defaultSave(), miss = (story.answer + 1) % story.choices.length, now = new Date('2026-12-27T04:00:00Z');
    const wrong = apply(before, { type: 'answer', id: story.id, choice: miss }, now, content);
    expect(wrong.save.progress.wrongBook).toEqual([story.id]);
    expect([wrong.gains.xp, wrong.gains.coins, wrong.save.player.coins]).toEqual([0, 0, before.player.coins]);
    const right = apply(wrong.save, { type: 'answer', id: story.id, choice: story.answer, drill: true }, now, content);
    expect(right.save.progress.wrongBook).toEqual([]);
    expect(right.save.progress.review).toEqual({});
    expect([right.gains.xp, right.gains.coins]).toEqual([0, 0]);
  });
  test('翻回去先錯後對，那一條也劃掉；學習紀錄只算第一次', () => {
    const now = new Date('2026-12-27T04:00:00Z'), miss = (story.answer + 1) % story.choices.length, answer = { type: 'answer', id: story.id, drill: true } as const;
    const first = apply(book(story.id), { ...answer, choice: miss }, now, content).save;
    expect(first.progress.wrongBook).toEqual([story.id]);
    const { save, gains } = apply(first, { ...answer, choice: story.answer, strike: true }, now, content);
    expect(save.progress.wrongBook).toEqual([]);
    expect({ ...save.progress, wrongBook: [] }).toEqual({ ...first.progress, wrongBook: [] });
    expect([gains.xp, gains.coins]).toEqual([0, 0]);
    expect(apply(first, { ...answer, choice: miss, strike: true }, now, content).save.progress.wrongBook).toEqual([story.id]);
    expect(batchSchema.parse({ id: 'b', actions: [{ ...answer, choice: story.answer, strike: true }] }).actions[0]).toHaveProperty('strike', true);
  });
});

describe('規則消失的題', () => {
  const show = (picked: number, real?: string) => renderToStaticMarkup(h(Choices, { choices: ['576', '352', '99', '46'], answer: 0, picked: [picked], done: true, once: true, onPick: none, ...(real && { real }) }));
  test('照錯的規則算出來的數字，不寫「正確」', () => {
    const html = show(0, '352');
    expect(html).not.toContain('<b>正確</b>');
    expect(html).toContain('576<b>答案：還沒回來時是這個</b>');
    expect(html).toContain('352<b>回來以後才是這個</b>');
    expect(show(1, '352')).toContain('352<b>你的答案。回來以後才是這個</b>');
  });
  test('平常的題照舊', () => expect(show(0)).toContain('576<b>正確</b>'));
});
