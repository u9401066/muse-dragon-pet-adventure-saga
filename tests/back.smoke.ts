/** Smoke：手機的返回與 Esc 退一層，不會一按就離開遊戲（docs/leave.md） */
import { afterEach, beforeEach, describe, expect, jest, test } from 'bun:test';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/ui/packs-all.ts';
import { AGAIN, DEEP, REST, stepBack, watchBack } from '../src/ui/back.ts';
import { defaultSave } from '../src/save/types.ts';
import { parting } from '../src/ui/edition.ts';
import { onPage } from './page.ts';
import { Broken } from '../src/ui/Safe.tsx';
import { Load } from '../src/ui/Title.tsx';
import { Bag } from '../src/ui/Bag.tsx';
import { Hearts } from '../src/ui/Hearts.tsx';
import { Telling } from '../src/ui/Telling.tsx';
import { mends, readings, zoneById, zones, scriptOf } from '../src/ui/content.ts';
import { Drill, Journal } from '../src/ui/Journal.tsx';
import { MendSheet } from '../src/ui/Mend.tsx';
import { NotePage } from '../src/ui/Notes.tsx';
import { Practice } from '../src/ui/Practice.tsx';
import { Renewed } from '../src/ui/Renewed.tsx';
import { SandTable } from '../src/ui/sand/SandTable.tsx';
import Truths from '../src/ui/truth/Book.tsx';
import { Retelling } from '../src/ui/Retelling.tsx';
import { Dictation } from '../src/ui/Dictation.tsx';
import { Closed, Waiting } from '../src/ui/Sheets.tsx';
import { Ribbon } from '../src/ui/Ribbon.tsx';
import { Page, Reading, StoryPanel } from '../src/ui/StoryPanel.tsx';

type Entry = { state: unknown; skip: boolean };
/** 一個分頁。照 Chrome 的規則：上次返回以後沒有碰過畫面就加的紀錄，下次返回會整個跳過去 */
function tab(before = 1, kept?: Entry[]) {
  const on: Record<string, ((e: never) => void)[]> = {}, entries = kept ?? [{ state: null, skip: false }];
  let at = entries.length - 1, touched = false, left = false, stuck = false;
  const fire = (type: string, e: object) => [...(on[type] ?? [])].forEach((f) => f(e as never));
  const move = (to: number) => { if (to < 0) { if (before > 0) { left = true; fire('beforeunload', {}); } return; } if (to < entries.length) { at = to; fire('popstate', {}); } };
  const win = {
    history: { get state() { return entries[at]!.state; }, get length() { return before + entries.length; }, go: (n: number) => { if (!stuck) move(at + n); },
      pushState: (state: unknown) => { entries[at]!.skip = !touched; entries.splice(at + 1, Infinity, { state, skip: false }); at++; } },
    addEventListener: (t: string, f: never) => { (on[t] ??= []).push(f); }, removeEventListener: (t: string, f: never) => { on[t] = (on[t] ?? []).filter((x) => x !== f); },
  } as unknown as Window;
  return { win, entries, get left() { return left; },
    tap: () => { touched = true; entries.forEach((e) => { e.skip = false; }); fire('click', { isTrusted: true }); },
    esc: () => fire('keydown', { key: 'Escape' }),
    /** 手機的返回。times：畫面卡住時連按幾下，瀏覽器先全部收下，頁面才一次處理；這時候頁面自己走的都不算數 */
    back: (times = 1) => {
      touched = false;
      const stops: number[] = [];
      for (let to = at; stops.length < times; stops.push(to)) { to--; while (entries[to]?.skip) to--; if (to < 0) { left = true; fire('beforeunload', {}); return; } }
      stops.forEach((to, i) => { stuck = i < stops.length - 1; move(to); });
    } };
}
/** layers：蓋了幾層 */
function play(t = tab(), layers = 0) {
  const seen = { layers, warned: 0 };
  const { stop, stay } = watchBack(t.win, { step: () => seen.layers > 0 && (seen.layers--, true), warn: () => { seen.warned++; } });
  return { t, seen, stop, stay };
}

/** 等畫面自己走回該待的那一格 */
const rest = () => jest.advanceTimersByTime(REST * 3);

describe('返回退一層', () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });
  test.each(['back', 'esc'] as const)('連按（%s）：一次關一層，到底先說一句，再按才離開', (way) => {
    const { t, seen } = play(tab(), 2), press = () => { t[way](); rest(); };
    t.tap();
    press(); expect(seen).toEqual({ layers: 1, warned: 0 });
    press(); expect(seen).toEqual({ layers: 0, warned: 0 });
    press(); expect(seen.warned).toBe(1); expect(t.left).toBe(false);
    press(); expect(t.left).toBe(true); expect(seen.warned).toBe(1);
  });
  test('隔太久再按，重新說一句；返回和 Esc 混著按也一樣', () => {
    const { t, seen } = play();
    t.tap(); t.back(); jest.advanceTimersByTime(AGAIN + REST);
    t.back(); expect(t.left).toBe(false); expect(seen.warned).toBe(2);
    jest.advanceTimersByTime(AGAIN + REST);
    t.esc(); rest(); expect(seen.warned).toBe(3); t.back(); expect(t.left).toBe(true);
  });
  test('按了一次又打開面板：先關面板，不會離開', () => {
    const { t, seen } = play();
    t.tap(); t.back(); rest(); seen.layers = 1; t.tap();
    t.back(); expect(seen.layers).toBe(0); expect(t.left).toBe(false);
  });
  test('按了一次，走著走著自己跳出畫面：沒有點過，再按也只關那一張', () => {
    const { t, seen, stay } = play();
    t.tap(); t.back(); rest(); seen.layers = 1; stay();
    t.back(); expect(seen).toEqual({ layers: 0, warned: 1 }); expect(t.left).toBe(false);
    rest(); t.back(); expect(seen.warned).toBe(2); expect(t.left).toBe(false);
  });
  test('畫面卡住時連按好幾下：不會離開，也會走回最上面，下次照樣一次退一層', () => {
    const { t, seen } = play(tab(), 9);
    t.tap();
    for (let i = 0; i < 2; i++) { t.back(DEEP); expect(t.left).toBe(false); rest(); }
    expect(seen).toEqual({ layers: 1, warned: 0 });
    t.back(); rest(); expect(seen).toEqual({ layers: 0, warned: 0 });
    t.back(); expect(seen.warned).toBe(1); expect(t.left).toBe(false);
  });
  test('走回去那一下沒有走成，會再走一次', () => {
    const { t, seen } = play(tab(), 9), { history } = t.win, go = history.go;
    t.tap(); t.back();
    history.go = () => undefined; jest.advanceTimersByTime(REST); history.go = go;
    rest(); t.back(DEEP); expect(t.left).toBe(false); expect(seen.warned).toBe(0);
  });
  test('紀錄不會越堆越多；重新整理以後照樣能退', () => {
    const { t, seen, stop } = play();
    for (let i = 0; i < 30; i++) { seen.layers = 1; t.tap(); t.back(); }
    expect(t.entries).toHaveLength(1 + DEEP);
    rest(); stop();
    const next = tab(1, t.entries), again = play(next, 1);
    next.back(); expect(again.seen.layers).toBe(0); expect(next.left).toBe(false);
    next.tap(); expect(next.entries).toHaveLength(1 + DEEP);
  });
  test('還沒碰過畫面就不動紀錄；分頁裡沒有上一頁時，Esc 不說做不到的話', () => {
    const { t, seen } = play(tab(0));
    expect(t.entries).toHaveLength(1);
    t.tap(); t.esc(); t.esc(); expect(seen.warned).toBe(0); expect(t.left).toBe(false);
  });
  test('外層網頁不准改紀錄時，Esc 照樣關得掉面板', () => {
    const t = tab(), { seen } = play(t, 1);
    t.win.history.pushState = () => { throw new Error('SecurityError'); };
    t.tap(); t.esc(); expect(seen.layers).toBe(0);
  });
});

describe('每一層怎麼退', () => {
  const none = () => undefined;
  /** 畫面上最後一個登記的關閉鈕：上面的字，或 hold */
  const top = (page: ReactElement) => { const all = [...renderToStaticMarkup(page).matchAll(/<\w+[^>]*data-back="(\w+)"[^>]*>([^<]*)/g)].at(-1); return all && (all[1] === 'hold' ? 'hold' : all[2]); };
  const story = (type: string) => {
    for (const z of zones) { const s = scriptOf(z.story), id = Object.keys(s.nodes).find((k) => s.nodes[k]!.type === type); if (id) return h(StoryPanel, { story: s, at: id, hear: false, finder: '', holds: () => false, told: () => [{ id: '前一頁' }] as never, onLeave: none, onAt: none, onAnswer: none, onBattle: none, onFlag: none, onGrade: none, onStop: none, onShut: none, onEnding: none }); }
    throw new Error(type);
  };
  test('故事和題目按「先離開」，結局不能跳過', () => {
    for (const type of ['narration', 'line', 'tale', 'passage', 'choice']) expect(top(story(type))).toBe('先離開');
    expect(top(story('ending'))).toBeUndefined();
  });
  test('面板、紙條、聽寫按自己的關閉鈕；開場與下載中不動', () => {
    expect(top(h(Ribbon, { name: '', tabs: [], tab: 'tasks', marks: {}, onTab: none, onClose: none }))).toBe('×');
    expect(top(h(Closed, { zone: zones[0]!, onClose: none }))).toBe('往回走');
    expect(top(h(Dictation, { script: scriptOf(zones[0]!.story), grade: 3, seen: {}, onAnswer: none, onDone: none }))).toBe('下次再說');
    expect(top(h(Waiting, { wait: { retry: null }, onLater: none }))).toBe('hold');
    expect(top(h(Waiting, { wait: { retry: none }, onLater: none }))).toBe('等一下再說');
  });
  /** 這一張上面所有的關閉鈕。hold 只是墊底，不算 */
  const shuts = (page: ReactElement) => [...renderToStaticMarkup(page).matchAll(/<\w+[^>]*data-back="true"[^>]*>([^<]*)/g)].map((m) => m[1]);
  const save = defaultSave(), text = readings[0]!;
  const ribbon = h(Ribbon, { name: '手札', tabs: [['drill', '練習']], tab: 'drill', marks: {}, onTab: none, onClose: none });
  test.each<[string, string, () => ReactElement]>([
    ['手札的練習', '×', () => h(Practice, { head: ribbon, save, onAnswer: none })],
    ['封面的學科練習', '回去', () => h(Practice, { save: null, onAnswer: none, onClose: none })],
    ['寫錯的題', '×', () => h(Drill, { head: ribbon, save, onAnswer: none })],
    ['見聞', '×', () => h(Journal, { head: ribbon, tab: 'finds', here: '', save, onGo: none, onLead: none, onAnswer: none, onDictate: none, onTable: none, onAgain: none } as never)],
    ['短篇', '先離開', () => h(Reading, { keep: text.readingId, grade: 3, node: text, onAnswer: none, onLeave: none, onDone: none })],
    ['證物', '夾回去', () => h(Page, { node: text, done: '夾回去', esc: true, onDone: none })],
    ['小註', '夾回去', () => h(NotePage, { note: { id: '', from: '', of: { kind: 'note', text: '' } } as never, onClose: none })],
    ['真的有這種事', '闔上', () => h(Truths, { save: null, who: 'child', onClose: none })],
    ['從頭重讀', '闔上這一篇', () => h(Retelling, { story: scriptOf(zones[0]!.story), told: [], done: '闔上這一篇', onClose: none })],
    ['行囊', '收好行囊', () => h(Bag, { save, act: none, onHome: none, homeNearby: false, onLift: none, onClose: none } as never)],
    ['一起蓋，錢還不夠', '回去走走', () => h(MendSheet, { zone: zoneById(mends[0]!.zone), save, act: () => true, onClose: none })],
    ['一起蓋，出得起', '先不要', () => h(MendSheet, { zone: zoneById(mends[0]!.zone), save: { ...save, player: { ...save.player, coins: 9999 } }, act: () => true, onClose: none })],
    ['剛拿到心石', '看看別的門', () => h(Hearts, { save, today: '', at: 'fire', won: true, onAt: none, onEnter: none, onClose: none })],
    ['心石的門前', '再看看', () => h(Hearts, { save, today: '', at: 'fire', won: false, onAt: none, onEnter: none, onClose: none })],
    ['塔底的五道門', '回龍巢', () => h(Hearts, { save, today: '', at: null, won: false, onAt: none, onEnter: none, onClose: none })],
    ['換版紙條', '等一下', () => h(Renewed, { onLater: none })],
  ])('%s：只登記一顆關閉鈕，按一次剛好退一層', (_, name, page) => { expect(shuts(page())).toEqual([name]); });
  test('小註按了來源，提示還開著：第一次返回只收提示，第二次才把小註夾回去', async () => {
    let shut = 0;
    const note = { id: '', from: '故事', of: { kind: 'note', title: '小註', text: '內文', sources: ['https://www.nps.gov/a', 'https://www.nps.gov/b'] } } as never;
    await onPage(h(NotePage, { note, onClose: () => { shut++; } }), async (doc, step) => {
      const say = (t: string) => [...doc.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent!.includes(t))!, back = () => step(() => { expect(stepBack(doc, true)).toBe(true); });
      await step(() => say('這是真的嗎').click());
      for (let i = 0; i < 50 && !doc.querySelector('[data-url]'); i++) await step(() => undefined);
      await step(() => doc.querySelector<HTMLElement>('[data-url]')!.click());
      expect(doc.body.textContent).toContain('這會離開遊戲');
      await back(); expect(doc.body.textContent).not.toContain('這會離開遊戲'); expect(shut).toBe(0);
      expect(doc.activeElement).toBe(doc.querySelector('[data-url]'));
      await back(); expect(shut).toBe(1);
    });
  });
  test('改版後段數變少了：先離開時，照樣說得出回來要找誰', async () => {
    const zone = zones.find((z) => { const id = scriptOf(z.story).beats.at(-1)?.object; return z.objects.some((o) => o.id === id && o.kind === 'npc'); })!, script = scriptOf(zone.story), last = script.beats.at(-1)!;
    const page = { shelf: { book: { current: { save } }, act: none }, notice: {}, walk: { world: null, zone }, trip: { view: (z: typeof zone) => z, redress: none }, battle: {}, pages: {}, show: none, story: { stand: () => ({ beat: 99, at: last.at, ending: null }), keep: none }, overlay: { kind: 'story', script: zone.story, at: last.at } } as never;
    await onPage(h(Telling, { play: page, save }), async (doc, step) => {
      await step(() => doc.querySelector<HTMLElement>('.leave')!.click());
      expect(doc.querySelector('.leave-ask')!.textContent).toContain(`回來找「${zone.objects.find((o) => o.id === last.object)!.name}」`);
    });
  });
  test('沙盤的「試試看」開著：第一次返回只收那張單子，第二次才闔上沙盤', async () => {
    let shut = 0;
    await onPage(h(SandTable, { still: false, onClose: () => { shut++; } }), async (doc, step) => {
      const back = () => step(() => { expect(stepBack(doc, true)).toBe(true); });
      await step(() => [...doc.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent === '試試看')!.click());
      expect(doc.querySelectorAll('.leave-ask').length).toBe(1);
      await back(); expect(doc.querySelectorAll('.leave-ask').length).toBe(0); expect(shut).toBe(0);
      await back(); expect(shut).toBe(1);
    });
  });
  test('整個遊戲只有 back.ts 聽 Esc，不然按一次會關掉兩層', async () => {
    const root = `${import.meta.dir}/..`, heard: string[] = [];
    for (const dir of ['src', 'assets/map/atlas', 'assets/battle/encounters']) for (const f of new Bun.Glob(`${dir}/**/*.{ts,tsx}`).scanSync(root)) if (/'Escape'|"Escape"|data-esc/.test(await Bun.file(`${root}/${f}`).text())) heard.push(f);
    expect(heard).toEqual(['src/ui/back.ts']);
  });
  test('只按最上面、沒有被蓋住的那一顆；沒登記的畫面不動，也不離開', () => {
    const pressed: string[] = [], layer = (name: string, back = 'true', inert = false) => ({ dataset: { back }, closest: () => (inert ? {} : null), click: () => pressed.push(name) });
    const page = (...all: object[]) => ({ querySelectorAll: () => all }) as unknown as ParentNode;
    expect(stepBack(page(layer('底'), layer('上'), layer('蓋住的', 'true', true)), true)).toBe(true);
    expect(stepBack(page(layer('底'), layer('過場', 'hold')), true)).toBe(true);
    expect(pressed).toEqual(['上']);
    expect(stepBack(page(), true)).toBe(true); expect(stepBack(page(), false)).toBe(false);
  });
  test('出錯頁蓋住時不動：自己擋著，也排在 App 所有蓋著的畫面後面', async () => {
    expect(top(h(Broken))).toBe('hold');
    const app = await Bun.file(`${import.meta.dir}/../src/ui/App.tsx`).text(), at = app.lastIndexOf('<Broken />');
    for (const under of ['<Telling ', '<Fights ', '<Panels ', '<Overlays ', '<Practice ', '<Novel ', '<Truth ', '<Waiting ', '<Conflict ', '<Newer ', '<Stuck ']) expect(app.lastIndexOf(under)).toBeLessThan(at);
  });
  test('刪掉書、清掉舊存檔以前的那一問：開著的時候，外面的返回鈕讓開', async () => {
    const read = (f: string) => Bun.file(`${import.meta.dir}/../src/ui/${f}.tsx`).text(), load = h(Load, { slots: [{ save }, null, null], where: 'device', ready: true, onOpen: none, onRemove: async () => true, onCarry: none, onBack: none });
    expect(top(load)).toBe('返回');
    expect(await read('Title')).toMatch(/data-back className="quiet" onClick=\{\(\) => setDrop\(null\)\}>留著[^]*data-back=\{drop === null \|\| undefined\}/);
    expect(await read('Carry')).toMatch(/data-back className="quiet" onClick=\{\(\) => setWipe\(false\)\}>留著[^]*data-back=\{!wipe \|\| undefined\}/);
  });
  test('存不起來的地方，離開以前先說這本書會不見', () => {
    expect(parting(false)).toBe('再按一次就離開');
    expect(parting(true)).toContain('這本書就會不見');
  });
  test('戰鬥照原本的按鈕退', async () => {
    const read = (f: string) => Bun.file(`${import.meta.dir}/../src/ui/battle/${f}.tsx`).text();
    expect(await read('Bars')).toMatch(/className="quit"[^\n]*>離開・重來</);
    expect(await read('Leave')).toMatch(/ask-quit[^]*className="go"[^\n]*>繼續打</);
    expect(await read('Moves')).toMatch(/spell-head[^\n]*<button[^\n]*>收起</);
    expect(await read('Intro')).toMatch(/outfit-row">\s*<button type="button" className="quiet"[^\n]*>先不打</);
  });
});

import bowl from '../src/content/story/ch-g3-harbor-bowl.json';
import { Leave } from '../src/ui/Leave.tsx';
import { Words } from '../src/ui/Words.tsx';

test('山坡上數到四十一，從茶亭查到教育部，逐層返回仍在同一頁', async () => {
  let next = 0;
  const read = h(Page, { node: bowl.nodes.t00, tale: true, done: '翻到下一頁', onDone: () => next++ });
  const story = h('main', null, h(Leave, { say: '下次再讀', onLeave: () => next++ }), read);
  await onPage(h(Words, { page: '茶亭', children: story }), async (doc, step) => {
    const click = (t: string) => step(() => [...doc.querySelectorAll('button')].find(b => b.textContent === t)!.click());
    const back = () => step(() => { expect(stepBack(doc, true)).toBe(true); });
    await click('茶亭');
    expect(doc.querySelector('.gloss')?.textContent).toContain('路邊讓人休息');
    await click('茶亭'); expect(doc.querySelector('.gloss')).toBeNull();
    await click('茶亭'); await click('燈罩');
    expect(doc.querySelector('.gloss')?.textContent).toContain('擋風');
    await click('收起'); expect(doc.activeElement?.textContent).toBe('燈罩');
    await click('茶亭'); await click('先離開'); await back();
    expect(doc.querySelector('.leave-ask')).toBeNull();
    expect(doc.querySelector('.gloss')).toBeTruthy();
    await click('查辭典');
    // 依實際顯示順序等辭典與書目兩個分包各自載入，讓 React 處理各次更新。
    await step(() => import('../src/ui/Dictionary.tsx'));
    await step(() => import('../src/ui/truth/Sources.tsx'));
    const source = doc.querySelector<HTMLElement>('[data-url]')!;
    expect(source?.getAttribute('data-url')).toBe('https://dict.revised.moe.edu.tw/search.jsp?word=' + encodeURIComponent('茶亭'));
    expect(doc.querySelector('.wordbook')!.textContent).toContain('賣茶水的亭子');
    await step(() => source.click()); expect(doc.body.textContent).toContain('這會離開遊戲');
    await back(); expect(doc.body.textContent).not.toContain('這會離開遊戲');
    await back(); expect(doc.querySelector('.wordbook')).toBeNull();
    await back(); expect(doc.querySelector('.gloss')).toBeNull();
    expect(next).toBe(0); await click('翻到下一頁'); expect(next).toBe(1);
  });
});

test('手札的獨立文章，返回一次只關詞義，第二次才夾回去', async () => {
  let done = 0;
  await onPage(h(Page, { node: bowl.nodes.t00, esc: true, done: '夾回去', onDone: () => done++ }), async (doc, step) => {
    await step(() => doc.querySelector<HTMLElement>('.term')!.click());
    await step(() => { stepBack(doc, true); });
    expect(done).toBe(0); expect(doc.querySelector('.gloss')).toBeNull();
    await step(() => { stepBack(doc, true); }); expect(done).toBe(1);
  });
});
