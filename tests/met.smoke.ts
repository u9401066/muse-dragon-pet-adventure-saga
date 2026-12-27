/** 還沒遇見希爾薇和小龍以前，哪一個畫面都不能先畫出她們、提到她們；遇見以後照舊（src/ui/met.ts） */
import { expect, test } from 'bun:test';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { STAGE_NAME } from '../src/engine/growth.ts';
import { gatesOf, nearest, objectsOf, TILE } from '../src/engine/map.ts';
import { MEND } from '../src/engine/mends.ts';
import { PLOT } from '../src/engine/plots.ts';
import { asleep } from '../src/engine/react.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { viewOf } from '../src/ui/aims.ts';
import { Bag } from '../src/ui/Bag.tsx';
import { content, homeZone, itemById } from '../src/ui/content.ts';
import { Journal } from '../src/ui/Journal.tsx';
import { farOf, metNoOne } from '../src/ui/met.ts';
import { Record as Pages } from '../src/ui/Record.tsx';
import { Shop } from '../src/ui/Shop.tsx';
import { Load } from '../src/ui/Title.tsx';
import '../src/ui/packs-all.ts';
import { onPage } from './page.ts';

const none = () => undefined, act = (() => { throw Error('只是看'); }) as never;
const MEETING = homeZone.beats.findIndex((b) => b.object === 'sylvie');
/** 序章走到第幾件事；null 是全新的一本 */
const at = (beat: number | null): SaveData => { const s = defaultSave(); if (beat !== null) s.progress.story[homeZone.story] = { beat, at: null, ending: null, turns: [] }; return s; };
const before = [at(null), at(0), at(MEETING)], after = at(MEETING + 1);
const NAMES = new RegExp(['希爾薇', '小龍', STAGE_NAME.hatchling, '龍巢', '龍息', '旅伴'].join('|')), said = (page: ReactElement) => renderToStaticMarkup(page);
const packed = (s: SaveData): SaveData => { s.inventory = ['star-berry', 'mill-blade', 'road-map', 'homing-stone'].map((item) => ({ item, count: 1 })); s.equipment = { weapon: 'mill-blade' } as SaveData['equipment']; return s; };
const bag = (save: SaveData) => h(Bag, { save, act, onHome: none, onLift: none, onClose: none });

test('遇見以前與以後分得出來；去過城外的舊存檔早就認識了', () => {
  expect([...before, after].map((s) => metNoOne(s.progress))).toEqual([true, true, true, false]);
  const old = defaultSave(); old.progress.story['ch-g3-millstone-wall'] = { beat: 0, at: null, ending: null, turns: [] };
  expect(metNoOne(old.progress)).toBe(false);
});
test('行囊：遇見以前不畫人、不能翻到小龍、每一頁和每一件都不提；遇見以後照舊', async () => {
  for (const s of before) await onPage(bag(packed(s)), async (doc, step) => {
    expect(doc.querySelectorAll('.actor, .who, .rack').length).toBe(0);
    const tabs = [...doc.querySelectorAll<HTMLElement>('.kinds button')];
    expect(tabs.length).toBe(6);
    let seen = 0;
    for (const tab of tabs) {
      await step(() => tab.click()); expect(doc.body.textContent).not.toMatch(NAMES);
      for (const name of [...doc.querySelectorAll('.tile')].map((t) => t.getAttribute('aria-label'))) {
        await step(() => [...doc.querySelectorAll<HTMLElement>('.tile')].find((t) => t.getAttribute('aria-label') === name)!.click());
        expect([name, doc.body.textContent!.match(NAMES)?.[0]]).toEqual([name, undefined]); seen++;
        // 還沒有人可以穿、可以吃，也還出不了城
        expect(doc.querySelectorAll('.actions button').length).toBe(0);
        await step(() => doc.querySelector<HTMLElement>('.board .close')!.click());
      }
    }
    expect(seen).toBe(4); // 穿在身上的那件也找得到，不會不見
  });
  const met = said(bag(packed(at(MEETING + 1))));
  expect([met.includes('正在看希爾薇'), met.includes('class="rack"')]).toEqual([true, true]);
});
test('商店：遇見以前不賣小龍穿的和擺龍巢的，也不提龍息；遇見以後全部都有', () => {
  const shop = content.shop('lantern')!, page = (save: SaveData) => said(h(Shop, { shop, zone: 'everlight', save, act, onClose: none })), names = ['wool-cape', 'sheep-bell', 'wheat-nest'].map((id) => itemById(id)!.name);
  for (const s of before) { const html = page(packed(s)); expect(html).not.toMatch(NAMES); expect(html).not.toContain('穿上'); expect(html).toContain(itemById('door-shield')!.name); }
  for (const name of names) expect(page(after)).toContain(name);
});
test('手札、存檔頁和讀取存檔：遇見以前不寫旅伴，也不說小龍幾級', () => {
  const journal = (save: SaveData) => said(h(Journal, { head: null, tab: 'finds', here: 'everlight', save, onGo: none, onLead: none, onAnswer: none, onDictate: none, onTable: none, onAgain: none }));
  const record = (save: SaveData) => said(h(Pages, { save, keep: { where: 'device', slot: 0, state: 'saved', flawed: false, savedAt: 0, onSave: async () => true, onLeave: none } as never }));
  const load = (save: SaveData) => said(h(Load, { slots: [{ save } as never, null, null], where: 'device', ready: true, onOpen: none, onRemove: async () => true, onCarry: none, onBack: none }));
  for (const s of before) for (const [where, html] of Object.entries({ 手札: journal(s), 存檔: record(s), 讀取: load(s) })) expect([where, html.match(NAMES)?.[0]]).toEqual([where, undefined]);
  expect([journal(after).includes('希爾薇都替你夾在這裡'), record(after).includes('旅伴'), farOf(after)]).toEqual([true, true, `${STAGE_NAME.hatchling} 1 級`]);
});
test('長明城的路砧：遇見以前走到旁邊也沒有按鈕，遇見以後照舊；別的東西不受影響', () => {
  const anvil = homeZone.objects.find((o) => o.forge)!, [x, y] = [(anvil.at[0] + .5) * TILE, (anvil.at[1] + .5) * TILE], near = (alone: boolean) => nearest(homeZone.objects, gatesOf(homeZone, null), x, y, new Set(), (o) => asleep(o, alone))?.id;
  expect(anvil.talk!.join('')).toContain('希爾薇');
  expect([near(true) === anvil.id, near(false)]).toEqual([false, anvil.id]);
  expect(objectsOf(homeZone).filter((o) => asleep(o, true)).map((o) => o.id)).toEqual([anvil.id]);
});
test('長明城裡：遇見以前按得到的東西，說明都不提旅伴；種地和一起蓋等遇見了才擺出來', () => {
  const shown = (s: SaveData) => objectsOf(viewOf(homeZone, s.progress)).filter((o) => !asleep(o, metNoOne(s.progress))), ids = (s: SaveData) => shown(s).map((o) => o.id);
  for (const s of before) { expect(shown(s).filter((o) => NAMES.test((o.talk ?? []).join(''))).map((o) => o.id)).toEqual([]); expect([ids(s).includes(PLOT), ids(s).includes(MEND)]).toEqual([false, false]); }
  expect([ids(after).includes(PLOT), ids(after).includes(MEND)]).toEqual([true, true]);
});
