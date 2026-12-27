/** Smoke：讀錯了以後怎麼辦——指到哪一段、寫錯的題翻得回原文、答完讀屏聽得到（docs/reading.md、docs/access.md） */
import { describe, expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/ui/packs-all.ts';
import { mathQuestion } from '../src/engine/mathgen.ts';
import { spotOf } from '../src/engine/spot.ts';
import { apply } from '../src/save/actions.ts';
import { defaultSave } from '../src/save/types.ts';
import { content, pageOf, practiceQuestions, readings, scripts } from '../src/ui/content.ts';
import { Missed } from '../src/ui/Journal.tsx';
import { Choices } from '../src/ui/Quiz.tsx';
import { Page } from '../src/ui/StoryPanel.tsx';

const none = () => undefined;
const asked = [...scripts.flatMap((s) => Object.values(s.nodes)).flatMap((n) => (n.type === 'passage' ? n.questions.map((q) => ({ text: n.text, q })) : [])), ...readings.flatMap((r) => r.questions.map((q) => ({ text: r.text, q })))];
const book = (...wrong: string[]) => { const s = defaultSave(); s.progress.wrongBook = wrong; return s; };

describe('答案在哪一段附近', () => {
  const q = { prompt: '橋為什麼不能走？', choices: ['木板鬆了', '下雪'], answer: 0 }, text = '早上很冷。\n\n守橋人說：「第三塊木板鬆了，先別過去。」\n\n大家只好坐船。';
  test('解說引用了原文，就用那一句找，標點不同也算', () => expect(spotOf(text, { ...q, explanation: '他說「第三塊木板鬆了先別過去」，所以不能走。' })).toBe(1));
  test('沒有引用就挑字最像的一段；都不像，寧可不指', () => {
    expect(spotOf(text, { ...q, explanation: '守橋人發現第三塊木板鬆了。' })).toBe(1);
    expect(spotOf(text, { prompt: '這篇在說什麼？', choices: ['要小心'], answer: 0, explanation: '整篇讀完才知道。' })).toBeUndefined();
    expect(spotOf('只有一段。', { ...q, explanation: '「只有一段」' })).toBeUndefined();
  });
  test('全作的閱讀題，七成以上指得出來', () => {
    expect(asked.length).toBeGreaterThan(4000);
    expect(asked.filter(({ text, q }) => spotOf(text, q) !== undefined).length / asked.length).toBeGreaterThan(0.7);
  });
  test('翻回文章時說明白，但不標句子', () => {
    const page = (spot?: number) => renderToStaticMarkup(h(Page, { node: { title: '橋', text }, done: '回到題目', onDone: none, ...(spot !== undefined && { spot }) }));
    expect(page(1)).toContain('答案在這一段附近');
    expect(page(1)).toContain('data-p="1"');
    expect(page(1)).not.toContain('<mark');
    expect(page()).not.toContain('答案在這一段附近');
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
