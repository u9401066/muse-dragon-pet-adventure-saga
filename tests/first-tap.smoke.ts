/** 野外一碰到就換成題目：手指還在點地圖，第一下不可以算作答（src/ui/battle/first-tap.ts） */
import { expect, test } from 'bun:test';
import { createElement as h } from 'react';
import type { Question } from '../src/content/schema.ts';
import { BattlePanel } from '../src/ui/BattlePanel.tsx';
import { firstTap, LONGEST, RUSH, SETTLE } from '../src/ui/battle/first-tap.ts';
import type { BattleProps } from '../src/ui/battle/props.ts';
import { foeById } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';
import { onPage, Phone } from './page.ts';

/** 舞臺只要不出錯就好，不看它畫什麼 */
const any: unknown = new Proxy(() => undefined, { get: (_, k) => (k === Symbol.toPrimitive ? () => 1 : any), apply: () => any });
const gains = { xp: 0, coins: 0, berries: 0, items: [], level: 0 };

test('規則：剛換上來不算，還在連點也不算；停一下再點才開始，緊接著的第二下不算作答', () => {
  const tap = firstTap(1000);
  expect([1057, 1000 + SETTLE - 1, 1000 + SETTLE + RUSH - 10].map(tap)).toEqual(['wait', 'wait', 'wait']);
  const go = 1000 + SETTLE + 2 * RUSH;
  expect([go, go + 200, go + RUSH, go + RUSH + 50].map(tap)).toEqual(['start', 'wait', 'pass', 'pass']);
  // 從頭到尾連點不停的，也不會一直沒反應
  const mash = firstTap(0), all = Array.from({ length: 40 }, (_, i) => mash(i * 100));
  expect([all.indexOf('start') * 100, all.indexOf('pass') * 100]).toEqual([LONGEST, LONGEST + RUSH]);
});

test('畫面一出來就點到選項：不算作答；看好了再點一下，開始；再點選項才算。限時、不限時都一樣', async () => {
  const was = performance.now.bind(performance), start = was(); let ahead = 0;
  performance.now = () => start + ahead;
  try {
    for (const time of ['standard', 'off'] as const) {
      const said: Question[] = [], props = { world: { battleScene: any } as BattleProps['world'], foe: foeById('old-treant'), team: { perks: {}, arts: [], stage: 'hatchling', sylvieLevel: 1, level: 1, solo: false, mastery: 1, force: {}, attuned: [] } as unknown as BattleProps['team'],
        grade: 3, time, start: { stars: 0, shield: false, kept: 0 } as unknown as BattleProps['start'], growth: { name: '小龍', xp: 0 }, road: true, most: 2 as const, friend: false, seen: {}, wrong: [], tools: { hint: 0, heal: 0 },
        onUse: () => false, onAnswer: (q: Question) => { said.push(q); return gains as never; }, onWin: () => gains as never, onEnd: () => undefined, onQuit: () => undefined } satisfies BattleProps;
      await onPage(h(Phone, null, h(BattlePanel, props)), async (doc, step) => {
        const choice = () => doc.querySelector<HTMLButtonElement>('.choice')!, note = () => doc.querySelector('.note')?.textContent ?? '';
        expect(note()).toContain('慢慢看');
        ahead += 57; await step(() => choice().click()); ahead += 200; await step(() => choice().click());
        expect([said.length, note().includes('慢慢看')]).toEqual([0, true]);
        ahead += SETTLE; await step(() => choice().click());
        expect([said.length, note()]).toEqual([0, '']);
        ahead += 1000; await step(() => choice().click());
        expect(said.length).toBe(1);
      });
      // 「離開」不受影響
      await onPage(h(Phone, null, h(BattlePanel, props)), async (doc, step) => { await step(() => doc.querySelector<HTMLButtonElement>('.quit')!.click()); expect(doc.querySelector('.ask-quit')).toBeTruthy(); });
    }
  } finally { performance.now = was; }
});
