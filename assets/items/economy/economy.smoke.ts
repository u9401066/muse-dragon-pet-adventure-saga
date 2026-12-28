import { expect, test } from 'bun:test';
import { countOf, resale } from '../../../src/save/actions.ts';
import { settleBatch } from '../../../src/save/server.ts';
import { content, foes } from '../../../src/ui/content.ts';
import { example, purse } from './advice.ts';
import { base, cases, compare, duel, patterns, withItem } from './duels.ts';
import { catalog, day, discount, shelved, start, stories } from './ledger.ts';

test('各店同一商品買進、轉賣，原價與殺價後都不能多拿錢', () => {
  const { shelves } = catalog();
  expect(shelves.length).toBeGreaterThan(0);
  for (const { shop, item, price, deal } of shelves) {
    for (const [s, cost] of [[start(), price], [discount(start()), deal]] as const) {
      shelved(s, item).player.coins = cost;
      const actions = [{ type: 'buy', shop: shop.id, item: item.id }, { type: 'sell', item: item.id }];
      const { save, refused } = settleBatch(s, { id: 'market', actions }, day, content);
      expect(refused).toEqual([null, null]);
      expect(countOf(save, item.id)).toBe(countOf(s, item.id));
      expect(save.player.coins).toBe(resale(item));
      expect(save.player.coins).toBeLessThan(cost);
    }
  }
});

test('同一篇不重領，分歧不重複算進總額', () => {
  const list = stories();
  expect(list.length).toBeGreaterThan(0);
  expect(new Set(list.map(r => r.action.chapter)).size).toBe(list.length);
});

test('換一件裝備可少挨打，熱湯只在缺體力時喝', () => {
  const s = base(), all = catalog().all;
  const buy = (id: string) => withItem(s, all.find(r => r.item.id === id)!.shop.id, id);
  const crab = { id: 'net-crab', pattern: '11010' } as const;
  const before = duel(s, crab);
  expect(duel(buy('door-shield'), crab).hp).toBeGreaterThan(before.hp);
  expect(duel(buy('mill-blade'), crab).turns).toBeLessThan(before.turns);
  const soup = buy('soup-jar');
  expect(duel(soup, crab, true).hp).toBeGreaterThan(before.hp);
  expect(duel(soup, { id: 'stone-ox', pattern: '11111' }, true).drank).toBe(false);
  expect(cases.length).toBe(foes.length * patterns.length);
  for (const guard of [true, false]) {
    const r = compare(s, soup, true, guard);
    expect(r.saves).toBeGreaterThan(0);
    expect(r.losses).toBe(0);
    expect(r.wins).toBe(r.both + r.saves);
  }
});

test('買之前按當前裝備試算，已穿上或關掉計時就不重複提示', () => {
  const s = start();
  const preview = (id: string) => {
    const i = content.item(id);
    if (i?.kind !== 'gear') throw Error(id);
    return example(s, i);
  };
  expect(purse(50, 12, 1)).toBe('有 1 個，買後剩 38 枚');
  expect(purse(20, 20, 0)).toBe('買後剩 0 枚');
  expect(purse(50, 90, 0)).toBe('還差 40 枚');
  const old = structuredClone(s);
  expect(preview('door-shield')).toContain('從 20 變成 18 點');
  expect(preview('ship-bell')).toContain('從 3 變成 2 題');
  expect(preview('mill-blade')).toContain('三劍合計');
  expect(preview('wool-cape')).toContain('火息');
  expect(preview('millstone-ring')).toContain('秒');
  expect(s).toEqual(old);
  s.settings.time = 'off';
  s.equipment.shield = 'door-shield';
  expect(preview('millstone-ring')).toBe('');
  expect(preview('door-shield')).toBe('');
  expect(preview('weir-shield')).toContain('從 18 變成 16 點');
});
