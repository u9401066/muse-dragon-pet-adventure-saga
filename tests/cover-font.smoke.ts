/** Smoke：整套字型還沒到以前會看到的畫面，字都要在封面小字型裡；少一個就要重跑 scripts/fonts/cover-text.ts 和 cover.py（docs/packs.md） */
import { afterAll, beforeEach, expect, test } from 'bun:test';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { coverChars, screens } from '../scripts/fonts/cover-text.ts';
import { SAY } from '../scripts/boot.ts';
import { mayFetch } from '../assets/runtime/media.ts';
import { defaultSave } from '../src/save/types.ts';
import { zones } from '../src/ui/content.ts';
import { Opening } from '../src/ui/Opening.tsx';
import { Outside } from '../src/ui/Outside.tsx';
import { Renewed } from '../src/ui/Renewed.tsx';
import { Broken } from '../src/ui/Safe.tsx';
import { Waiting } from '../src/ui/Sheets.tsx';
import { Load, Title, type Slot } from '../src/ui/Title.tsx';
import type { Fault } from '../src/ui/edition.ts';
import { onPage } from './page.ts';

const root = `${import.meta.dir}/..`, css = await Bun.file(`${root}/src/ui/fonts/cover.css`).text(), game = await Bun.file(`${root}/src/ui/game.css`).text();
/** 樣式裡寫的範圍，才是瀏覽器真的會拿小字型來畫的字 */
const ranged = (text: string, file: string): Set<string> => {
  const at = text.split('\n').find((l) => l.includes(file)), out = new Set<string>();
  for (const [, a, b] of (at?.split('unicode-range:')[1] ?? '').matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/g)) for (let c = parseInt(a!, 16); c <= parseInt(b ?? a!, 16); c++) out.add(String.fromCodePoint(c));
  return out;
};
const kai = ranged(css, 'kai-cover'), fix = ranged(game, 'round-fix'), round = new Set([...ranged(css, 'round-cover'), ...fix]);
/** 　是空白，兩套字型本來就沒有 */
const lacks = (text: string) => [...new Set(text)].filter((c) => !/[\p{C}\u3000]/u.test(c) && !(kai.has(c) && round.has(c)));

test('封面、開新書、讀存檔、選單、設定、提示、出錯和開頭那幾頁，小字型一個字也不少', () => {
  expect(fix.size).toBeGreaterThan(5);
  const said = screens();
  expect(Object.keys(said)).toEqual(['封面', '搬存檔', '載入與更新', '出錯', '設定第一層', '書名與地名', '還沒載好', '開場', '第一頁', '日期與標點']);
  for (const [name, text] of Object.entries(said)) expect([name, text.length > 40, lacks(text)]).toEqual([name, true, []]);
  expect(coverChars().length).toBeGreaterThan(600);
});
test('字表和樣式對得起來；四個檔都在，合起來不到整套的四分之一', async () => {
  expect([...await Bun.file(`${root}/src/ui/fonts/cover.txt`).text()].filter((c) => c !== '\n')).toEqual(coverChars());
  const size = (f: string) => Bun.file(`${root}/src/ui/fonts/${f}.woff2`).size;
  for (const f of ['kai-cover', 'round-cover', 'blank-game']) { expect(css).toContain(`url('./${f}.woff2')`); expect(size(f)).toBeGreaterThan(200); }
  expect(size('kai-cover') + size('round-cover')).toBeLessThan((size('kai-game') + size('round-game')) / 4);
  // 空白字型：解開以後超過一百倍，瀏覽器會當成壞檔，缺的字就混進手機的字型
  const blank = new DataView(await Bun.file(`${root}/src/ui/fonts/blank-game.woff2`).arrayBuffer());
  expect(blank.getUint32(16) / blank.byteLength).toBeLessThan(50);
  // 整套只由 typeface.ts 在背後抓。寫回樣式裡，遇到一個小字型沒有的字，就會跟封面搶網路
  expect(game + css).not.toMatch(/url\([^)]*(kai|round)-game/);
});
test('小字型和空白字型是從現在這一份整套字型拆出來的；重做了 kai-game、round-game 或 round-fix，就要重跑 cover.py', async () => {
  for (const f of ['kai-game', 'round-game', 'round-fix']) expect(css).toContain(`${f} ${new Bun.CryptoHasher('sha256').update(await Bun.file(`${root}/src/ui/fonts/${f}.woff2`).arrayBuffer()).digest('hex').slice(0, 16)}`);
});
test('真的畫出來的封面、讀取存檔、開場、等候和出錯頁，也都沒有漏字', () => {
  const nop = () => undefined, never = async () => false, save = defaultSave(), text = (e: ReactElement) => renderToStaticMarkup(e).replace(/<[^>]*>/g, '').replace(/&\w+;/g, '');
  const slots: Slot[] = [{ save }, { broken: true, raw: '', later: false }, { broken: true, raw: '', later: true }];
  const front = (s: Slot[] | null, more: object = {}) => h(Title, { slots: s, where: 'device', ready: true, failed: null, onAgain: nop, error: false, onOpen: nop, onNew: nop, onDrawn: nop, onAhead: nop, onLettered: nop, onPractice: nop, onNovel: nop, onTruth: nop, onRemove: never, onRetry: nop, onTake: null, ...more });
  const shown = [front(null), front([null, null, null]), front(slots, { fresh: true }), front(slots, { ready: false }), front([], { error: true }), front([], { failed: 'boot' }), ...(['net', 'gone', 'unread', 'renewed'] as const).map((failed) => front(slots, { ready: false, failed, tries: 1 })), front(slots, { where: 'none' }),
    h(Load, { slots, where: 'device', ready: true, onOpen: nop, onRemove: never, onCarry: nop, onBack: nop }), h(Outside, { used: true, agent: 'Line/14' }), h(Renewed, { onLater: nop }), h(Opening, { onDone: nop }), h(Broken),
    h(Waiting, { wait: { retry: null }, onLater: nop }), ...(['renewed', 'gone', 'unread', 'net'] as Fault[]).map((fault) => h(Waiting, { wait: { retry: nop, fault }, onLater: nop }))];
  // 這幾張畫面會問瀏覽器：網址、減少動態、是不是切到背景
  const had = ['location', 'window', 'document'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)] as const), put = (k: string, value: unknown) => Object.defineProperty(globalThis, k, { configurable: true, value });
  put('location', { href: 'https://example.test/' }); put('window', { matchMedia: () => ({ matches: false }) }); put('document', { hidden: false });
  try { for (const e of shown) { const t = text(e); expect(t).not.toBe(''); expect([t.slice(0, 20), lacks(t)]).toEqual([t.slice(0, 20), []]); } } finally { for (const [k, was] of had) if (was) Object.defineProperty(globalThis, k, was); else Reflect.deleteProperty(globalThis, k); }
  for (const z of zones) expect([z.name, lacks(z.name)]).toEqual([z.name, []]);
  expect(lacks(Object.values(SAY).join(''))).toEqual([]);
});
test('整套字型在路上時先空著，抓不到就整句換；兩種都不會拿別的字型來補洞', () => {
  const rule = (state: string) => game.split('\n').find((l) => l.startsWith(`:root[data-fonts='${state}']`))!;
  expect(rule('wait')).toContain("--iansui: 'Kai Game', 'Blank Game'"); expect(rule('wait')).toContain("--huninn: 'Round Game', 'Blank Game'");
  expect(rule('phone')).not.toMatch(/Kai Game|Round Game|Blank Game/);
  // 每一條順序都要經過這兩個名字，不可以自己再寫一次「Kai Game」
  const order = /:root \{[\s\S]*?\n\}/.exec(game)![0];
  expect(order.match(/'(Kai|Round) Game'/g)).toEqual(["'Kai Game'", "'Round Game'"]);
});

/** 假的瀏覽器：看整套字型什麼時候抓、抓不到怎麼辦 */
const real = { fetch: globalThis.fetch, document: Object.getOwnPropertyDescriptor(globalThis, 'document'), window: Object.getOwnPropertyDescriptor(globalThis, 'window'), getComputedStyle: Object.getOwnPropertyDescriptor(globalThis, 'getComputedStyle'), FontFace: Object.getOwnPropertyDescriptor(globalThis, 'FontFace') };
const put = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
const back = (name: Exclude<keyof typeof real, 'fetch'>) => { const was = real[name]; if (was) Object.defineProperty(globalThis, name, was); else Reflect.deleteProperty(globalThis, name); };
let data: { fonts?: string } = {}, added: string[] = [], asked: string[] = [], n = 0;
beforeEach(() => { data = {}; added = []; asked = []; });
afterAll(() => { globalThis.fetch = real.fetch; back('document'); back('window'); back('getComputedStyle'); back('FontFace'); });
async function stage(answer: () => Promise<Response>, small: 'here' | 'gone' | 'no-fix' = 'here') {
  const { patience } = await import('../assets/runtime/steady.ts'), wait = patience.wait; patience.wait = 1;
  // 粉圓的「真」在另一個檔：no-fix 是那一檔還在路上
  const doc = Object.assign(new EventTarget(), { hidden: false }), win = new EventTarget(); put('window', win);
  const small_ = (font: string, text = '') => (small === 'gone' && /Game'/.test(font) ? Promise.resolve([]) : small === 'no-fix' && /Round/.test(font) && text.includes('真') ? new Promise<never>(() => undefined) : Promise.resolve([font]));
  put('document', Object.assign(doc, { documentElement: { dataset: data }, fonts: { load: small_, check: () => true, add: (f: { family: string }) => added.push(f.family) } }));
  put('FontFace', class { constructor(readonly family: string) {} async load() { return this; } });
  globalThis.fetch = (async (url: string) => { asked.push(url); return answer(); }) as unknown as typeof fetch;
  return { ...await import(`../src/ui/typeface.ts?${++n}`) as typeof import('../src/ui/typeface.ts'), restore: () => { patience.wait = wait; }, /** 切到背景或回來 */ away: (hidden: boolean) => { doc.hidden = hidden; doc.dispatchEvent(new Event('visibilitychange')); }, online: () => win.dispatchEvent(new Event('online')) };
}
test('一打開先用手機的字型，小字型到了才換，不會自己抓整套；抓到兩套才換成平常的樣子，只抓一次', async () => {
  const f = await stage(async () => new Response('字'));
  f.watchFonts(); expect(data.fonts).toBe('phone');
  await Bun.sleep(1); expect([data.fonts, asked]).toEqual(['wait', []]);
  expect(await Promise.all([f.wholeFonts(), f.wholeFonts()])).toEqual([true, true]); await f.fontsReady();
  expect([data.fonts, added.sort(), asked.length]).toEqual([undefined, ['Kai Game', 'Round Game'], 2]);
  f.restore();
});
test('抓不到就整頁用手機的字型，照樣讓人進去；下一次再抓，抓到就換回來', async () => {
  let up = false;
  const f = await stage(async () => { if (!up) throw new Error('斷線'); return new Response('字'); });
  f.watchFonts(); await f.fontsReady(); expect(data.fonts).toBe('phone');
  up = true; await f.fontsReady(); expect(data.fonts).toBeUndefined();
  f.restore();
});
test('很慢的時候不讓孩子一直等：先用手機的字型進去，後來到了再一起換', async () => {
  let send = () => undefined as void; const gate = new Promise<void>((ok) => { send = ok; });
  const f = await stage(async () => { await gate; return new Response('字'); });
  f.watchFonts(); await f.fontsReady(5); expect(data.fonts).toBe('phone');
  send(); await f.wholeFonts(); expect(data.fonts).toBeUndefined();
  f.restore();
});
test('小字型也沒到時，不會整頁都空著', async () => {
  const f = await stage(async () => new Response('字'), 'gone');
  f.watchFonts(); await Bun.sleep(1); expect(data.fonts).toBe('phone');
  f.restore();
});
test('粉圓的「真」還沒到時，也留在手機的字型：不然一句話裡會有兩種字', async () => {
  const f = await stage(async () => new Response('字'), 'no-fix');
  f.watchFonts(); await Bun.sleep(5); expect(data.fonts).toBe('phone');
  f.restore();
});
test('在背後抓不到，封面留在小字型；網路回來或分頁又打開就自己再抓，在背景時不抓', async () => {
  let up = false, there = false;
  const f = await stage(async () => { if (!up) throw new Error('斷線'); return new Response('字'); });
  f.watchFonts(); await Bun.sleep(1);
  // 封面還沒好，回到分頁也不搶網路
  f.away(false); f.online(); expect(asked).toEqual([]);
  void f.fontsBehind().then(() => { there = true; }); await f.wholeFonts();
  expect([data.fonts, there]).toEqual(['wait', false]);
  await Bun.sleep(20); up = true; const before = asked.length; f.away(true); f.online(); await Bun.sleep(5); expect(asked.length).toBe(before);
  f.away(false); await Bun.sleep(5); expect([data.fonts, there, added.length]).toEqual([undefined, true, 2]);
  // 到了以後就不再抓
  const after = asked.length; f.online(); await Bun.sleep(5); expect(asked.length).toBe(after);
  f.restore();
});
test('封面好的時候剛好在背景，回來再抓；翻開書時沒抓到，進了遊戲網路一回來也再抓', async () => {
  const f = await stage(async () => new Response('字')); f.watchFonts(); f.away(true);
  void f.fontsBehind(); await Bun.sleep(5); expect(asked).toEqual([]);
  f.away(false); await Bun.sleep(5); expect(data.fonts).toBeUndefined(); f.restore();
  data = {}; let up = false;
  const g = await stage(async () => { if (!up) throw new Error('斷線'); return new Response('字'); });
  g.watchFonts(); await g.fontsReady(); expect(data.fonts).toBe('phone');
  up = true; g.online(); await Bun.sleep(5); expect(data.fonts).toBeUndefined(); g.restore();
});
test('製作群和給家長的說明：整套沒到以前不翻頁，翻過去時已經換成手機的字型，不會一格一格空著', async () => {
  const f = await stage(() => new Promise<never>(() => undefined)), nop = () => undefined;
  f.watchFonts(); await Bun.sleep(1); expect(data.fonts).toBe('wait');
  const mine = { document, window, FontFace }; let go: Promise<void> = Promise.resolve();
  const title = h(Title, { slots: [null, null, null], where: 'device', ready: true, failed: null, onAgain: nop, error: false, onOpen: nop, onNew: nop, onDrawn: nop, onAhead: nop, onPractice: nop, onNovel: nop, onTruth: nop, onRemove: async () => false, onRetry: nop, onTake: null,
    onLettered: (then) => { const its = document; put('document', mine.document); go = f.fontsReady(20).then(then); put('document', its); } });
  for (const [name, css] of [['製作群與致謝', '.credits'], ['給家長的說明', '.parents']] as const) await onPage(title, async (doc, step) => {
    const press = (t: string) => step(() => [...doc.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent === t)!.click()), leaf = () => !!doc.querySelector(`.binding${css}`);
    await press('選單'); await press(name); expect([name, leaf()]).toEqual([name, false]);
    // 逾時的那一刻要記在同一個假網頁上
    await step(async () => { put('document', mine.document); await go; put('document', doc); }); await step(() => Bun.sleep(20));
    expect([name, leaf(), data.fonts]).toEqual([name, true, 'phone']);
  });
  f.restore();
});
test('一套抓到、一套沒抓到：再試時只補少的那一套，兩套齊了才一起換', async () => {
  let up = false;
  const f = await stage(async () => { if (!up && asked.at(-1)!.includes('round')) throw new Error('斷線'); return new Response('字'); }), kai = () => asked.filter((u) => u.includes('kai')).length;
  f.watchFonts(); expect(await f.wholeFonts()).toBe(false); expect([kai(), added]).toEqual([1, []]);
  up = true; expect(await f.wholeFonts()).toBe(true); expect([kai(), added.length, data.fonts]).toEqual([1, 2, undefined]);
  f.restore();
});
test('地圖上的字：整套沒到時先用手機的字型寫，到了自己重畫一次；已經拿掉的不畫', async () => {
  let up = false; await stage(async () => { if (!up) throw new Error('斷線'); return new Response('字'); });
  // 地圖用的是同一份 typeface.ts，不是上面另外載的
  const face = await import('../src/ui/typeface.ts'), { inkedCanvas, lettered, mapFont, mapInk } = await import('../src/ui/world/lettering.ts');
  put('getComputedStyle', () => ({ getPropertyValue: (k: string) => (data.fonts ? '手機' : '芫荽') + k }));
  face.watchFonts(); await face.fontsReady(); expect(data.fonts).toBe('phone');
  const label = (family: string) => { const l = { active: true, text: '石磨鎮', style: { fontStyle: '', fontSize: '15px', fontFamily: family, update: () => undefined }, setFontFamily: (to: string) => { l.style.fontFamily = to; } }; return l; };
  const town = label(mapFont('kai')), tag = label(mapFont('sans')), gone = label(mapFont('kai')); for (const l of [town, tag, gone]) lettered(l as never); gone.active = false;
  const kept = new Map<string, { source: { update: () => void }[] }>(), drawn: string[] = [], pen = (c: object) => new Proxy({ canvas: c }, { get: (t, k) => (k === 'canvas' ? t.canvas : () => undefined), set: () => true });
  const canvas = () => { const c = { getContext: () => pen(c) }; return c as unknown as HTMLCanvasElement; }, textures = { exists: (k: string) => kept.has(k), get: (k: string) => kept.get(k), create: (k: string) => { kept.set(k, { source: [{ update: () => drawn.push(k) }] }); return null; } };
  for (const k of ['招牌', '換掉的']) { const c = canvas(); mapInk(c.getContext('2d')!, 20, '磨坊'); inkedCanvas(textures as never, k, c, canvas); } kept.delete('換掉的');
  up = true; await face.wholeFonts(); await Bun.sleep(30);
  expect([town, tag, gone].map((l) => l.style.fontFamily)).toEqual(['芫荽--kai', '芫荽--sans', '手機--kai']); expect(drawn).toEqual(['招牌']);
});
test('網路慢也先抓字型；省流量、斷線、切到背景就不抓', () => {
  back('document');
  expect(mayFetch({ connection: { effectiveType: '3g', downlink: 1.6 } })).toBe(true);
  expect(mayFetch({ connection: { saveData: true } })).toBe(false); expect(mayFetch({ onLine: false })).toBe(false);
});
