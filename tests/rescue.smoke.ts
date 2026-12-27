/** 出錯以後：地圖跳過壞掉的一格、出錯頁先存再說話、原文收得好、錯誤只留在這臺裝置（docs/save-vault.md） */
import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Book, type Backend } from '../src/save/book.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { content } from '../src/ui/content.ts';
import { held } from '../src/ui/held.ts';
import { guardLoop, type Loop } from '../src/ui/loop-guard.ts';
import { hide, mishapLines, mishaps, noteMishap } from '../src/ui/mishaps.ts';
import { EditionContext } from '../src/ui/Renewed.tsx';
import { Broken, lastSave } from '../src/ui/Safe.tsx';
import { Newer, Stuck } from '../src/ui/Sheets.tsx';
import { refreshing, settled } from '../src/ui/stale-page.ts';
import { Load } from '../src/ui/Title.tsx';
import { dropBook } from '../src/ui/useShelf.ts';
import { asides, dropAsides, setAside } from '../src/ui/vault.ts';

const g = globalThis as unknown as { localStorage?: unknown }, was = g.localStorage;
let rows = new Map<string, string>();
const plug = (full = false) => { rows = new Map(); g.localStorage = { getItem: (k: string) => rows.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new Error('滿了'); rows.set(k, v); }, removeItem: (k: string) => { rows.delete(k); } }; };
const mute = [spyOn(console, 'warn'), spyOn(console, 'error')];
afterEach(() => { g.localStorage = was; held.book = null; });
for (const m of mute) m.mockImplementation(() => {});

const shelf = (how: 'ok' | 'full' | 'hang', where: Backend['where'] = 'device') => {
  const wrote: SaveData[] = [];
  const book = new Book({ where, aside: null, read: async () => null, remove: async () => {}, write: async (_, s) => { if (how === 'full') throw new Error('滿了'); if (how === 'hang') await new Promise(() => {}); wrote.push(s); } }, 1, defaultSave(), content, () => {}, undefined, 60_000);
  return { book, wrote };
};

describe('遊戲迴圈', () => {
  test('一格出錯就跳過，下一格照樣畫；錯誤記在這臺裝置', () => {
    plug();
    let drawn = 0, lost = 0;
    const loop: Loop = { callback: (t) => { if (t === 2) throw new Error('壞了一格'); drawn++; } };
    guardLoop(loop, () => lost++);
    for (let t = 0; t < 100; t++) loop.callback(t, 16);
    expect([drawn, lost, mishaps().length, mishaps()[0]!.text]).toEqual([99, 0, 1, '地圖：Error: 壞了一格']);
  });
  test('偶爾錯一格不會放棄；短時間一直錯才交給出錯頁，而且只叫一次、不再畫', () => {
    plug();
    let now = 0, tries = 0, lost = 0, bad = (n: number) => n % 30 === 0;
    const loop: Loop = { callback: () => { if (bad(++tries)) throw new Error('時好時壞'); } };
    guardLoop(loop, () => lost++, () => now);
    for (let i = 0; i < 6000; i++) { now += 16; loop.callback(now, 16); }
    expect([tries, lost]).toEqual([6000, 0]);
    bad = () => true; tries = 0;
    for (let i = 0; i < 300; i++) { now += 16; loop.callback(now, 16); }
    expect(lost).toBe(1);
    expect(tries).toBeLessThan(25);
  });
  test('真正的畫法晚一點才放進來，也保護得到', () => {
    plug();
    const loop: Loop = { callback: () => {} }; let drawn = 0;
    guardLoop(loop, () => {});
    loop.callback = (t) => { if (t === 0) throw new Error('第一格'); drawn++; };
    for (let t = 0; t < 5; t++) loop.callback(t, 16);
    expect(drawn).toBe(4);
  });
  test('遊戲一做出來就接上保護，真的放棄時會叫出錯頁', () => {
    const code = readFileSync('src/ui/world/index.ts', 'utf-8'), made = code.indexOf('new Phaser.Game('), on = code.search(/^ *guardLoop\(game\.loop\b.*emit\('lost'\)\);$/m);
    expect(made).toBeGreaterThan(0); expect(on).toBeGreaterThan(made);
    // 中間不能等別的事，等的時候已經在畫了
    expect(code.slice(made, on)).not.toContain('await');
    expect(readFileSync('src/ui/useWalk.ts', 'utf-8')).toMatch(/on\('lost', .*setLost\(true\)/);
  });
});

describe('出錯頁', () => {
  test('先真的存一次，照結果說話', async () => {
    const good = shelf('ok'), full = shelf('full'), hang = shelf('hang'), flawed = shelf('ok'), nowhere = shelf('ok', 'none');
    flawed.book.save.player.coins = NaN;
    expect([await lastSave(null), await lastSave(good.book), good.wrote.length, await lastSave(full.book), await lastSave(hang.book, 30), await lastSave(flawed.book), await lastSave(nowhere.book)])
      .toEqual(['none', 'saved', 1, 'lost', 'lost', 'flaw', 'nowhere']);
    for (const s of [good, full, hang, flawed, nowhere]) s.book.close();
  });
  test('另一個分頁先存了：照實說，也不會說成「再存一次」就好', async () => {
    let stored: SaveData | null = null;
    const b: Backend = { where: 'device', read: async () => stored, write: async (_, s) => { stored = structuredClone(s); }, remove: async () => {}, aside: null };
    const open = () => new Book(b, 0, defaultSave(), content, () => {}, undefined, 60_000), mine = open(), theirs = open();
    await theirs.saveNow(); mine.act({ type: 'sound', on: false });
    expect([await lastSave(mine), mine.state, await lastSave(mine)]).toEqual(['conflict', 'conflict', 'conflict']);
    mine.close(); theirs.close();
  });
  test('還沒存好以前，不會說已經存好了', () => {
    held.book = shelf('full').book;
    const page = renderToStaticMarkup(h(Broken));
    expect(page).toContain('正在把進度存好');
    expect(page).not.toContain('進度存好了'); expect(page).not.toContain('已經存好');
    held.book.close();
  });
});

describe('短紙條', () => {
  test('回到地圖才出現；只是一格記錯時，請人重新打開，不給帶不走的檔案', async () => {
    const { book } = shelf('full'), look = (show: boolean) => renderToStaticMarkup(h(Stuck, { book, show }));
    expect(look(false)).toBe('');
    expect(look(true)).toContain('帶走這本書');
    book.save.player.coins = NaN; await book.saveNow(); book.close();
    expect(look(true)).toContain('重新打開'); expect(look(true)).not.toContain('帶走這本書');
  });
  test('書只在記憶體裡又記錯一格：不叫人重新打開，不然整本都不見', async () => {
    const { book } = shelf('full', 'none'); book.save.player.coins = NaN;
    for (let i = 0; i < 3; i++) await book.saveNow();
    book.close();
    const page = renderToStaticMarkup(h(EditionContext, { value: { risky: true, renew: async () => null } }, h(Stuck, { book, show: true })));
    expect(page).toContain('這本書就會不見'); expect(page).not.toContain('>重新打開<'); expect(page).toContain('data-back="true"');
  });
});

test('重新整理過還是同一版，才給「先用這一版」；換了版或書正常打開過，就從頭算', () => {
  const g2 = globalThis as unknown as { sessionStorage?: unknown }, had = g2.sessionStorage, box = new Map<string, string>();
  g2.sessionStorage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); }, removeItem: (k: string) => { box.delete(k); } };
  const goOn = () => renderToStaticMarkup(h(Newer, { onGoOn: () => {} })).includes('先用這一版');
  try {
    expect(goOn()).toBe(false);
    refreshing(); expect(goOn()).toBe(true);
    // 同一個分頁第二次遇到更新
    settled(); expect(goOn()).toBe(false);
    refreshing(); for (const k of box.keys()) box.set(k, '版本 0.0.1（別的一版）');
    expect(goOn()).toBe(false);
  } finally { g2.sessionStorage = had; }
});

describe('原文', () => {
  test('原文收不起來就不刪；帶走以後說要刪才真的刪。好的書照刪', async () => {
    const gone: number[] = [], b: Backend = { where: 'device', read: async () => null, write: async () => {}, remove: async (n) => { gone.push(n); }, aside: null };
    const torn = { broken: true as const, raw: '{"player":', later: false };
    plug(true);
    expect([await dropBook(b, 0, torn), gone]).toEqual([false, []]);
    expect([await dropBook(b, 0, torn, true), gone]).toEqual([true, [0]]);
    expect([await dropBook(b, 2, { save: defaultSave() }), gone]).toEqual([true, [0, 2]]);
    plug();
    expect([await dropBook(b, 1, torn), gone, (await asides()).map((a) => a.text)]).toEqual([true, [0, 2, 1], ['{"player":']]);
  });
  test('資料庫不能用時收在存檔旁邊；同一份只收一次；存不進去會說', async () => {
    plug();
    await setAside(1, '{"player":'); await setAside(1, '{"player":'); await setAside(0, { version: 9 });
    expect((await asides()).map((a) => [a.slot, a.text]).sort()).toEqual([[0, '{"version":9}'], [1, '{"player":']]);
    await dropAsides(); expect(await asides()).toEqual([]);
    plug(true);
    await expect(setAside(0, 'x')).rejects.toThrow('滿了');
  });
  test('讀不出來的書：先看到「帶走原檔」，刪除收在後面', () => {
    const none = () => {}, page = (later: boolean) => renderToStaticMarkup(h(Load, { slots: [{ broken: true, raw: '{', later }, null, null], where: 'device', ready: true, onOpen: none, onRemove: async () => true, onCarry: none, onBack: none }));
    expect(page(false)).toMatch(/讀不出來.*帶走原檔.*<details>.*刪除/);
    expect(page(true)).toMatch(/新版的遊戲寫的.*重新整理.*帶走原檔.*<details>.*刪除/);
  });
});

test('錯誤只留最近十筆，複製出去時名字換掉、網址只剩檔名', () => {
  plug();
  for (let i = 0; i < 14; i++) noteMishap('程式', new Error(`小安的第 ${i} 個錯 https://example.com/a/b/game-1.js?x=1`));
  noteMishap('程式', new Error('小安的第 13 個錯 https://example.com/a/b/game-1.js?x=1'));
  expect(mishaps().length).toBe(10);
  const out = hide(mishapLines(), ['小安']);
  expect(out).toContain('第 13 個錯 b/game-1.js'); expect(out).not.toContain('小安'); expect(out).not.toContain('example.com');
  plug(true); expect(() => noteMishap('程式', new Error('沒地方記'))).not.toThrow();
});
