/** 開機與更新：首頁說得出為什麼打不開、換版時安靜提醒、出版前擋得住、出錯退得回去 */
import { afterEach, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Cut, Gone, patience, steadyJson, Unread } from '../assets/runtime/steady.ts';
import { bootBody, LONG, NEWEST, SAY, SLOW } from '../scripts/boot.ts';
import { heavy } from '../scripts/doctor.ts';
import { breaks, judge, probes, readBack, shapeOf, type Shape } from '../scripts/release-check.ts';
import { blockOf, CEILING, said } from '../scripts/weight.ts';
import { parseSave, saveSchema } from '../src/save/schema.ts';
import { defaultSave } from '../src/save/types.ts';
import { AWAY, changeover, editionFrom, type Fault, faultOf, renewed, reopen, UNKEPT, UNSAVED } from '../src/ui/edition.ts';
import { insideApp, Outside, outsideUrl } from '../src/ui/Outside.tsx';
import { Late } from '../src/ui/Late.tsx';
import { needPacks, packsFrom } from '../src/ui/packs.ts';
import { EditionContext, NEWER, Renewed, UnsentLine } from '../src/ui/Renewed.tsx';
import { Waiting } from '../src/ui/Sheets.tsx';
import { openBackend } from '../src/ui/storage.ts';
import { BUILD } from '../src/ui/version.ts';
import { Book } from '../src/save/book.ts';
import { content } from '../src/ui/content.ts';
import type { ZodTypeAny } from 'zod';
import { giveBack, lend } from './kit/borrow.ts';
import { later, start, stop, through } from './kit/clock.ts';

const root = `${import.meta.dir}/..`;

describe('一打開', () => {
  const html = bootBody({ css: 'game-a.css', js: 'game-b.js', stamp: '版本 1' }), code = /<script>([\s\S]*?)<\/script>/.exec(html)![1]!;
  /** 只有這幾樣東西的瀏覽器 */
  const open = (books: Record<string, string> = {}, reads: object = Function) => {
    interface El { id: string; text: string; style: Record<string, string>; onclick?: () => void; innerHTML: string; appendChild: (t: string) => void }
    const make = (id: string): El => ({ id, text: '', style: {}, set innerHTML(_: string) { this.text = ''; }, get innerHTML() { return this.text; }, appendChild(t: string) { this.text += t; } });
    const all = ['root', 'boot', 'boot-say', 'boot-kept', 'boot-again', 'boot-why'].map(make), timers: [() => void, number][] = [], heard: ((e: object) => void)[] = [];
    let reloads = 0;
    const el = (id: string) => all.find((e) => e.id === id) ?? null, win = { addEventListener: (_: string, f: (e: object) => void) => heard.push(f) } as unknown as { bootLost: () => void; bootOld: () => void };
    new Function('document', 'localStorage', 'location', 'window', 'setTimeout', 'Function', code)({ getElementById: el, createTextNode: (t: string) => t }, { getItem: (k: string) => books[k] ?? null }, { reload: () => reloads++ }, win, (f: () => void, ms: number) => timers.push([f, ms]), reads);
    return { el: (id: string) => el(id)!, win, after: (ms: number) => timers.filter(([, at]) => at === ms).forEach(([f]) => f()), error: (e: object) => heard.forEach((f) => f(e)), started: () => all.splice(1), reloads: () => reloads };
  };
  test('舊瀏覽器也看得懂這幾行；樣式擋不住第一句話', () => {
    // 試試看懂不懂新寫法的那一句包在字串裡，舊瀏覽器不會先被它絆倒
    expect(code).toContain(JSON.stringify(NEWEST));
    expect(code.replace(JSON.stringify(NEWEST), '')).not.toMatch(/=>|\blet\b|\bconst\b|`|\?\.|\?\?|\bclass\b/);
    expect(html.indexOf('boot-say')).toBeLessThan(html.indexOf('game-a.css'));
  });
  test('太慢先說還在下載，更久才給按鈕；開始玩以後就不再出聲', () => {
    const p = open(); p.after(SLOW);
    expect(p.el('boot-say').text).toBe(SAY.slow); expect(p.el('boot-again').style.display).toBe('none');
    p.after(LONG); expect(p.el('boot-again').style.display).toBe('inline-block');
    p.el('boot-again').onclick!(); expect(p.reloads()).toBe(1);
    const q = open(); q.started(); q.after(SLOW); q.error({ filename: 'https://a/game-b.js', message: 'x' });
  });
  test('抓不到與跑不動分開說，都有「再試一次」；先壞掉的才算數', () => {
    const p = open(); p.win.bootLost(); p.after(SLOW);
    expect(p.el('boot-say').text).toBe(SAY.lost); expect(p.el('boot-again').style.display).toBe('inline-block');
    const q = open(); q.error({ filename: 'chrome-extension://x/a.js', message: '別人的錯' }); expect(q.el('boot-say').text).toBe('');
    q.error({ filename: 'https://a.io/g/game-b.js', message: 'boom' });
    expect(q.el('boot-say').text).toBe(SAY.broke); expect(q.el('boot-why').text).toBe('boom');
  });
  test('真的看不懂新寫法才說太舊；只是出錯，或只收到一半，不叫人換瀏覽器；有書就不要換', () => {
    const old = class { constructor() { throw new SyntaxError('Unexpected token'); } }, e = { filename: 'https://a.io/g/game-b.js', message: 'SyntaxError: Unexpected end of input' }, books = { 'dragon-book-1': '{}' };
    const said = (...a: Parameters<typeof open>) => { const p = open(...a); p.error(e); return p.el('boot-say').text; };
    expect([said(), said(books), said({}, old), said(books, old)]).toEqual([SAY.broke, SAY.broke, SAY.old, SAY.oldKept]);
    const p = open(books); p.win.bootOld(); expect(p.el('boot-say').text).toBe(SAY.oldKept);
    for (const text of [SAY.broke, SAY.oldKept]) expect(text).not.toContain('換一個');
  });
  test('真的有書才說「你的書還在」', () => {
    for (const [books, shown] of [[{}, 'none'], [{ 'dragon-book-2': '{}' }, 'block']] as const) { const p = open(books); p.win.bootLost(); expect(p.el('boot-kept').style.display).toBe(shown); }
  });
});

describe('換版', () => {
  afterEach(() => { start(); editionFrom(null); packsFrom(null); });
  test('版本不同才算；一分鐘看一次；看不到不亂說', async () => {
    let looks = 0, build: unknown = '開發中';
    editionFrom(async () => { looks++; return { build }; });
    expect(await renewed(0)).toBe(false); build = '新的';
    expect(await renewed(30_000)).toBe(false); expect(looks).toBe(1);
    expect(await renewed(61_000)).toBe(true);
    editionFrom(async () => { throw new Error('斷線'); }); expect(await renewed()).toBe(false);
    editionFrom(async () => ({})); expect(await renewed()).toBe(false);
  });
  test('看過有新版以後斷線，還是說斷線', async () => {
    let on = true;
    editionFrom(async () => { if (!on) throw new Error('斷線'); return { build: '新的' }; });
    expect(await renewed()).toBe(true); on = false;
    expect(await faultOf(new Error('Failed to fetch'))).toBe('net'); expect(await renewed()).toBe(true);
    on = true; expect(await faultOf(new Error('404'))).toBe('renewed');
    // 紙條沒有人在等，手機忙的時候慢一點回來也算數
    stop(); editionFrom(() => later(4300, { build: '新的' })); expect(await through(renewed())).toBe(true);
  });
  test('拿不到新的首頁就不重新整理', async () => {
    let reloads = 0;
    const with_ = async (f: () => Promise<Response>) => { lend('fetch', f); return reopen(); };
    lend('location', { pathname: '/', search: '', reload: () => { reloads++; } });
    try {
      expect(await with_(async () => { throw new TypeError('Failed to fetch'); })).toBe(false);
      expect(await with_(async () => new Response('', { status: 503 }))).toBe(false); expect(reloads).toBe(0);
      expect(await with_(async () => new Response('<!doctype html>'))).toBe(true); expect(reloads).toBe(1);
    } finally { giveBack(); }
  });
  test('先存檔再重新打開；存不進去、連不上都留在原地', async () => {
    let opened = 0; const open = (ok: boolean) => async () => { opened++; return ok; };
    expect(await changeover(false, async () => false, open(true))).toBe(UNSAVED); expect(opened).toBe(0);
    expect(await changeover(false, async () => true, open(false))).toBe(AWAY);
    expect(await changeover(false, null, open(true))).toBeNull(); expect(opened).toBe(2);
  });
  test('瀏覽器不能存檔時，書只在記憶體裡：寫入說成功，也不可以重新打開', async () => {
    lend('window', {}); lend('localStorage', null); Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
    const backend = await openBackend().finally(giveBack);
    expect(backend.where).toBe('none');
    const book = new Book(backend, 0, defaultSave('小騎士', 3), content, () => undefined); let opened = 0;
    expect(await book.saveNow()).toBe(true); book.close();
    expect(await changeover(true, () => book.saveNow(), async () => { opened++; return true; })).toBe(UNKEPT); expect(opened).toBe(0);
    const play = readFileSync(`${root}/src/ui/usePlay.ts`, 'utf-8');
    expect(play).toContain("risky = shelf.backend?.where === 'none' && (!!book.current || !!shelf.slots?.some(Boolean))");
    expect(play).toContain('fresh: seen.fresh && !risky');
  });
  test('存不起來時，每一張紙條都不說進度還在，也沒有「重新打開」；換了版一律留著「再試一次」', () => {
    const at = (risky: boolean, page: ReactElement) => renderToStaticMarkup(createElement(EditionContext.Provider, { value: { risky, renew: async () => null } }, page));
    const wait = (risky: boolean, fault: Fault) => at(risky, createElement(Waiting, { wait: { retry: () => undefined, fault }, onLater: () => undefined }));
    const line = (risky: boolean, newer: boolean) => at(risky, createElement(UnsentLine, { newer, what: '沒送到。', onRetry: () => undefined }));
    for (const html of [...(['renewed', 'gone', 'unread', 'net'] as const).map((f) => wait(true, f)), line(true, true)]) {
      expect(html).toContain(UNKEPT); expect(html).toContain('再試一次</button>');
      expect(html).not.toContain('進度都還在'); expect(html).not.toContain('重新打開</button>'); expect(html).not.toContain('先重新打開');
    }
    for (const html of [wait(false, 'renewed'), line(false, true)]) { expect(html).toContain('再試一次</button>'); expect(html).toContain('重新打開</button>'); }
    expect(line(false, true)).toContain(NEWER); expect(line(false, false)).not.toContain('重新打開');
    for (const f of ['renewed', 'gone', 'unread', 'net'] as const) expect(wait(false, f)).toContain('你的進度都還在');
  });
  test('讀不懂不怪網路；換了版先說換版', async () => {
    expect(await faultOf(new Error('Failed to fetch'))).toBe('net'); expect(await faultOf(new Gone('404'))).toBe('gone');
    packsFrom(async () => ({ stories: [{ 新格式: 1 }], quests: [], banks: [], readings: [], tales: [], traces: [], folk: [], heard: [] }));
    const why = await needPacks(['millstone']).then(() => null, (e: unknown) => e);
    expect(why).toBeInstanceOf(Unread); expect(await faultOf(why)).toBe('unread');
    const was = { ...patience }; Object.assign(patience, { tries: 1 }); lend('fetch', async () => new Response('<html>請先登入</html>'));
    try { expect(await steadyJson('x').then(() => null, (e: unknown) => e)).toBeInstanceOf(Unread); } finally { giveBack(); Object.assign(patience, was); }
    editionFrom(async () => ({ build: '新的' })); expect(await faultOf(why)).toBe('renewed');
    const say = (fault: 'renewed' | 'unread' | 'net') => renderToStaticMarkup(createElement(Waiting, { wait: { retry: () => undefined, fault }, onLater: () => undefined }));
    expect(say('renewed')).toContain('書有新的一版'); expect(say('renewed')).toContain('重新打開</button>');
    expect(say('renewed')).not.toContain('網路'); expect(say('unread')).toContain('不是網路的問題');
    expect(say('net')).toContain('網路好像斷了');
  });
  test('程式自己出錯：版本檔問得到就不怪網路，留「重新打開」和進度的說明；問不到才說斷線', async () => {
    const oops = new TypeError("Cannot read properties of undefined (reading 'nodes')");
    editionFrom(async () => ({ build: BUILD })); expect(await faultOf(oops)).toBe('broken');
    // 網站版以外沒有版本檔、斷線、連上要先登入的無線網路：分不出來，不說網路是通的
    editionFrom(null); expect(await faultOf(oops)).toBe('net');
    editionFrom(async () => { throw new TypeError('Failed to fetch'); }); expect(await faultOf(oops)).toBe('net');
    editionFrom(async () => JSON.parse('<html>請先登入</html>') as { build?: unknown }); expect(await faultOf(oops)).toBe('net');
    const at = (risky: boolean, page: ReactElement) => renderToStaticMarkup(createElement(EditionContext.Provider, { value: { risky, renew: async () => null } }, page)), nop = () => undefined;
    const pages = (risky: boolean) => [createElement(Waiting, { wait: { retry: nop, fault: 'broken' }, onLater: nop }), createElement(UnsentLine, { newer: false, broken: true, what: '沒送到。', onRetry: nop }), createElement(Late, { fault: 'broken', tries: 0, kept: true, onRetry: nop })].map((p) => at(risky, p));
    for (const html of [...pages(false), ...pages(true)]) { expect(html).toContain('網路是通的'); expect(html).not.toContain('斷了'); expect(html).toContain('再試一次</button>'); }
    for (const html of pages(false)) { expect(html).toContain('重新打開</button>'); expect(html).toMatch(/都還在/); }
    for (const html of pages(true)) { expect(html).not.toContain('重新打開</button>'); expect(html).not.toMatch(/都還在/); }
  });
  test('翻書時抓內容：登入頁不說是字亂掉；送到一半斷掉不下定論；伺服器出錯才說遊戲出錯', async () => {
    const was = { ...patience }; Object.assign(patience, { tries: 1 });
    const lose = async (get: () => Promise<Response>) => { lend('fetch', get); try { return await steadyJson('x').then(() => null, (e: unknown) => e); } finally { giveBack(); } };
    try {
      const portal = await lose(async () => new Response('<html>請先登入</html>')), half = await lose(async () => new Response(new ReadableStream({ start(c) { c.enqueue(new Uint8Array(9)); c.error(new TypeError('network error')); } })));
      const off = await lose(async () => { throw new TypeError('Failed to fetch'); }), down = await lose(async () => new Response('', { status: 500 }));
      expect(portal).toBeInstanceOf(Unread); expect(half).toBeInstanceOf(Cut); expect(off).toBeInstanceOf(Cut);
      editionFrom(async () => JSON.parse('<html>請先登入</html>') as { build?: unknown }); for (const e of [portal, half, off]) expect(await faultOf(e)).toBe('net');
      editionFrom(async () => ({ build: BUILD })); expect(await Promise.all([portal, half, off, down].map(faultOf))).toEqual(['unread', 'cut', 'cut', 'broken']);
      const say = renderToStaticMarkup(createElement(Waiting, { wait: { retry: () => undefined, fault: 'cut' }, onLater: () => undefined })); expect(say).not.toMatch(/網路|出了錯/); expect(say).toContain('再試一次</button>');
    } finally { Object.assign(patience, was); }
  });
  test('網路太慢、資料停住：就算版本檔問得到，也不說是遊戲出錯', async () => {
    stop(); editionFrom(async () => ({ build: BUILD })); const was = { ...patience }; Object.assign(patience, { tries: 1 });
    lend('fetch', () => new Promise<Response>(() => undefined));
    try { expect(await faultOf(await through(steadyJson('x').then(() => null, (e: unknown) => e)))).toBe('slow'); } finally { giveBack(); Object.assign(patience, was); }
  });
  test('戰鬥、讀故事和大地圖都不看', () => {
    expect(readFileSync(`${root}/src/ui/usePlay.ts`, 'utf-8')).toContain("walk.where === 'zone' && trip.free ? zone.id : ''");
    expect(renderToStaticMarkup(createElement(Renewed))).not.toContain('等一下');
  });
  test('劇本與題庫的檔名帶內容指紋，程式照著清單拿', () => {
    expect(readFileSync(`${root}/src/ui/main-packs.ts`, 'utf-8')).toContain('__PACKS__[id]');
    expect(readFileSync(`${root}/scripts/build-demo.ts`, 'utf-8')).toContain('`${id}-${mark(s)}`');
  });
  test('只有在別的 App 裡打開才提醒，網址帶著給 LINE 的參數', () => {
    const [line, fb, ig, safari, chrome] = ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/14.0.0', 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/440.0;]', 'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148 Instagram 300.0.0.1', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36'] as const;
    expect([line, fb, ig, safari, chrome].map(insideApp)).toEqual([true, true, true, false, false]);
    expect(outsideUrl('https://a.io/g/?debug=1#x')).toBe('https://a.io/g/?openExternalBrowser=1');
    expect(renderToStaticMarkup(createElement(Outside, { used: true, agent: safari }))).toBe('');
    expect(readFileSync(`${root}/README.md`, 'utf-8')).toContain('/?openExternalBrowser=1)');
  });
  test('新加的字，字型裡都有', () => {
    const have = new Set(readFileSync(`${root}/src/ui/fonts/chars.txt`, 'utf-8'));
    const text = ['Renewed.tsx', 'Outside.tsx', 'Sheets.tsx', 'edition.ts'].map((f) => readFileSync(`${root}/src/ui/${f}`, 'utf-8')).join('');
    expect([...new Set(text)].filter((c) => /[\u3400-\u9fff]/.test(c) && !have.has(c))).toEqual([]);
  });
});

describe('出版前檢查', () => {
  const was: Shape = { scripts: { q1: { beats: 2, nodes: { a: null, c: [{ text: '去河邊', next: 'x' }, { text: '回家', next: 'y' }] } } }, items: ['lamp'], foes: ['owl'], places: ['mill'] };
  const now = (f: (s: Shape) => void): string[] => { const s = structuredClone(was); f(s); return breaks(was, s).map((b) => b.key); };
  test('少了頁、換了選項順序、少了任務、物品、對手或地點都找得到', () => {
    expect(now((s) => { delete s.scripts.q1; })).toEqual(['任務/q1']);
    expect(now((s) => { delete s.scripts.q1!.nodes.a; s.scripts.q1!.beats = 1; })).toEqual(['任務/q1/段落', '任務/q1/a']);
    expect(now((s) => { s.scripts.q1!.nodes.c!.reverse(); })).toEqual(['任務/q1/c/選項']);
    expect(now((s) => { s.scripts.q1!.nodes.c!.pop(); })).toEqual(['任務/q1/c/選項']);
    expect(now((s) => { s.scripts.q1!.nodes.c = [{ text: '回家吧', next: 'y' }, { text: '去河邊走走', next: 'x' }]; })).toEqual(['任務/q1/c/選項']);
    expect(now((s) => { s.items = []; s.foes = []; s.places = []; })).toEqual(['物品/lamp', '對手/owl', '地點/mill']);
  });
  test('改字、改接到哪裡、加在後面都不擋；例外要寫原因和主人哪天同意才算', () => {
    expect(now((s) => { const c = s.scripts.q1!.nodes.c!; c[0]!.text = '到河邊看看'; c[1]!.next = 'z'; c.push({ text: '等等', next: 'w' }); s.scripts.q1!.beats = 3; s.items.push('rope'); })).toEqual([]);
    const found = [{ key: '物品/lamp', what: '' }], why = '換成新燈，讀檔時會補';
    expect(judge(found, []).stop).toHaveLength(1);
    expect(judge(found, [{ key: '物品/lamp', why, ok: '' }])).toMatchObject({ stop: found, blank: ['物品/lamp'] });
    expect(judge(found, [{ key: '物品/lamp', why, ok: '主人 2026-12-28' }, { key: '對手/owl', why, ok: '主人 2026-12-28' }])).toMatchObject({ stop: [], idle: ['對手/owl'] });
  });
  test('現在的內容讀得出形狀，和自己比沒有差別', () => {
    const s = shapeOf(root);
    expect(Object.keys(s.scripts).length).toBeGreaterThan(500); expect(s.items.length).toBeGreaterThan(300); expect(s.places.length).toBeGreaterThan(40);
    expect(breaks(s, s)).toEqual([]);
    // 城區的檔名排在城的前面，也寫著同一章；要從城那一份算，不然序章會變成 0 段，少了段落也查不出來
    const city = JSON.parse(readFileSync(`${root}/src/content/maps/everlight.json`, 'utf-8')) as { story: string; beats: unknown[] };
    expect(city.beats.length).toBeGreaterThan(0); expect([city.story, s.scripts['ch-g0-last-line']!.beats]).toEqual(['ch-g0-last-line', city.beats.length]);
  });
  test('範例存檔自動放進每個選項與上限：舊的讀檔程式讀不懂或會弄丟的，都說得出是哪一格', () => {
    const list = probes(saveSchema as unknown as ZodTypeAny, parseSave(defaultSave('小騎士', 3)));
    expect(readBack(list, parseSave, parseSave)).toMatchObject({ unread: [], lost: [] });
    // 0.6.14 的讀檔程式：加工最多兩次，也還沒有遇敵頻率
    const old = (raw: unknown) => { const s = parseSave(raw) as unknown as { progress: { tempered: Record<string, number> }; settings: { encounterRate?: string } }; if (Object.values(s.progress.tempered).some((n) => n > 2)) throw new Error('too_big'); delete s.settings.encounterRate; return s; };
    expect(readBack(list, parseSave, old)).toMatchObject({ unread: ['progress.tempered.*'], lost: ['settings.encounterRate'] });
  });
  test('打開要下載多少，說得出最大的幾塊', () => {
    expect(blockOf('../node_modules/phaser/dist/phaser.esm.js')).toBe('phaser'); expect(blockOf('src/content/maps/millstone.json')).toBe('src/content/maps'); expect(blockOf('src/ui/art-list.ts')).toBe('src/ui/art-list.ts');
    expect(said({ first: CEILING + 1, parts: { 主程式: 1024 }, biggest: [['phaser', 2048]] }).join()).toContain('phaser 2 KB');
    const dir = mkdtempSync(`${tmpdir()}/weight-`), weigh = (first: number) => { writeFileSync(`${dir}/w.json`, JSON.stringify({ first, parts: {}, biggest: [] })); return heavy(`${dir}/w.json`).found; };
    expect(weigh(CEILING)).toEqual([]); expect(weigh(CEILING + 1)[0]).toMatchObject({ must: true }); expect(heavy(`${dir}/none.json`).found).toEqual([]);
    rmSync(dir, { recursive: true, force: true });
  });
});

/** 在暫存資料夾裡用假的遠端走一次，絕不碰真的 origin */
describe('出版與退版演練', () => {
  const dir = mkdtempSync(`${tmpdir()}/publish-`), repo = `${dir}/repo`, far = `${dir}/far.git`;
  // 提交時 git 會把真的倉庫寫在 GIT_DIR 等變數裡，一定要拿掉，不然會改到真的那一個
  // 正式出版會把上一版的提交傳給 doctor。演練的假遠端有自己的歷史，只有明確指定時才傳入。
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_') && k !== 'PUBLISHED')) as Record<string, string>;
  const sh = (cmd: string[], env: Record<string, string> = {}, cwd = repo) => { const p = Bun.spawnSync(cmd, { cwd, env: { ...clean, REMOTE: far, ...env } }); return { ok: p.exitCode === 0, out: `${p.stdout}${p.stderr}` }; };
  const git = (...a: string[]) => sh(['git', ...a]).out.trim(), live = (f: string) => { const p = sh(['git', '-C', far, 'show', `gh-pages:${f}`]); return p.ok ? p.out : null; };
  const publish = (...a: string[]) => sh(['bash', 'scripts/publish-web.sh', ...a]);
  const write = (f: string, text: string) => writeFileSync(`${repo}/${f}`, text);
  /** 打包第 n 版 */
  const pack = (n: number, manifest = true) => {
    rmSync(`${repo}/dist/web`, { recursive: true, force: true }); for (const d of ['packs', 'img']) mkdirSync(`${repo}/dist/web/${d}`, { recursive: true });
    const own = manifest ? [`game-v${n}.js`, `part-v${n}.js`, `img/song-v${n}.woff2`, `packs/mill-v${n}.json`, 'packs/same-v1.json'] : [`game-v${n}.js`, `part-v${n}.js`, `img/song-v${n}.woff2`, 'packs/mill.json', 'packs/same.json'];
    for (const f of own) write(`dist/web/${f}`, f.startsWith('game') ? `import("./part-v${n}.js")` : `${f} 第${n}版`);
    mkdirSync(`${repo}/dist/web/img/map`, { recursive: true }); write('dist/web/img/map/town.webp', '每一版都有'); write(`dist/web/img/map/king-v${n}.webp`, `第${n}版的底圖`);
    write('dist/web/index.html', `<script src="game-v${n}.js">`);
    if (manifest) { write('dist/web/version.json', `{"build":"v${n}"}`); write('dist/web/release.json', JSON.stringify({ commit: git('rev-parse', 'HEAD'), dirty: false, files: own }, null, 1)); }
  };
  const bump = (n: number) => { write('package.json', JSON.stringify({ version: `0.0.${n}`, scripts: { doctor: 'true', 'release-check': 'bash check.sh' } }, null, 2)); git('add', '-A'); git('commit', '-qm', `第 ${n} 版`); };
  test('一版接一版：舊包不出版、上一版的程式與內容多留一版、退得回去、歷史只增不減', () => {
    mkdirSync(`${repo}/scripts`, { recursive: true });
    sh(['git', 'init', '-q', '--bare', far], {}, dir); git('init', '-q'); git('config', 'user.name', 't'); git('config', 'user.email', 't@t'); git('config', 'core.hooksPath', '/dev/null');
    write('scripts/publish-web.sh', readFileSync(`${root}/scripts/publish-web.sh`, 'utf-8')); write('.gitignore', 'dist\nunread\n');
    write('check.sh', 'printf "%s\\n" "$@" >dist/checked\n[ "$1" != saves ] || [ ! -f unread ] || exit 2\n');
    // 第一版是還沒有 release.json 的舊格式，直接放上去
    bump(1); pack(1, false); const env = { GIT_INDEX_FILE: `${dir}/i`, GIT_WORK_TREE: `${repo}/dist/web` };
    sh(['git', 'add', '-A', '-f', '.'], env); const tree = sh(['git', 'write-tree'], env).out.trim(), first = git('commit-tree', tree, '-m', `網站版：0.0.1（來自 ${git('rev-parse', '--short=8', 'HEAD')}）`);
    git('push', '-q', far, `${first}:refs/heads/gh-pages`);

    bump(2); pack(2); bump(3); // 打包以後又有新的提交
    const stale = publish(); expect(stale.ok).toBe(false); expect(stale.out).toContain('先執行 bun run web'); expect(live('index.html')).toContain('v1');
    pack(3);
    write('scripts/untracked.ts', 'export const trial = 1;');
    const untracked = publish(); expect(untracked.ok).toBe(false); expect(untracked.out).toContain('未追蹤'); expect(live('index.html')).toContain('v1');
    rmSync(`${repo}/scripts/untracked.ts`);
    const good = publish(); expect(good.out).toContain('多留'); expect(good.ok).toBe(true);
    expect(live('index.html')).toContain('v3'); expect(live('packs/mill.json')).toContain('第1版'); expect(live('part-v1.js')).not.toBeNull(); expect(live('img/song-v1.woff2')).not.toBeNull();
    bump(4); pack(4); expect(publish().ok).toBe(true);
    expect(live('packs/mill-v3.json')).not.toBeNull(); expect(live('packs/mill.json')).toBeNull(); expect(live('part-v1.js')).toBeNull();
    // 字型用到才下載：開著舊頁面的人，換版以後才走到的章名、署名也要拿得到
    expect(live('img/song-v3.woff2')).not.toBeNull(); expect(live('img/song-v1.woff2')).toBeNull();

    // 換了名字的圖也多留一版：舊頁面這時才打開全圖，底圖不會空白
    expect(live('img/map/king-v3.webp')).not.toBeNull(); expect(live('img/map/king-v1.webp')).toBeNull(); expect(live('kept.txt')).toContain('img/map/king-v3.webp'); expect(live('kept.txt')).not.toContain('town.webp');

    // 出版過，標題卻讀不出是哪個提交：停下來；告訴它是哪一個才繼續
    const was = live('index.html'), odd = sh(['git', '-C', far, 'commit-tree', 'gh-pages^{tree}', '-p', 'gh-pages', '-m', '網站版：換了寫法'], { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' }).out.trim(), before = sh(['git', '-C', far, 'rev-parse', 'gh-pages']).out.trim();
    sh(['git', '-C', far, 'update-ref', 'refs/heads/gh-pages', odd]); bump(5); pack(5);
    const lost = publish(); expect(lost.ok).toBe(false); expect(lost.out).toContain('讀不出上次是從哪個提交出版的'); expect(live('index.html')).toBe(was);
    const told = sh(['bash', 'scripts/publish-web.sh'], { PUBLISHED: git('rev-parse', 'HEAD^') }); expect(told.ok).toBe(true); expect(live('index.html')).toContain('v5');
    const checked = readFileSync(`${repo}/dist/checked`, 'utf8').trim().split('\n');
    expect(checked[0]).toBe(git('rev-parse', 'HEAD^'));
    expect(checked.length).toBe(new Set(checked).size);
    sh(['git', '-C', far, 'update-ref', 'refs/heads/gh-pages', before]);

    write('unread', ''); const no = publish('rollback'); expect(no.ok).toBe(false); expect(no.out).toContain('沒有退'); expect(live('index.html')).toContain('v4');
    rmSync(`${repo}/unread`); const tip = sh(['git', '-C', far, 'rev-parse', 'gh-pages']).out.trim();
    expect(publish('rollback').ok).toBe(true);
    expect(live('index.html')).toContain('v3'); expect(live('version.json')).toContain('v3'); expect(live('part-v4.js')).not.toBeNull();
    expect(sh(['git', '-C', far, 'log', '--format=%s', 'gh-pages']).out).toMatch(/^網站版：退回 0\.0\.3（來自 \w{8}）\n網站版：0\.0\.4/);
    expect(sh(['git', '-C', far, 'merge-base', '--is-ancestor', tip, 'gh-pages']).ok).toBe(true);
    const twice = publish('rollback'); expect(twice.ok).toBe(false); expect(twice.out).toContain('請從上面選一個');
    // 再往前退到沒有 version.json 的那一版：也要讓開著的網頁知道換了
    expect(publish('rollback', first).ok).toBe(true); expect(live('index.html')).toContain('v1'); expect(live('version.json')).toContain('退回');
    rmSync(dir, { recursive: true, force: true });
  });
  test('腳本不強制推送，也不自動加標籤', () => {
    const text = readFileSync(`${root}/scripts/publish-web.sh`, 'utf-8');
    expect(text).not.toMatch(/push[^\n]*(--force|-f\b|\+)|git tag/);
  });
});

test('退版仍能讀到行囊，也要提醒每件物品少掉的欄位及被截短的紀錄', () => {
  const item = { item: 'rope', count: 2, detail: { seal: 1 } };
  const input = { inventory: [item, item], log: [1, 2] };
  const old = () => ({ inventory: [{ ...item, detail: {} }, { ...item, detail: {} }], log: [1] });
  expect(readBack([['行囊', input]], s => s, old)).toEqual({
    unread: [], lost: ['inventory[].detail.seal', 'log[]'], used: 1,
  });
});

test('較晚回來的舊版號不能蓋掉後一趟已確認的版號', async () => {
  const old = Promise.withResolvers<{ build: string }>();
  editionFrom(() => old.promise);
  const first = renewed(1);
  editionFrom(async () => ({ build: '另一版' }));
  expect(await renewed(2)).toBe(true);
  old.resolve({ build: BUILD });
  await first;
  expect(await renewed(3)).toBe(true);
});
