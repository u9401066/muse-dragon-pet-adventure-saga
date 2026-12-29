import { afterEach, expect, test } from 'bun:test';
import { createElement } from 'react';
import { sites, flagOf } from '../src/content/crossings.ts';
import { WorldEvents, bridgeState, priority, companionState, encounterState } from '../src/engine/world-events.ts';
import { defaultSave } from '../src/save/types.ts';
import { apply } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { content } from '../src/ui/content.ts';
import { prizeOf } from '../src/ui/flow.ts';
import { Crossing } from '../src/ui/crossing.ts';
import { editionFrom } from '../src/ui/edition.ts';
import { useNotice, type Notice } from '../src/ui/useNotice.ts';
import { onPage } from './page.ts';
import { giveBack, hush } from './kit/borrow.ts';

afterEach(() => { editionFrom(null); giveBack(); });
const bridge = sites[0]![2];

test('同一步走到橋頭、渡口和對手面前只開一個畫面，退回、換書後可再試', () => {
  const world = new WorldEvents(), save = defaultSave();
  save.progress.restored.push('stone-ox');
  const free = () => world.sync('kingdom', priority('kingdom', false, false, false, false));
  free();
  expect(world.bridge(bridge, save)).toBe('ask');
  expect(world.ferry('三燈港')).toBeFalse();
  expect(world.meet('a')).toBe('leave');
  world.sync('kingdom', '已有畫面');
  expect(world.bridge(bridge, save)).toBe('hold');
  free();
  expect(world.meet('a')).toBe('fight');
  expect(world.meet('a')).toBe('duplicate');
  expect(world.bridge(bridge, save)).toBe('hold');
  free();
  expect(world.ferry('三燈港')).toBeTrue();
  expect(world.meet('b')).toBe('leave');
  world.sync('title', '封面');
  expect(world.last).toBe('');
  expect(world.meet('b')).toBe('leave');
  free();
  expect(world.bridge(bridge, save)).toBe('ask');
});

test('小龍休養暫時通行，喚名成功存檔讀回永久通行，沒有重發戰利品', () => {
  const save = defaultSave();
  save.progress.restored.push('stone-ox');
  save.progress.story['m7-fog-bell-silent'] = { beat: 1, ending: 'e1', at: null, turns: [] };
  expect(bridgeState(bridge, save)).toBe('小龍休養中暫時通行');
  expect(save.progress.flags.includes(flagOf(bridge))).toBeFalse();
  save.progress.story['m7-read-the-road'] = { beat: 1, ending: 'e1', at: null, turns: [] };
  expect(bridgeState(bridge, save)).toBe('需要喚名');
  const prize = prizeOf({ bridge, foe: 'bridge-colossus', script: null, object: null, next: null });
  let book = save;
  for (let n = 0; n < 2; n++) book = parseSave(apply(book, prize, new Date('2026-12-29T05:00:00Z'), content).save);
  expect(bridgeState(bridge, book)).toBe('已喚名');
  expect(book.progress.flags.filter(f => f === flagOf(bridge))).toHaveLength(1);
  expect(book.player.coins).toBe(save.player.coins);
});

test('章節開場、升年級、載入和選單讓對話與自動事件稍候，休戰仍可主動接近', () => {
  const world = new WorldEvents(), save = defaultSave();
  save.settings.encounters = true;
  expect(encounterState(save, false, true)).toBe('等待教學戰');
  save.progress.restored.push('stone-ox');
  save.daily.wild.calm = true;
  expect(encounterState(save, false, true)).toBe('只接受主動接近');
  expect(encounterState(save, false, false)).toBe('依地點和移動判斷');
  expect(encounterState(save, true, true)).toBe('小龍不在');
  save.settings.encounters = false;
  expect(encounterState(save, false, true)).toBe('已關閉');
  for (let i = 0; i < 4; i++) {
    const turn = priority('kingdom', i === 0, i === 1, i === 2, i === 3);
    world.sync('kingdom', turn);
    expect(world.bridge(bridge, save)).toBe('hold');
    expect(world.meet('a')).toBe('leave');
    expect(companionState(turn, false, false, false)).toBe(turn);
  }
});

test('改去另一站後，較晚回來的錯誤不會把舊的重試按鈕帶回來', async () => {
  hush();
  let notice!: Notice;
  function Probe() { notice = useNotice(); return null; }
  await onPage(createElement(Probe), async (_, step) => {
    const trip = new Crossing(() => {}), seen: string[] = [];
    const version = Promise.withResolvers<{ build: string }>();
    editionFrom(() => version.promise);
    await step(() => trip.go('甲', notice.ready, async () => { throw Error('舊站'); }, () => seen.push('甲')));
    await step(() => trip.go('乙', notice.ready, async () => {}, () => seen.push('乙')));
    await step(() => version.resolve({ build: '開發中' }));
    expect(notice.wait).toBeNull();
    expect(seen).toEqual(['乙']);
    const pending = Promise.withResolvers<void>();
    await step(() => trip.go('丙', notice.ready, () => pending.promise, () => seen.push('丙')));
    await step(() => notice.ready(async () => {}, () => seen.push('手札')));
    await step(() => pending.resolve());
    await step(() => trip.go('丙', notice.ready, async () => {}, () => seen.push('重試丙')));
    expect(seen).toEqual(['乙', '手札', '重試丙']);
  });
});

test('取消已失敗的換場，查版本回來也不跳出重試，重新出發時立刻清空舊提示', async () => {
  hush();
  let notice!: Notice;
  function Probe() { notice = useNotice(); return null; }
  await onPage(createElement(Probe), async (_, step) => {
    const trip = new Crossing(() => {}), seen: string[] = [];
    const query = Promise.withResolvers<{ build: string }>();
    editionFrom(() => query.promise);
    await step(() => trip.go('甲', notice.ready, async () => { throw Error('舊站'); }, () => seen.push('甲')));
    expect(notice.pending()).toBe(true);
    await step(() => trip.cancel());
    await step(() => query.resolve({ build: '過期' }));
    expect(notice.pending()).toBe(false);
    expect(notice.wait).toBeNull();
    editionFrom(null);
    await step(() => trip.go('乙', notice.ready, async () => { throw Error('乙站'); }, () => seen.push('乙')));
    expect(notice.wait?.why).toBe('乙站');
    const retry = notice.wait!.retry!, next = Promise.withResolvers<void>();
    await step(() => trip.go('丙', notice.ready, () => next.promise, () => seen.push('丙')));
    expect(notice.wait).toBeNull();
    await step(() => retry());
    await step(() => next.resolve());
    expect(seen).toEqual(['丙']);
    expect(notice.pending()).toBe(false);
  });
});

test('失敗的換場可以重試，同一趟只抵達一次', async () => {
  hush();
  let notice!: Notice, runs = 0, arrived = 0;
  function Probe() { notice = useNotice(); return null; }
  await onPage(createElement(Probe), async (_, step) => {
    const trip = new Crossing(() => {});
    await step(() => trip.go('渡口', notice.ready, async () => { if (++runs === 1) throw Error('渡口'); }, () => { arrived++; }));
    const retry = notice.wait!.retry!;
    await step(() => { retry(); retry(); });
    expect([runs, arrived, notice.wait, notice.pending()]).toEqual([2, 1, null, false]);
  });
});

test('同一本手札闔上再翻，前次晚到的內容不會蓋回來，回封面也會撤銷', async () => {
  let notice!: Notice;
  function Probe() { notice = useNotice(); return null; }
  await onPage(createElement(Probe), async (_, step) => {
    const events = new WorldEvents(notice.pending), journal = {}, seen: string[] = [];
    events.sync('zone', '自由走動');
    events.display(journal);
    const old = events.signal, request = Promise.withResolvers<void>();
    await step(() => notice.ready(() => request.promise, () => seen.push('舊故事'), undefined, old));
    await step(() => { events.display(null); events.display(journal); });
    expect(old.aborted).toBe(true);
    expect(notice.pending()).toBe(false);
    await step(() => notice.ready(async () => {}, () => seen.push('新故事'), undefined, events.signal));
    await step(() => request.resolve());
    expect(seen).toEqual(['新故事']);
    const open = events.signal;
    events.sync('title', '封面');
    expect(open.aborted).toBe(true);
    expect(events.current(journal)).toBe(false);
  });
});
