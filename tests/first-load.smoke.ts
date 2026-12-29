/** Smoke：封面先出來，遊戲世界和翻開書以後的畫面在背後抓。沒送到時留在封面照原因說，不叫人換瀏覽器（docs/packs.md） */
import { afterEach, expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { packsOf } from '../scripts/list-content.ts';
import { chunksFrom } from '../scripts/weight.ts';
import { Broke, Cut, Gone, patience, Stalled, Unread } from '../assets/runtime/steady.ts';
import type { Backend } from '../src/save/book.ts';
import { defaultSave } from '../src/save/types.ts';
import type { Play } from '../src/ui/usePlay.ts';
import { editionFrom, faultOf, reopens, type Fault } from '../src/ui/edition.ts';
import { BUILD } from '../src/ui/version.ts';
import { App } from '../src/ui/App.tsx';
import { parcel, whyLost } from '../src/ui/part.ts';
import { Waiting } from '../src/ui/Sheets.tsx';
import { emit } from '../src/ui/world/link.ts';
import { pass, settle, start, stop, through } from './kit/clock.ts';
import { onPage } from './page.ts';
import { coverOf } from '../src/ui/cover.ts';
import { Late } from '../src/ui/Late.tsx';
import { packsFrom, savePacks } from '../src/ui/packs.ts';
import { EditionContext } from '../src/ui/Renewed.tsx';
import { Title, type Slot } from '../src/ui/Title.tsx';
import { lane, laneClear, openWorld, seekWorld } from '../src/ui/world-door.ts';

const nop = (): void => undefined, was = { ...patience };
/** 假的遊戲世界：叫得起來，只是一直還在開。抓到的世界會留到下一條測試，空的一包會讓 App 開到一半壞掉 */
const KIT = { World: { boot: () => new Promise(nop) } } as unknown as Awaited<ReturnType<typeof openWorld>>;
afterEach(() => { start(); Object.assign(patience, was); editionFrom(null); });
/** 封面只問瀏覽器支不支援動畫 */
const show = (page: Parameters<typeof renderToStaticMarkup>[0]): string => { const g = globalThis as { window?: unknown }, old = g.window; g.window = {}; try { return renderToStaticMarkup(page); } finally { if (old === undefined) delete g.window; else g.window = old; } };
const title = (more: object) => show(h(Title, { slots: [{ save: defaultSave('小騎士', 3) }, null, null] as Slot[], where: 'device', ready: false, failed: null, onAgain: nop, error: false, onOpen: nop, onNew: nop, onDrawn: nop, onAhead: nop, onLettered: nop, onPractice: nop, onNovel: nop, onTruth: nop, onRemove: async () => false, onRetry: nop, onTake: null, ...more }));

test('遊戲世界沒送到：留在封面，可以再試；只有真的開不起來才說換瀏覽器', () => {
  for (const failed of ['net', 'gone', 'unread', 'cut', 'renewed'] satisfies Fault[]) {
    const page = title({ failed });
    expect(page).toContain('再試一次</button>'); expect(page).toContain('讀取存檔'); expect(page).not.toContain('換一個瀏覽器');
    // 不留一顆永遠按不下去的「準備中…」
    expect(page).not.toContain('準備中');
  }
  // 還在抓，按「再試一次」只會等到同一次：給「重新打開」
  const slow = title({ failed: 'slow' }); expect(slow).toContain('重新打開</button>'); expect(slow).not.toContain('再試一次'); expect(slow).not.toContain('斷了');
  // 啟動時出錯，也可能是遊戲自己的錯：先重新打開，還是不行才換瀏覽器
  const boot = title({ failed: 'boot' }); expect(boot).toContain('重新打開</button>'); expect(boot).toContain('再換一個瀏覽器'); expect(boot).toContain('你的書都還在');
  expect(title({})).toContain('準備中…');
});
test('遊戲壞了或讀不懂：第一次就給「重新打開」，說書還在；架上一本也沒有的，不說書還在', () => {
  for (const failed of ['broken', 'unread', 'boot'] as const) {
    const has = title({ failed }), none = title({ failed, slots: [null, null, null] });
    for (const page of [has, none]) { expect(page).toContain('重新打開</button>'); expect(page).not.toContain('斷了'); }
    expect(has).toContain('你的書都還在'); expect(none).not.toContain('都還在');
  }
});
test('再試過還是不行，多給一顆「重新打開」；存不起來的地方不給', () => {
  const at = (risky: boolean, fault: Fault, tries: number) => renderToStaticMarkup(h(EditionContext.Provider, { value: { risky, renew: async () => null } }, h(Late, { fault, tries, kept: true, onRetry: nop })));
  expect(at(false, 'net', 0)).not.toContain('重新打開</button>');
  for (const [fault, tries] of [['net', 1], ['renewed', 0]] as const) { expect(at(false, fault, tries)).toContain('重新打開</button>'); expect(at(true, fault, tries)).not.toContain('重新打開</button>'); }
});
test('「還沒送到」的紙條：停住了，或再試過一次還是一樣，也給「重新打開」；存不起來的地方不給', () => {
  const at = (risky: boolean, fault: Fault, tries: number) => renderToStaticMarkup(h(EditionContext.Provider, { value: { risky, renew: async () => null } }, h(Waiting, { wait: { retry: nop, fault, tries }, onLater: nop })));
  for (const fault of ['net', 'gone'] as const) expect([reopens(fault, 0), at(false, fault, 0).includes('重新打開</button>')]).toEqual([false, false]);
  for (const [fault, tries] of [['slow', 0], ['net', 1], ['gone', 1]] as const) {
    const page = at(false, fault, tries); expect(page).toContain('重新打開</button>'); expect(page).toContain('再試一次</button>'); expect(page).toContain('進度都還在');
    expect(at(true, fault, tries)).not.toContain('重新打開</button>');
  }
});
test('還在封面時，場景就先發出地名：翻開以後看得到', async () => {
  let drop = (_: Error): void => undefined; const never = openWorld(() => new Promise((_, no) => { drop = no; })).catch(() => undefined);
  Object.assign(patience, { tries: 1 });
  let play: Play | null = null; const backend: Backend = { where: 'device', read: async () => null, write: async () => undefined, remove: async () => undefined, aside: null };
  // 假的網頁沒有網址和上一頁，量幀率、接返回鍵的會問
  const Room = () => { Object.assign(window, { location: { search: '' }, history: { state: null, pushState: nop, replaceState: nop } }); return h(App, { backend, onPlay: (p: Play) => { play = p; } }); };
  await onPage(h(Room), async (doc, step) => {
    // 和 cover.ts 的 open 同一個順序：場景先建好，畫面才換過去
    await step(() => { emit('arrive', { name: '石磨鎮', line: '水車還在轉。' }); play!.walk.setWhere('zone'); });
    expect(doc.querySelector('.arrive')?.textContent).toBe('石磨鎮水車還在轉。');
  });
  drop(new Error('收掉')); await never;
});
test('遊戲世界停在半路：一分鐘後說一聲，還是繼續等，到了照樣開', async () => {
  stop(); patience.tries = 1;
  const kit = KIT, said: Fault[] = [], got: unknown[] = []; let come = (_: typeof kit): void => undefined, asked = 0;
  const raise = seekWorld((why) => said.push(why), (k) => got.push(k), () => { asked++; return new Promise((ok) => { come = ok; }); });
  const first = raise(); await pass(patience.long - 1); expect(said).toEqual([]); await pass(1); await raise();
  expect([said, got, asked]).toEqual([['slow'], [], 1]);
  come(kit); await first; await raise(); expect([said, got, asked]).toEqual([['slow'], [kit], 1]);
});
test('正在問是不是換了版，網路剛好回來：馬上再抓一趟，不會停在「網路好像斷了」', async () => {
  Object.assign(patience, { tries: 1 });
  const kit = KIT, said: Fault[] = [], got: unknown[] = []; let down = true, answer = (_: { build?: unknown }): void => undefined;
  editionFrom(() => new Promise((ok) => { answer = ok; }));
  const raise = seekWorld((why) => said.push(why), (k) => got.push(k), async () => { if (down) throw new TypeError('Failed to fetch'); return kit; });
  const first = raise(); await settle(); down = false; await raise();
  expect(got).toEqual([kit]); answer({}); await first; expect(said).toEqual([]);
});
test('程式包停住會說停住了，不說斷線；再等是等同一次，真的到了就算數。檔案不見、讀不懂也分得出來', async () => {
  stop(); patience.tries = 1;
  let come = (_: string): void => undefined, asked = 0; const open = parcel('面板', () => { asked++; return new Promise<string>((ok) => { come = ok; }); });
  const e = await through(open().then(() => null, (x: unknown) => x), 1000); expect(e).toBeInstanceOf(Stalled); expect(await faultOf(e)).toBe('slow');
  const again = open(); come('到了'); expect(await again).toBe('到了'); expect(asked).toBe(1);
  const real = globalThis.fetch, lost = new TypeError('Failed to fetch dynamically imported module: https://a.test/part-x.js'), answer = (get: () => Promise<Response>) => { globalThis.fetch = get as unknown as typeof fetch; }, at = (status: number) => answer(async () => new Response(null, { status })), cut = () => answer(async () => { throw new TypeError('斷線'); });
  try {
    at(404); expect(await whyLost(lost, '面板')).toBeInstanceOf(Gone);
    at(200); expect(await faultOf(await whyLost(lost, '面板'))).toBe('net');
    cut(); expect(await faultOf(await whyLost(lost, '面板'))).toBe('net');
    expect(await whyLost(new SyntaxError('x'), '面板')).toBeInstanceOf(Unread);
    // 送到了、跑起來才出錯，也常常是 TypeError：不可以當成沒送到
    for (const e of [new TypeError("Cannot read properties of undefined (reading 'nodes')"), new Error('boom')]) expect(await whyLost(e, '面板')).toBeInstanceOf(Broke);
    // 版本檔問得到：伺服器回錯誤碼才說遊戲出錯；檔案連不上，或看得到卻一直送不完，不下定論
    editionFrom(async () => ({ build: BUILD }));
    at(503); expect(await faultOf(await whyLost(lost, '面板'))).toBe('broken');
    at(200); expect(await faultOf(await whyLost(lost, '面板'))).toBe('cut');
    cut();
    for (const say of [lost.message, 'error loading dynamically imported module: https://a.test/part-x.js', 'Importing a module script failed.']) { const e = await whyLost(new TypeError(say), '面板'); expect(e).toBeInstanceOf(Cut); expect(await faultOf(e)).toBe('cut'); }
  } finally { globalThis.fetch = real; }
});
test('抓不到會自己再試；都失敗也不留著，下次重抓。封面的字型和圖只等第一次，不陪著斷線', async () => {
  stop(); patience.tries = 2;
  let asked = 0; const kit = KIT;
  expect(laneClear()).toBe(true);
  const lost = openWorld(async () => { asked++; throw new TypeError('Failed to fetch'); }).then(() => null, (e: unknown) => e);
  expect(laneClear()).toBe(false); await lane(); expect([laneClear(), asked]).toEqual([true, 1]);
  expect(await through(lost)).toBeInstanceOf(TypeError); expect(asked).toBe(2);
  // 同時叫兩次只抓一次
  const get = async () => { asked++; return kit; };
  expect(await Promise.all([openWorld(get), openWorld(get)])).toEqual([kit, kit]); expect(asked).toBe(3); expect(laneClear()).toBe(true);
});
test('來龍去脈、線索和想一想自己一包，翻開哪一本都帶上；別的包沒有', () => {
  const packs = packsOf();
  expect(savePacks(defaultSave())).toContain('notes');
  expect([packs.notes!.notes!.acts.length, packs.notes!.notes!.clues.length]).toEqual([5, 5]); expect(packs.notes!.notes!.ponders.length).toBeGreaterThan(0);
  expect(Object.entries(packs).filter(([id, p]) => p.notes && id !== 'notes')).toEqual([]);
});
test('翻開以前要用的有一包沒到：不開書，存檔一個字都沒有動；下次再按就抓得到', async () => {
  Object.assign(patience, { tries: 1, wait: 5 });
  const opened: number[] = [], save = defaultSave('小騎士', 3), before = JSON.stringify(save), asked: string[] = [];
  let down = true, job: Promise<unknown> = Promise.resolve();
  const trip = { cross: (_: string, ready: (live: () => boolean) => Promise<void>, go: () => void) => { job = ready(() => true).then(go); return job; }, fetchLand: async () => undefined, goKingdom() {}, goZone() {}, spritesOf: () => ({}) };
  const shelf = { act: () => ({ gains: {} }), open: (n: number) => { opened.push(n); } }, walk = { at: { current: [0, 0] }, walked: { current: [] }, reset() {}, setWhere() {}, world: { prepare: async () => undefined } };
  packsFrom(async (id) => { asked.push(id); if (down && id === 'notes') throw new TypeError('Failed to fetch'); return packsOf()[id]!; });
  try {
    const cover = coverOf({ shelf, trip, walk, notice: { cheer() {} }, resume: () => null, show() {} } as unknown as Parameters<typeof coverOf>[0]);
    cover.openBook(1, save); await job.catch((e: unknown) => expect(e).toBeInstanceOf(TypeError));
    expect(opened).toEqual([]); expect(JSON.stringify(save)).toBe(before);
    down = false; cover.openBook(1, save); await job; expect(opened).toEqual([1]); expect(asked.filter((id) => id === 'notes')).toHaveLength(2);
  } finally { packsFrom(null); }
});
test('量首載：入口直接引用的都算，走到才載的不算；共用的部分搬到別的檔也逃不掉', () => {
  const out = (...imports: [string, string][]) => ({ inputs: {}, imports: imports.map(([path, kind]) => ({ path, kind })) });
  const all = { './game-a.js': out(['./part-b.js', 'import-statement'], ['./part-w.js', 'dynamic-import']), './part-b.js': out(['./part-c.js', 'import-statement']), './part-c.js': out(['./game-a.js', 'import-statement']), './part-w.js': out(['./part-c.js', 'import-statement']) };
  expect([...chunksFrom(all, 'game-a.js')].sort()).toEqual(['game-a.js', 'part-b.js', 'part-c.js']);
});
