/** 還沒遇見希爾薇和小龍以前，哪一個畫面都不能先畫出她們、提到她們；遇見以後照舊（src/ui/met.ts） */
import { readFileSync } from 'node:fs';
import { expect, mock, test } from 'bun:test';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { STAGE_NAME } from '../src/engine/growth.ts';
import { DEAR } from '../src/engine/folk.ts';
import { gatesOf, objectsOf, TILE } from '../src/engine/map.ts';
import { MEND } from '../src/engine/mends.ts';
import { PLOT } from '../src/engine/plots.ts';
import { asleep } from '../src/engine/react.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { viewOf } from '../src/ui/aims.ts';
import { Bag } from '../src/ui/Bag.tsx';
import { Carry } from '../src/ui/Carry.tsx';
import { content, folkAt, homeZone, itemById, zoneById, zones } from '../src/ui/content.ts';
import { Journal } from '../src/ui/Journal.tsx';
import { farOf, metNoOne } from '../src/ui/met.ts';
import { AnimalTracks, start } from '../src/ui/nature/AnimalTracks.tsx';
import { PANELS, tabsOf, type PanelId } from '../src/ui/panels.ts';
import { helloFrom, trick } from '../src/ui/Nearby.tsx';
import { Record as Pages } from '../src/ui/Record.tsx';
import { Settings } from '../src/ui/Settings.tsx';
import { Shop } from '../src/ui/Shop.tsx';
import { Load } from '../src/ui/Title.tsx';
import '../src/ui/packs-all.ts';
import { onPage } from './page.ts';

// 只用場景的規則，不開畫布
mock.module('phaser', () => ({ default: { Scene: class {}, Display: { Color: { ValueToColor: () => ({}) } } } }));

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
test('手札、存檔、設定和讀取存檔：遇見以前不寫旅伴，也不說小龍幾級', () => {
  const journal = (save: SaveData) => said(h(Journal, { head: null, tab: 'finds', here: 'everlight', save, onGo: none, onLead: none, onAnswer: none, onDictate: none, onTable: none, onAgain: none }));
  const record = (save: SaveData) => said(h(Pages, { save, keep: { where: 'device', slot: 0, state: 'saved', flawed: false, savedAt: 0, onSave: async () => true, onLeave: none } as never }));
  const load = (save: SaveData) => said(h(Load, { slots: [{ save } as never, null, null], where: 'device', ready: true, onOpen: none, onRemove: async () => true, onCarry: none, onBack: none })), settings = (save: SaveData) => said(h(Settings, { head: null, save, act: none, onNovel: none, onTruth: none })), carry = (save: SaveData) => said(h(Carry, { slots: [{ save } as never, null, null], onTake: null, onBack: none }));
  for (const s of before) for (const [where, html] of Object.entries({ 手札: journal(s), 存檔: record(s), 讀取: load(s), 搬存檔: carry(s), 設定: settings(s) })) expect([where, html.match(NAMES)?.[0]]).toEqual([where, undefined]);
  expect([journal(after).includes('希爾薇都替你夾在這裡'), record(after).includes('旅伴'), carry(after).includes(farOf(after)), farOf(after)]).toEqual([true, true, true, `${STAGE_NAME.hatchling} 1 級`]);
});
test('手札的自然圖鑑：小龍陪著猜動物，所以遇見以後才翻得到', () => {
  expect(said(h(AnimalTracks, { round: start(0), change: none, companion: after }))).toMatch(NAMES);
  for (const early of [true, false]) for (const town of [true, false]) {
    for (const p of Object.keys(PANELS) as PanelId[]) for (const [id, name] of tabsOf(p, { alone: true, early, town })) { expect(id).not.toBe('nature'); expect(name).not.toMatch(NAMES); }
    expect(tabsOf('notes', { alone: false, early, town }).map(([id]) => id)).toContain('nature');
  }
});
/** 地圖的畫面：走到 id 旁邊，哪一件按得到、哪幾件有光環 */
async function onMap(zone: typeof homeZone, d: { alone: boolean; unmet: boolean }) {
  const { ZoneScene } = await import('../src/ui/world/ZoneScene.ts'), any: unknown = new Proxy(() => undefined, { get: () => any, apply: () => any });
  const s = Object.assign(Object.create(ZoneScene.prototype), { d: { zone, room: null, calmed: [], opened: [], still: true, ...d }, pins: [], halos: [], sills: [], gates: gatesOf(zone, null), actors: [], inspection: new Set(), targets: new Set(), seen: new Set(), scent: null, party: { dragon: any }, add: any, textures: { exists: () => true } });
  Object.defineProperty(s, 'map', { value: zone });
  const use = s as unknown as { ring(): void; befriend(): void; closest(x: number, y: number): { id: string } | null; halos: { o: { id: string } }[] };
  use.ring();
  return { near: (at: readonly [number, number]) => use.closest((at[0] + .5) * TILE, (at[1] + .5) * TILE)?.id, lit: () => use.halos.map((x) => x.o.id), befriend: () => use.befriend() };
}
test('長明城的路砧：遇見以前不亮、走到旁邊也沒有按鈕；一遇見就亮起來、按得到；別的東西不受影響', async () => {
  const anvil = homeZone.objects.find((o) => o.forge)!, map = await onMap(homeZone, { alone: true, unmet: true }), lit = map.lit();
  expect(anvil.talk!.join('')).toContain('希爾薇');
  expect([lit.includes(anvil.id), map.near(anvil.at) === anvil.id]).toEqual([false, false]);
  map.befriend();
  expect([map.lit().filter((id) => !lit.includes(id)), map.near(anvil.at)]).toEqual([[anvil.id], anvil.id]);
});
test('尾聲：小龍沒有跟著，塔前廣場的路砧照樣亮、照樣按得到', async () => {
  const s = at(MEETING + 1), end = { beat: 9, at: null, ending: 'end', turns: [] };
  for (const z of zones) s.progress.story[z.story] = { ...end };
  s.progress.story['m7-last-shift'] = { ...end };
  const square = viewOf(zoneById('tower-square'), s.progress), anvil = square.objects.find((o) => o.forge)!, map = await onMap(square, { alone: true, unmet: metNoOne(s.progress) });
  expect([map.lit().includes(anvil.id), map.near(anvil.at)]).toEqual([true, anvil.id]);
  // 兩件事分開傳：小龍跟不跟著，和遇見了沒有
  expect(readFileSync('src/ui/useTravel.ts', 'utf-8')).toContain('unmet: metNoOne(progress)');
});
test('熟人的招呼和連碰三下：遇見以前不提小龍，遇見以後照舊', () => {
  const say = (s: SaveData) => { s.progress.helped[homeZone.id] = DEAR; return Object.keys(folkAt(homeZone.id)!.greet).flatMap((npc) => Array.from({ length: 12 }, () => helloFrom(homeZone, npc, s.progress) ?? '')).join(''); };
  for (const s of before) { expect(say(structuredClone(s))).not.toMatch(NAMES); expect(trick('小龍也「咩」了一聲。', 3, s.progress)).toBeUndefined(); }
  expect(say(structuredClone(after))).toMatch(NAMES);
  expect([2, 3, 4].map((n) => trick('咩', n, after.progress))).toEqual([undefined, '咩', undefined]);
});
test('長明城裡：遇見以前按得到的東西，說明都不提旅伴；種地和一起蓋等遇見了才擺出來', () => {
  const shown = (s: SaveData) => objectsOf(viewOf(homeZone, s.progress)).filter((o) => !asleep(o, metNoOne(s.progress))), ids = (s: SaveData) => shown(s).map((o) => o.id);
  for (const s of before) { expect(shown(s).filter((o) => NAMES.test((o.talk ?? []).join(''))).map((o) => o.id)).toEqual([]); expect([ids(s).includes(PLOT), ids(s).includes(MEND)]).toEqual([false, false]); }
  expect([ids(after).includes(PLOT), ids(after).includes(MEND)]).toEqual([true, true]);
});
