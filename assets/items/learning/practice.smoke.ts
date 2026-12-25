import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { defaultSave } from '../../../src/save/types.ts';
import { apply, countOf } from '../../../src/save/actions.ts';
import { content, itemById } from '../../../src/ui/content.ts';
import { wornItems } from '../../../src/ui/battle-art.ts';
import { headings, loaves, step, trails } from './trails.ts';
import { Practice } from './Practice.tsx';

test('任務首次交付才取得手藝，可以穿戴，重看結局不會再發', () => {
  const now = new Date('2026-12-25T00:00:00Z');
  const items = ['grain-share-ring', 'ridge-wayfinder'];
  const trial = { ...content, ending: () => ({ quest: true, coins: 0, items }) };
  const ending = { type: 'ending', chapter: 'trial', ending: 'home' } as const;
  let save = defaultSave();
  for (const id of items) {
    expect(countOf(save, id)).toBe(0);
    expect(apply(save, { type: 'equip', item: id }, now, trial).refused).toBe('unknown');
  }
  for (let n = 0; n < 2; n++) save = apply(save, ending, now, trial).save;
  for (const id of items) {
    const item = itemById(id)!;
    expect(countOf(save, id)).toBe(1);
    expect(item.price).toBeNull();
    expect(apply(save, { type: 'sell', item: id }, now, trial).refused).toBe('unknown');
    expect(renderToStaticMarkup(createElement(Practice, { item, grade: 3, children: null }))).toContain('<button');
    save = apply(save, { type: 'equip', item: id }, now, trial).save;
  }
  expect(save.equipment.ring).toBe(items[0]!);
  expect(wornItems(save.equipment).some(i => i.id === items[1])).toBe(true);
});

test('山路都有通往旅店的走法，山壁與紙邊擋路', () => {
  for (const t of trails) {
    const visited = new Set([t.start]);
    for (const at of visited) for (const direction of headings) {
      const to = step(t, at, direction);
      if (typeof to === 'number') {
        expect(Math.abs(to % 5 - at % 5) + Math.abs(Math.floor(to / 5) - Math.floor(at / 5))).toBe(1);
        visited.add(to);
      }
    }
    expect(visited.has(t.inn)).toBe(true);
    expect(t.peaks.some(p => visited.has(p))).toBe(false);
  }
  expect(step(trails[0]!, 15, '西')).toBe('edge');
  expect(step(trails[0]!, 10, '北')).toBe('peak');
});

test('兩個年級的麥餅都能平分出指定的量，細分後不超過十二塊', () => {
  for (const { take, parts, split } of loaves) for (const pieces of [parts, parts * split]) {
    expect(pieces).toBeLessThanOrEqual(12);
    const choices = Array.from({ length: pieces - 1 }, (_, i) => i + 1);
    expect(choices.filter(n => n * parts === take * pieces)).toHaveLength(1);
  }
});
