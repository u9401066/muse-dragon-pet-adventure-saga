/**
 * 把整個遊戲接起來玩一小段：真的介面、真的進出地區、真的換場規則、真的存檔；只有 Phaser 的迴圈、下載和畫圖是假的。
 * 單獨看每一塊都對、接起來才錯的在這裡擋：人站在哪裡、出錯頁出不出得來、存檔狀態寫什麼。
 */
import './kit/phaser.ts';
import '../src/ui/packs-all.ts';
import { afterEach, expect, test } from 'bun:test';
import { createElement as h } from 'react';
import type { Zone } from '../src/content/schema.ts';
import type { Backend } from '../src/save/book.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { App } from '../src/ui/App.tsx';
import { homeZone, towns } from '../src/ui/content.ts';
import { stopOf, type Fight } from '../src/ui/flow.ts';
import { openInside } from '../src/ui/inside-door.tsx';
import type { Play } from '../src/ui/usePlay.ts';
import { landArt } from '../src/ui/world/country.ts';
import { emit } from '../src/ui/world/link.ts';
import * as door from '../src/ui/world-door.ts';
import { drawer, giveBack, hush, lend, owe, swap } from './kit/borrow.ts';
import { later, run, start, stop } from './kit/clock.ts';
import { onPage } from './page.ts';

/** 換過的那一份（kit/phaser.ts）。寫成最上面的 import 會搶在換掉以前載入真的 */
const { default: Phaser } = await import('phaser');
const nop = (): void => undefined, tick = async () => undefined;
afterEach(() => { start(); giveBack(); });

type Pt = readonly [number, number];
type Scene = 'kingdom' | 'zone' | 'battle';
/**
 * 假的 Phaser：只有迴圈和「開著哪幾個場景」。照它的規矩：停著的迴圈一醒來，當場多跑一格。
 * 大地圖照真的那樣，開著的時候每一格都回報自己場景裡的人在哪裡，不管別人把位置改成什麼。
 */
function engine() {
  const active = new Set<Scene>(), after: (() => void)[] = [], keys = new Set(['__WHITE']), was = { ...Phaser };
  const it = { active, /** 大地圖的場景裡，人站在哪裡 */ stands: null as Pt | null, /** 每一格都畫壞 */ broken: false, /** 手機收走繪圖資源 */ taken: nop, frame: () => { if (awake) loop.callback(performance.now(), 16); } };
  let awake = true;
  const loop = {
    callback: (_: number, __: number) => {
      if (it.broken) throw new Error('畫不出來');
      if (active.has('kingdom') && it.stands) emit('travel', { lat: 0, lon: 0, terrain: '大道', at: [...it.stands] });
      for (const f of after.splice(0)) f();
    },
    get running() { return awake; }, resetDelta: nop, sleep: () => { awake = false; }, wake: () => { awake = true; it.frame(); },
  };
  const blank = { forget: nop, halt: nop, point: nop, follow: nop, stopWalk: nop, redraw: nop, refresh: nop, befriend: nop, calm: nop, again: (z: Zone) => z, indoors: false, where: [100, 100] };
  const scenes: Record<string, object> = {
    kingdom: { ...blank, floor: tick, ahead: tick, hang: tick },
    zone: { ...blank, prepareFloor: tick, finishAhead: tick, adorn: tick, horizon: tick },
  };
  Object.assign(Phaser, {
    AUTO: 0, Scale: { NONE: 0 },
    Game: class {
      isBooted = true; renderer = {}; canvas = { addEventListener: (what: string, f: () => void) => { if (what === 'webglcontextlost') it.taken = f; } }; loop = loop; events = { once: (_: string, f: () => void) => after.push(f) };
      textures = { exists: (k: string) => keys.has(k), remove: (k: string) => keys.delete(k), addImage: (k: string) => keys.add(k) };
      scene = {
        add: nop, remove: nop, getScene: (k: string) => scenes[k], isActive: (k: Scene) => active.has(k), isSleeping: () => false,
        stop: (k: Scene) => active.delete(k), sleep: (k: Scene) => active.delete(k), wake: (k: Scene) => active.add(k),
        start: (k: Scene, d: { at?: Pt }) => { active.add(k); if (k === 'kingdom') it.stands = d.at!; },
      };
    },
  });
  owe(() => { for (const k of Object.keys(Phaser)) if (!(k in was)) Reflect.deleteProperty(Phaser, k); });
  return it;
}

/** 一本玩了一陣子的書：去過石磨鎮和三燈港，第一部的結尾讀過了，現在站在大道上 */
function book(at: Pt): SaveData {
  const s = defaultSave('小騎士', 3);
  s.player.mapPos = { zone: 'kingdom', at: [...at] }; s.inventory = [{ item: 'gate-wax', count: 1 }]; s.progress.restored = ['inkling']; s.progress.flags = ['part-one-read-3'];
  for (const z of towns.filter((t) => t.id === 'millstone' || t.id === 'three-lamps-harbor')) s.progress.story[z.story] = { beat: 1, at: null, ending: 'end', turns: [] };
  return s;
}
type Desk = { page: () => string; play: () => Play; world: ReturnType<typeof engine>; step: (f: () => unknown) => Promise<void>; /** 撥時鐘，迴圈一路在跑 */ wait: (ms: number) => Promise<void> };
/** 從封面翻開這本書，走到大地圖上，再交給 walk。backend 沒有給，就照遊戲自己的規則挑存檔的地方 */
async function playing(save: SaveData, backend: Backend | undefined, walk: (d: Desk) => Promise<void>, startAt: 'zone' | 'kingdom' = 'kingdom', fresh = false): Promise<void> {
  hush(); await openInside(); const { World } = await import('../src/ui/world/index.ts'), world = engine(), seek = door.seekWorld;
  stop();
  lend('fetch', () => new Promise(nop));
  // 開機、遮幕、換場、停住和出錯都是真的 World；只有搬圖不做，當作要抓 0.2 秒，這段時間大地圖照樣在動
  const slow = () => later(200), boot = async (parent: HTMLElement) => Object.assign(await World.boot(parent), { party: tick, sheets: slow, faces: tick });
  swap(door, 'seekWorld', (say: Parameters<typeof seek>[0], got: Parameters<typeof seek>[1]) => seek(say, got, async () => ({ World: { boot } }) as never));
  swap(landArt, 'enter', () => ({ art: new Proxy({}, { get: () => ({}) }), floor: Promise.resolve(), all: Promise.resolve() }));
  let now: Play | null = null;
  const Room = () => {
    Object.assign(window, { location: { search: '' }, history: { state: null, pushState: nop, replaceState: nop } });
    // 假網頁給的空殼，圖一指定就算載好
    Object.defineProperty(Image.prototype, 'src', { configurable: true, set(this: { onload?: () => void }) { queueMicrotask(() => this.onload?.()); } });
    return h(App, { backend, onPlay: (p: Play) => { now = p; } });
  };
  await onPage(h(Room), async (doc, step) => {
    const wait = (ms: number) => step(async () => { for (let t = 0; t < ms; t += 50) { await run(50, 25); world.frame(); } }), play = () => now!;
    await wait(100);
    await step(() => play().cover.openBook(0, save, fresh)); await wait(500);
    expect([play().walk.where, [...world.active]]).toEqual([startAt, [startAt]]);
    await step(() => play().show(null)); await wait(100);
    await walk({ page: () => doc.body.textContent!, play, world, step, wait });
  });
}
const fine = (): Backend => ({ where: 'device', read: async () => null, write: tick, remove: tick, aside: null });

/** 離這個位置最近的是哪一座城 */
const nearest = ([x, y]: Pt): string => { const far = (z: Zone) => Math.hypot(stopOf(z).at[0]! - x, stopOf(z).at[1]! - y); return [...towns].sort((a, b) => far(a) - far(b))[0]!.id; };
/** 三燈港北邊的大道旁，離哪一座城都很遠 */
const FAR: Pt = [520, 1000];

const lost: Fight = { foe: 'inkling', object: null, next: null, script: null, wild: { at: [...FAR], wet: false, might: undefined as never } };
test.each([
  ['在大道上搭驛馬', 'millstone', ({ play, step }: Desk) => step(() => play().trip.ride(towns.find((z) => z.id === 'millstone')!))],
  ['野外打輸，回最近去過的城', 'three-lamps-harbor', async ({ play, world, step, wait }: Desk) => {
    // 打起來的時候，大地圖睡著
    world.active.delete('kingdom'); world.active.add('battle');
    await step(() => play().battle.finish(lost, { ember: false } as never, false, 0, [])); await wait(100);
    expect([...world.active]).toEqual(['kingdom']);
    await step(() => play().battle.depart(lost, 'rest'));
  }],
] as const)('%s：進城再走出來，站在那座城外', (_, town, go) => playing(book(FAR), fine(), async (d) => {
  const { play, world, step, wait } = d;
  expect(play().walk.at.current).toEqual([...FAR]);
  await go(d); await wait(1000);
  expect([play().walk.where, play().walk.zone.id, [...world.active]]).toEqual(['zone', town, ['zone']]);
  await step(() => play().trip.goKingdom()); await wait(1000);
  expect([play().walk.where, [...world.active], nearest(world.stands!), nearest(play().walk.at.current)]).toEqual(['kingdom', ['kingdom'], town, town]);
  // 真的在城外：比原來的地方近得多
  const [x, y] = stopOf(play().walk.zone).at as Pt; expect(Math.hypot(world.stands![0] - x, world.stands![1] - y)).toBeLessThan(5);
  // 記到存檔裡的也是這裡
  await step(() => play().trip.mark()); expect(nearest(play().shelf.save!.player.mapPos!.at)).toBe(town);
}));
test('用城門火漆印回家：站在長明城外，不會站回原地；火漆印用掉一塊', () => playing(book(FAR), fine(), async ({ play, world, step, wait }) => {
  await step(() => play().show({ kind: 'bag' })); await step(() => play().trip.returnHome('gate-wax')); await wait(1000);
  expect([play().walk.where, [...world.active], nearest(world.stands!), nearest(play().walk.at.current)]).toEqual(['kingdom', ['kingdom'], 'everlight', 'everlight']);
  expect([nearest(play().shelf.save!.player.mapPos!.at), play().shelf.save!.inventory.some((i) => i.item === 'gate-wax' && i.count > 0)]).toEqual(['everlight', false]);
}));

test.each([
  ['每一格都畫壞', (w) => { w.broken = true; }],
  ['手機收走繪圖資源，等了幾秒沒有還', (w) => w.taken()],
] satisfies [string, (w: Desk['world']) => void][])('地圖放棄了（%s）：出錯頁真的出來，先存好，再給「重新打開」；只壞一格不會', (_, ruin) => playing(book(FAR), fine(), async ({ page, world, wait }) => {
  world.broken = true; await wait(50); world.broken = false; await wait(500);
  expect(page()).not.toContain('畫面出了一點問題');
  ruin(world); await wait(5000);
  expect(page()).toContain('畫面出了一點問題'); expect(page()).toContain('進度存好了'); expect(page()).toContain('重新打開複製回報');
}));

test('存檔放得進去才寫「已存檔」', () => playing(book(FAR), fine(), async ({ page }) => { expect(page()).toContain('已存檔'); }));
test('瀏覽器完全不能存：寫「這裡存不起來」，不寫「已存檔」', () => {
  lend('localStorage', drawer(undefined, true));
  return playing(book(FAR), undefined, async ({ page, play, step, wait }) => {
    await step(() => play().shelf.act({ type: 'sound', on: false })); await wait(1000);
    expect(play().shelf.backend!.where).toBe('none');
    expect(page()).toContain('這裡存不起來'); expect(page()).not.toContain('已存檔');
  });
});
test('手機滿了，寫不進去：說還沒存好，試了幾次還是不行就請孩子帶走一份，一直不寫「已存檔」', () => {
  const save = book(FAR); lend('localStorage', drawer(new Map([['dragon-book-1', JSON.stringify(save)]]), true));
  return playing(save, undefined, async ({ page, play, step, wait }) => {
    await step(() => play().shelf.act({ type: 'sound', on: false })); await wait(1000);
    expect(play().shelf.backend!.where).toBe('device');
    expect(page()).toContain('還沒存好'); expect(page()).not.toContain('已存檔');
    await wait(20_000); expect(page()).toContain('書現在寫不進去'); expect(page()).not.toContain('已存檔');
  });
});

test('新書第一筆就有城內座標，城門、離開與驛馬都不能跳過空城堡', async () => {
  let first: SaveData | undefined;
  const backend = fine();
  backend.write = async (_, data) => { first ??= structuredClone(data); };
  await playing(defaultSave(), backend, async ({ play, step, wait }) => {
    await wait(1000);
    expect(first?.player.mapPos?.zone).toBe(homeZone.id);
    expect(first?.progress.story[homeZone.story]?.beat).toBe(0);
    for (const leave of [() => play().trip.goKingdom(), () => play().pages.press('leave'),
      () => play().trip.ride(towns.find(z => z.id === 'millstone')!)]) {
      await step(leave); await wait(700);
      expect(play().walk.where).toBe('zone');
      expect(play().walk.zone.id).toBe(homeZone.id);
    }
  }, 'zone', true);
});

test.each([null,'kingdom','road/silver-ridge','unknown','millstone','everlight-market'])('送行前從 %s 讀檔，回長明城接續主線', async zone => {
  const save = defaultSave();
  const beat = zone === 'millstone' || zone === 'kingdom' ? 4 : 1;
  save.progress.story[homeZone.story] = { beat, at: null, turns: [], ending: null };
  save.player.mapPos = zone ? { zone, at: [600,800] } : null;
  await playing(save, fine(), async ({ play, step, wait }) => {
    expect(play().walk.zone.id).toBe(homeZone.id);
    expect(play().pages.scene.alone).toBe(beat === 1);
    expect(play().shelf.save?.progress.story[homeZone.story]?.beat).toBe(beat);
    await step(() => play().trip.goKingdom()); await wait(700);
    expect(play().walk.where).toBe('zone');
  }, 'zone');
});
