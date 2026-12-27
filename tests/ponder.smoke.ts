/** 想一想：讀完才出現，兩邊的經過不混在一起，孩子寫的字只留在這臺裝置（docs/reflect.md） */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import '../src/ui/packs-all.ts';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { chapters } from '../src/content/catalog.ts';
import { dragonSpeaks, ponderings, readEvents } from '../src/engine/ponder.ts';
import { Book, type Backend } from '../src/save/book.ts';
import { parseSave } from '../src/save/schema.ts';
import { settleBatch } from '../src/save/server.ts';
import { defaultSave } from '../src/save/types.ts';
import { content, quests, scriptOf } from '../src/ui/content.ts';
import { Journal } from '../src/ui/Journal.tsx';
import { PonderPage, ponders } from '../src/ui/Ponder.tsx';
import { thoughts } from '../src/ui/thoughts.ts';

const ended = { beat: 9, at: null, ending: 'x', turns: [] };
const read = (ids: string[], flags: string[] = []) => ({ story: Object.fromEntries(ids.map((id) => [id, ended])), flags });
const pages = (ids: string[], flags: string[] = []) => ponderings(ponders, read(ids, flags)).map((p) => p.page);
const COAL = 'm5-count-together', SONG = ['q3-three-lines', 'ch-g3-harbor-bowl'];

const g = globalThis as unknown as { localStorage?: unknown }, before = g.localStorage;
let disk = new Map<string, string>();
beforeEach(() => { disk = new Map(); g.localStorage = { getItem: (k: string) => disk.get(k) ?? null, setItem: (k: string, v: string) => disk.set(k, v), removeItem: (k: string) => disk.delete(k) }; });
afterEach(() => { g.localStorage = before; });

test('每一則都接在已出版的劇本上，分岔的旗標劇本裡真的會立，說話的人都在那一篇裡', () => {
  const ids = new Set([...chapters.map((c) => c.id), ...quests.map((q) => q.questId)]);
  expect(new Set(ponders.map((p) => p.id)).size).toBe(ponders.length);
  for (const p of ponders) {
    for (const id of p.from) expect(ids.has(id), `${p.id} ${id}`).toBe(true);
    for (const page of p.pages) {
      if (page.if) expect(p.from.some((id) => JSON.stringify(scriptOf(id).nodes).includes(`"flag":"${page.if}"`)), page.if).toBe(true);
      expect(page.ask.endsWith('？'), page.title).toBe(true);
      for (const v of page.views) expect(p.from.some((id) => JSON.stringify(scriptOf(id).nodes).includes(v.who)), v.who).toBe(true);
    }
  }
});
test('沒讀完對應的故事，手札裡什麼也看不到；兩段都要讀的，只讀一段也不出現', () => {
  expect(pages([])).toEqual([]);
  expect(pages([SONG[0]!])).toEqual([]);
  expect(ponderings(ponders, { story: { [COAL]: { ...ended, ending: null, at: 'e06' } }, flags: ['coal-stopped'] })).toEqual([]);
  expect(pages(SONG).map((p) => p.title)).toEqual(['第二句唱蘆花，還是唱銅鐘']);
  const shown = (ids: string[]) => { const s = defaultSave(); s.progress.story = read(ids).story; return renderToStaticMarkup(createElement(Journal, { head: null, tab: 'finds', here: '', save: s, onGo: () => {}, onLead: () => {}, onAnswer: () => {}, onDictate: () => {}, onTable: () => {}, onAgain: () => {} })); };
  expect(shown([])).not.toContain('想一想');
  expect(shown(SONG)).toContain('想一想');
});
test('炭爐的兩邊分開：沒發生的事不會寫成回憶，沒有旗標的舊存檔看事故那一邊', () => {
  const stopped = JSON.stringify(pages([COAL], ['asked-why', 'coal-stopped'])), hurt = JSON.stringify(pages([COAL], ['voted-in', 'coal-hurt'])), old = JSON.stringify(pages([COAL]));
  expect(stopped).not.toMatch(/十一個人|頭開始痛|抬進了|重燒一次火/);
  expect(hurt).not.toMatch(/等一下|還沒有投|沒有進屋|熱水/);
  expect(old).toBe(hurt);
});
test('安全的事寫清楚，兩邊一樣；人物的看法裡沒有人贊成把炭火拿進屋', () => {
  const both = ponders.find((p) => p.id === 'th-coal-vote')!.pages;
  expect(new Set(both.map((p) => p.fact)).size).toBe(1);
  for (const must of ['一氧化碳', '絕對不可以拿進屋裡', '門窗全開也不行', '屋子外面', '119', '不要自己回屋裡']) expect(both[0]!.fact).toContain(must);
  const flood = ponders.find((p) => p.id === 'th-guest-not-listed')!.pages[0]!.fact!;
  for (const must of ['高處', '不要自己下水', '119']) expect(flood).toContain(must);
});
test('不先說破後面的事，也不印會被忘記的名字', () => {
  for (const p of ponders) {
    const text = JSON.stringify(p.pages);
    expect(text).not.toMatch(/希爾薇|天光進前|天亮以前|第四句|作者|一百年/);
    if (p.grade < 5) expect(text).not.toMatch(/灰渡|刮頁|艾薇|小蘆|誓約/);
  }
});
test('幼龍離隊、尾聲換了主角的時候不說話，頁面改寫那一句問題', () => {
  expect(dragonSpeaks(read([COAL]))).toBe(true);
  expect(dragonSpeaks(read(['m7-fog-bell-silent']))).toBe(false);
  expect(dragonSpeaks(read(['m7-fog-bell-silent', 'm7-read-the-road']))).toBe(true);
  const tail = read(['m7-last-shift']).story;
  expect(dragonSpeaks({ story: { ...tail, 'm7-pick-up-the-pen': { ...ended, ending: null, at: 'a03' } } })).toBe(false);
  expect(dragonSpeaks({ story: { ...tail, 'm7-pick-up-the-pen': ended } })).toBe(true);
  const [of] = ponderings(ponders, read(SONG)), show = (speaks: boolean) => renderToStaticMarkup(createElement(PonderPage, { of: of!, book: 'a', speaks, onClose: () => {} }));
  expect(show(true)).toContain(of!.page.dragon);
  expect(show(false)).not.toContain(of!.page.dragon);
  expect(show(false)).toContain(of!.page.ask);
});
test('給別卷和龍巢的已讀事件，只有讀過哪一件、走哪一邊', () => {
  thoughts.keep('a', 'th-coal-vote', '我的祕密');
  expect(readEvents(ponders, read([COAL], ['coal-stopped']))).toEqual([{ id: 'th-coal-vote', thread: 'who-decides', grade: 5, branch: 'coal-stopped' }]);
  expect(readEvents(ponders, read([COAL]))[0]!.branch).toBeNull();
});

describe('孩子寫的字', () => {
  const SECRET = '其實我也有舉手';
  test('再寫一則不蓋掉從前的；沒寫過就是空的，空白的不留', () => {
    expect(thoughts.of('a', 'x')).toEqual([]);
    expect(thoughts.keep('a', 'x', '  ')).toBe(false);
    thoughts.keep('a', 'x', '我還不知道。', new Date('2026-12-26T00:00:00Z')); thoughts.keep('a', 'x', '現在我覺得兩個都對', new Date('2027-06-01T00:00:00Z'));
    expect(thoughts.of('a', 'x').map((t) => t.text)).toEqual(['我還不知道。', '現在我覺得兩個都對']);
  });
  test('寫到一半離開，下次還在；寫好以後才清掉，舊的都留著', () => {
    thoughts.keep('a', 'x', '第一則'); thoughts.hold('a', 'x', '寫到一半');
    expect([thoughts.draft('a', 'x'), thoughts.of('a', 'x').length]).toEqual(['寫到一半', 1]);
    thoughts.keep('a', 'x', '寫完了');
    expect([thoughts.draft('a', 'x'), thoughts.of('a', 'x').length]).toEqual(['', 2]);
  });
  test('不同的書互相看不見；刪掉一本，另一本還在', () => {
    thoughts.keep('a', 'x', SECRET); thoughts.keep('b', 'x', '另一本');
    expect(thoughts.of('b', 'x').map((t) => t.text)).toEqual(['另一本']);
    thoughts.forget('a');
    expect([thoughts.of('a', 'x').length, thoughts.of('b', 'x').length]).toEqual([0, 1]);
  });
  test('裝置存不下來時會說，不假裝存好；還沒有代號的書不寫', () => {
    expect(thoughts.keep('', 'x', SECRET)).toBe(false);
    g.localStorage = { getItem: () => null, setItem: () => { throw new Error('滿了'); }, removeItem: () => {} };
    expect(thoughts.keep('a', 'x', SECRET)).toBe(false);
  });
  test('存檔裡沒有，同一格刪掉重開的書也看不到', async () => {
    const wrote: string[] = [], backend: Backend = { where: 'device', read: async () => null, write: async (_, s) => { wrote.push(JSON.stringify(s)); }, remove: async () => {}, aside: null };
    const one = new Book(backend, 0, defaultSave(), content, () => {}), two = new Book(backend, 0, defaultSave(), content, () => {});
    expect(one.save.sync.book).not.toBe(two.save.sync.book);
    thoughts.keep(one.save.sync.book, 'x', SECRET);
    one.act({ type: 'tick' }); await one.saveNow(); one.close(); two.close();
    expect(wrote.length).toBeGreaterThan(0);
    expect(wrote.join()).not.toContain(SECRET);
    expect(thoughts.of(two.save.sync.book, 'x')).toEqual([]);
    // 存進去再打開，還是同一本
    expect(new Book(backend, 0, parseSave(JSON.parse(wrote.at(-1)!)), content, () => {}).save.sync.book).toBe(one.save.sync.book);
  });
  test('送給伺服器的動作裡沒有；代號由伺服器給，之後不變', async () => {
    let row: unknown = null; const sent: string[] = [];
    const backend: Backend = { where: 'cloud', aside: null, read: async () => row, write: async () => {}, remove: async () => {}, send: async (_, b) => { sent.push(JSON.stringify(b)); row = JSON.parse(JSON.stringify(settleBatch(row, b, new Date(), content).save)); return row; } };
    const b = new Book(backend, 0, defaultSave(), content, () => {});
    b.act({ type: 'tick' }); await b.flush();
    const id = b.save.sync.book;
    expect(id).not.toBe('');
    thoughts.keep(id, 'x', SECRET);
    b.act({ type: 'tick' }); await b.flush(); b.close();
    expect(b.save.sync.book).toBe(id);
    expect(sent.join() + JSON.stringify(row)).not.toContain(SECRET);
  });
  test('舊存檔沒有代號也打得開', () => {
    const old = JSON.parse(JSON.stringify(defaultSave())); delete old.sync.book;
    expect(parseSave(old).sync.book).toBe('');
  });
  test('只有「想一想」和刪書會碰這些字；存檔、規則、學習紀錄、伺服器都不引用', () => {
    const users = [...new Glob('src/**/*.{ts,tsx}').scanSync('.')].filter((f) => /from ['"][^'"]*\/thoughts\.ts['"]/.test(readFileSync(f, 'utf-8'))).sort();
    expect(users).toEqual(['src/ui/Ponder.tsx', 'src/ui/useShelf.ts']);
    expect([...new Glob('src/**/*.{ts,tsx}').scanSync('.')].filter((f) => readFileSync(f, 'utf-8').includes('dragon-book-thoughts'))).toEqual(['src/ui/thoughts.ts']);
    expect(readFileSync('src/ui/thoughts.ts', 'utf-8')).not.toMatch(/console\.|fetch\(/);
  });
});
