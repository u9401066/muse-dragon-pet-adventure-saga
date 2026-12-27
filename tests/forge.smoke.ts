/** 路砧、行囊和商店說的話，要和真的做到的事一樣（docs/forge.md） */
import { readFileSync } from 'node:fs';
import { expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AnvilWork, ItemFrame } from '../assets/ui/kit.tsx';
import type { Gear } from '../src/content/schema.ts';
import { FORGE, forgeMax } from '../src/engine/gear.ts';
import { itemById } from '../src/ui/content.ts';
import { FINISH, standing, WORK } from '../src/ui/Forge.tsx';

const gear = (id: string) => itemById(id) as Gear, sword = gear('mill-blade'), shield = gear('flood-board-shield');

test('鐵砧上寫的字，就是剛做完的那一種；鑲過邊的外框和刻過銘的不一樣', () => {
  expect(WORK.map((action) => renderToStaticMarkup(h(AnvilWork, { action, anvil: 'anvil.webp' })).match(/<strong>(.+?)<\/strong>/)?.[1])).toEqual(FORGE.map((f) => f.name));
  const frames = FINISH.map((state) => renderToStaticMarkup(h(ItemFrame, { state, name: '劍', children: h('i') })).match(/aria-label="劍，(.+?)"/)?.[1]);
  expect(frames).toEqual(['平常', '打磨過', '刻銘過', '鑲過邊']);
  const css = readFileSync(`${import.meta.dir}/../assets/ui/kit.css`, 'utf-8');
  for (const state of FINISH.slice(1)) expect(css).toContain(`[data-finish="${state}"]`);
});
test('打完會說還能不能再打：最早那幾件兩次到底，其他的三次到底', () => {
  expect([forgeMax(sword), forgeMax(shield)]).toEqual([2, 3]);
  expect([0, 1, 2].map((n) => standing(sword, n))).toEqual(['還沒有打磨過。', '打磨過一次，還可以刻銘。', '刻過銘了。已經是最好的樣子了。']);
  expect([2, 3].map((n) => standing(shield, n))).toEqual(['刻過銘了。這件的料子厚，還可以鑲一道邊。', '邊也鑲好了。已經是最好的樣子了。']);
  // 剛敲完的那一頁也要說，不只在還沒動手以前說
  expect(readFileSync(`${import.meta.dir}/../src/ui/Forge.tsx`, 'utf-8')).toContain('{done && <p className="soft">{done}</p>}<p className="soft">{standing(one, times)}</p>');
});
test('行囊：沒有話要說的時候，不留一條空格子', () => {
  expect(readFileSync(`${import.meta.dir}/../src/ui/Bag.tsx`, 'utf-8')).toContain('{gear && notes && <p className="compare">');
});
