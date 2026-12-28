import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import findJson from '../src/content/finds.json';
import shopJson from '../src/content/shops.json';
import { findFileSchema, itemFileSchema, shopFileSchema } from '../src/content/schema.ts';
import { objectsOf } from '../src/engine/map.ts';
import { apply, countOf, priceFor, stockOf } from '../src/save/actions.ts';
import { defaultSave } from '../src/save/types.ts';
import '../src/ui/packs-all.ts';
import { content, foes, itemById, quests, tales, zones } from '../src/ui/content.ts';
import { Shop } from '../src/ui/Shop.tsx';

const finds = findFileSchema.parse(findJson), { shops } = shopFileSchema.parse(shopJson), now = new Date('2026-12-25T04:00:00Z');

test('已經排好來源的物品包，每一件都拿得到，而且只有一個來源', () => {
  const spots = Object.values(finds.spots).flatMap((z) => Object.values(z)), locals = shops.flatMap((s) => Object.values(s.local ?? {}).flat());
  const from = [...Object.values(finds.foes), ...Object.values(finds.endings).flat(), ...spots, ...locals];
  expect(from.filter((id, i) => from.indexOf(id) !== i)).toEqual([]);
  expect(from.filter((id) => !itemById(id))).toEqual([]);
  for (const f of finds.placed) for (const i of itemFileSchema.parse(JSON.parse(readFileSync(`src/content/goods/${f}.json`, 'utf-8'))).items) expect([i.id, from.includes(i.id)]).toEqual([i.id, true]);
  for (const id of [...locals, ...shops.flatMap((s) => s.stock)]) expect([id, typeof itemById(id)?.price]).toEqual([id, 'number']);
});

test('來源提到的對手、劇本、地區與物件都存在，物件要能調查', () => {
  expect(Object.keys(finds.foes).filter((id) => !foes.some((f) => f.id === id))).toEqual([]);
  expect(Object.keys(finds.endings).filter((id) => !quests.some((q) => q.questId === id) && !zones.some((z) => z.story === id))).toEqual([]);
  for (const s of shops) expect(Object.keys(s.local ?? {}).filter((id) => !zones.some((z) => z.id === id))).toEqual([]);
  for (const [zone, spots] of Object.entries(finds.spots)) {
    const all = objectsOf(zones.find((z) => z.id === zone)!);
    // 沒有話可說的東西，畫面上不會出現「看看」按鈕
    expect(Object.keys(spots).filter((id) => !all.some((o) => o.id === id && o.talk && o.kind !== 'chest' && o.kind !== 'foe'))).toEqual([]);
  }
});

test('仔細看、復名、結局與買東西，都真的放進行囊，而且不會重複拿', () => {
  let save = defaultSave('測試');
  save = apply(save, { type: 'open', zone: 'millstone', object: 'hall-ladder' }, now, content).save;
  expect(countOf(save, 'seventh-rung-wedge')).toBe(1);
  expect(apply(save, { type: 'open', zone: 'millstone', object: 'hall-ladder' }, now, content).refused).toBe('unknown');
  const win = { type: 'win', foe: 'stone-ox' } as const;
  for (const n of [1, 2, 2]) { save = apply(save, win, now, content).save; expect(countOf(save, 'ox-hoof-flint')).toBe(n); }
  save = apply(save, { type: 'ending', chapter: 'q3-ink-trap', ending: 'slow' }, now, content).save;
  expect(countOf(save, 'first-flight-bell')).toBe(1);
  const finn = shops.find((s) => s.id === 'finn')!, price = priceFor(save, finn, itemById('lobster-shield')!, now);
  expect(stockOf(finn, 'three-lamps-harbor')).toContain('lobster-shield');
  expect(stockOf(finn, 'millstone')).not.toContain('lobster-shield');
  save.player.coins = price;
  save = apply(save, { type: 'buy', shop: 'finn', item: 'lobster-shield' }, now, content).save;
  expect([countOf(save, 'lobster-shield'), save.player.coins]).toEqual([1, 0]);
});

test('說明會說破後面的貨，走完那一幕才擺，也才買得到', () => {
  const waiting = shops.flatMap((s) => stockOf(s).flatMap((id) => { const after = itemById(id)?.after; return after ? [{ shop: s.id, id, story: after.slice('done:'.length) }] : []; }));
  expect(waiting.map((w) => w.id)).toContain('reed-leaf-rice');
  for (const { shop, id, story } of waiting) {
    const early = defaultSave('測試'), page = (s: typeof early) => renderToStaticMarkup(createElement(Shop, { shop: shops.find((x) => x.id === shop)!, zone: 'greyford', save: s, act: () => { throw new Error('不會按'); }, onClose: () => {} }));
    early.player.coins = 999;
    const late = structuredClone(early);
    late.progress.story[story] = { beat: 1, at: null, ending: '走完', turns: [] };
    expect([...zones.map((z) => z.story), ...quests.map((q) => q.questId)]).toContain(story);
    expect([apply(early, { type: 'buy', shop, item: id }, now, content).refused, page(early).includes(itemById(id)!.name)]).toEqual(['unknown', false]);
    expect([apply(late, { type: 'buy', shop, item: id }, now, content).refused, page(late).includes(itemById(id)!.name)]).toEqual([null, true]);
  }
});

test('31 篇小站故事，每個結局都送一件當地裝備，31 件各不相同，重讀不會再拿一次', () => {
  const stops = tales.filter((t) => t.station), given: string[] = [];
  for (const t of stops) {
    const ends = Object.values(t.nodes).flatMap((n) => (n.type === 'ending' ? [n.endingId] : []));
    // 不管走到哪個結局，拿到的都是同一件
    const gifts = ends.map((e) => (content.ending(t.taleId, e)?.items ?? []).filter((id) => itemById(id)?.kind === 'gear'));
    expect([t.taleId, gifts.map((g) => g.length), new Set(gifts.flat()).size]).toEqual([t.taleId, ends.map(() => 1), 1]);
    const id = gifts[0]![0]!;
    let save = defaultSave('測試');
    for (const ending of [...ends, ends[0]!]) save = apply(save, { type: 'ending', chapter: t.taleId, ending }, now, content).save;
    expect([id, countOf(save, id)]).toEqual([id, 1]);
    given.push(id);
  }
  expect([stops.length, new Set(given).size]).toEqual([31, 31]);
});

test('故事讀完以後才加上的裝備，舊存檔打開時會補給一次', () => {
  let save = defaultSave('測試');
  const done = { beat: 9, at: null, ending: 'end', turns: [] };
  save.progress.story = { 'ch-g3-never-out': done, 's3-cleanest-bowl': done, 'q3-oar-soup': { ...done, ending: null } };
  const first = apply(save, { type: 'tick' }, now, content); save = first.save;
  expect(first.gains.items).toContain('mill-watch-shield');
  expect(first.gains.items).toHaveLength(2);
  expect(apply(save, { type: 'tick' }, now, content).gains.items).toEqual([]);
});
