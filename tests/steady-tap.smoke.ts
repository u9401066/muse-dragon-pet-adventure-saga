/** 連點的第二下，不會按到剛換上來的另一顆按鈕；正常連按不必等（src/ui/steady-tap.ts） */
import { readdirSync, readFileSync } from 'node:fs';
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { createElement as h, useState } from 'react';
import { apply, type GameAction } from '../src/save/actions.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { content, itemById, scriptOf } from '../src/ui/content.ts';
import { DeskContext, type Desk } from '../src/ui/desk.ts';
import '../src/ui/packs-all.ts';
import { Bag } from '../src/ui/Bag.tsx';
import { Dock } from '../src/ui/Dock.tsx';
import { Forge } from '../src/ui/Forge.tsx';
import { Hands } from '../src/ui/Hands.tsx';
import { Novel } from '../src/ui/Novel.tsx';
import { Opening } from '../src/ui/Opening.tsx';
import { Shop } from '../src/ui/Shop.tsx';
import { Bubble } from '../src/ui/StoryPanel.tsx';
import { HOLD, LINGER, PAGE_HOLD, steadyTaps, WATCH, type Seen, type Tap } from '../src/ui/steady-tap.ts';
import { fire, key, lay, onPage, Phone } from './page.ts';

const named = (doc: Document, name: string | RegExp) => [...doc.querySelectorAll<HTMLElement>('button')].find((b) => { const t = b.getAttribute('aria-label') ?? b.textContent ?? ''; return typeof name === 'string' ? t === name : name.test(t); })!;
/** 過了這麼久：等它看清楚底下換了什麼，再把時鐘撥快，不必真的坐著等 */
let ahead = 0;
const now = performance.now.bind(performance), rest = async (ms: number) => { await Bun.sleep(60); ahead += ms; };
beforeAll(() => { performance.now = () => now() + ahead; });
afterAll(() => { performance.now = now; });
/** 一本可以拿來按的書 */
const Play = ({ save: first, page }: { save: SaveData; page: (save: SaveData, act: (a: GameAction) => ReturnType<typeof apply>) => React.ReactElement }) => {
  const [save, set] = useState(first);
  return h(Phone, null, page(save, (a) => { const r = apply(save, a, new Date(), content); set(r.save); return r; }));
};

test('規則：底下換了別顆、又才剛換好，就不算；同一顆、別的位置、等一下再按都算', () => {
  let under: Seen | null = null;
  const start: Seen = { sign: '開始' }, close: Seen = { sign: '收工' }, line: Seen = { sign: '下一句', hold: PAGE_HOLD };
  const press = (on: Seen, at: number, x = 0, keys = false): Tap => ({ at, x, y: 0, keys, on });
  const fresh = () => { under = start; return steadyTaps(() => under); };
  // 馬上換掉：等夠久才算
  let t = fresh(); expect(t.tap(press(start, 0))).toBe(true); under = close; t.watch(20);
  expect([t.tap(press(close, 150)), t.tap(press(close, HOLD)), t.tap(press(close, 20 + HOLD))]).toEqual([false, false, true]);
  // 慢的手機：過了 600 毫秒才換好，從換好的那一刻算起
  t = fresh(); t.tap(press(start, 0)); t.watch(560); under = close; t.watch(600);
  expect([t.tap(press(close, 700)), t.tap(press(close, 600 + HOLD))]).toEqual([false, true]);
  // 一句一句翻的，等短一點
  t = fresh(); t.tap(press(start, 0)); under = line; t.watch(10);
  expect([t.tap(press(line, 200)), t.tap(press(line, 10 + PAGE_HOLD))]).toEqual([false, true]);
  // 同一顆連按、手指移到別的地方、鍵盤換到別顆以後的滑鼠，都不等
  t = fresh(); expect([0, 30, 60, 90].map((at) => t.tap(press(start, at)))).toEqual([true, true, true, true]);
  t = fresh(); t.tap(press(start, 0)); under = close; expect(t.tap(press(close, 50, 80))).toBe(true);
  t = fresh(); t.tap(press(start, 0)); under = close; expect(t.tap(press(close, 50, 0, true))).toBe(true);
  // 按下去的還在原處，旁邊的一顆本來就可以馬上按
  t = fresh(); t.tap(press(start, 0)); expect(t.tap(press(close, 50, 20))).toBe(true);
  t = fresh(); t.tap(press(start, 0)); under = close; expect(t.tap(press(close, WATCH + 1))).toBe(true);
});
test('路砧：連點兩下「開始打磨」，看得到結果，不會跟著收工；過一下再按才收工', async () => {
  const save = defaultSave(); save.player.coins = 100; save.inventory = [{ item: 'mill-blade', count: 1 }, { item: 'ox-hoof-flint', count: 5 }];
  let closed = 0;
  await onPage(h(Play, { save, page: (s, act) => h(Forge, { save: s, act, onClose: () => closed++ }) }), async (doc, step) => {
    await step(() => named(doc, /，打磨$/).click());
    lay(doc, () => named(doc, /^放上/)); await rest(HOLD + 60);
    // 同一顆「放上」連按兩下，兩下都算
    await step(() => named(doc, /^放上/).click()); await step(() => named(doc, /^放上/).click());
    expect(named(doc, '開始打磨').hasAttribute('disabled')).toBe(false);
    lay(doc, () => doc.querySelector('.forge .row .go')); await rest(HOLD + 60);
    await step(() => named(doc, '開始打磨').click()); await step(() => named(doc, '收工').click());
    expect([closed, doc.querySelector('.forge')?.textContent?.includes('打磨過一次')]).toEqual([0, true]);
    // 按得慢一點的第二下，也還看得到結果
    await rest(HOLD + 60); await step(() => named(doc, '收工').click()); expect(closed).toBe(0);
    await rest(LINGER - HOLD); await step(() => named(doc, '收工').click());
    expect(closed).toBe(1);
  });
});
test('商店：賣掉最後一個，下一列補上來，連點的第二下不會把它也賣掉；同一種可以一直賣', async () => {
  const save = defaultSave(); save.inventory = [{ item: 'mill-loaf', count: 2 }, { item: 'ridge-pear', count: 1 }];
  const loaf = itemById('mill-loaf')!.name, pear = itemById('ridge-pear')!.name; let now = save;
  await onPage(h(Play, { save, page: (s, act) => { now = s; return h(Shop, { shop: content.shop('lantern')!, zone: 'everlight', save: s, act, onClose: () => undefined }); } }), async (doc, step) => {
    const first = () => doc.querySelector<HTMLElement>('.item .do button')!, have = (id: string) => now.inventory.find((i) => i.item === id)?.count ?? 0;
    lay(doc, first);
    await step(() => named(doc, '賣').click()); await rest(HOLD + 60);
    expect(first().getAttribute('aria-label')).toContain(loaf);
    await step(() => first().click()); await step(() => first().click());
    expect([have('mill-loaf'), have('ridge-pear')]).toEqual([0, 1]);
    expect(first().getAttribute('aria-label')).toContain(pear);
    await step(() => first().click()); expect(have('ridge-pear')).toBe(1);
    await rest(HOLD + 60); await step(() => first().click()); expect(have('ridge-pear')).toBe(0);
  });
});
test('對話框：連點不會把剛出現的那句也翻掉，讀得快照樣一句接一句', async () => {
  const lines = ['第一句。', '第二句。', '第三句。'], Talk = () => { const [at, go] = useState(0); return h(Phone, null, h(Bubble, { key: at, who: '羊', text: lines[at]!, onNext: () => go(at + 1) })); };
  await onPage(h(Talk), async (doc, step) => {
    const bubble = () => doc.querySelector<HTMLElement>('.bubble')!;
    lay(doc, bubble);
    await step(() => bubble().click()); await step(() => bubble().click());
    expect(bubble().textContent).toContain('第二句');
    await rest(PAGE_HOLD + 50); await step(() => bubble().click());
    expect(bubble().textContent).toContain('第三句');
  });
});
test('行囊：連點一件東西、一格裝備，說明卡片還開著；過一下再按旁邊的底，才關起來', async () => {
  const save = defaultSave(); save.progress.story['ch-g3-millstone-wall'] = { beat: 0, at: null, ending: null, turns: [] }; save.inventory = [{ item: 'mill-blade', count: 1 }];
  await onPage(h(Play, { save, page: (s, act) => h(Bag, { save: s, act, onHome: () => undefined, onLift: () => undefined, onClose: () => undefined }) }), async (doc, step) => {
    const veil = () => doc.querySelector<HTMLElement>('.veil');
    for (const css of ['.tile', '.socket.stats', '.socket.empty']) {
      const thing = doc.querySelector<HTMLElement>(css)!; lay(doc, () => veil() ?? thing); await rest(HOLD + 60);
      await step(() => thing.click()); await step(() => veil()!.click());
      expect([css, !!veil()]).toEqual([css, true]);
      await rest(HOLD + 60); await step(() => veil()!.click()); expect([css, !!veil()]).toEqual([css, false]);
    }
  });
});
test('底部列和收起來的說明：剛打開的，第二下不會又關掉；過一下再按就關', async () => {
  const Low = () => { const [open, set] = useState<string | null>(null), [more, fold] = useState(false); return h(Phone, null, h(Dock, { children: null, open, leave: false, missed: 0, onPress: (k) => set(open === k ? null : k) }), h('details', { open: more }, h('summary', { onClick: () => fold(!more) }, '知道 1 件事'))); };
  await onPage(h(Low), async (doc, step) => {
    const bag = named(doc, '行囊'), fold = doc.querySelector<HTMLElement>('summary')!, state = () => [bag.getAttribute('aria-expanded'), doc.querySelector('details')!.hasAttribute('open')];
    lay(doc, () => bag); await step(() => bag.click()); await step(() => bag.click()); expect(state()).toEqual(['true', false]);
    await rest(HOLD + 60); await step(() => bag.click()); expect(state()).toEqual(['false', false]);
    lay(doc, () => fold); await rest(HOLD + 60); await step(() => fold.click()); await step(() => fold.click()); expect(state()).toEqual(['false', true]);
    await rest(HOLD + 60); await step(() => fold.click()); expect(state()).toEqual(['false', false]);
  });
});
test('整段展開：連點「往下看」只捲一次，還在捲也不算；停下來再按才往下', async () => {
  const story = scriptOf('ch-g0-last-line'), ids = Object.entries(story.nodes).flatMap(([id, n]) => (n.type === 'line' ? [id] : [])).slice(0, 3), desk = { pace: 'whole', repace() {}, dragon: '', name: '', mark() {}, markOf: () => null } as unknown as Desk;
  let rolled = 0, turned = 0;
  await onPage(h(DeskContext.Provider, { value: desk }, h(Phone, null, h(Novel, { story, lines: ids.slice(0, 1), rest: ids.slice(1), onReach: () => undefined, onNext: () => turned++ }))), async (doc, step) => {
    const box = doc.querySelector('.scroll')!, go = () => doc.querySelector<HTMLElement>('.go')!, size = { scrollHeight: 1000, clientHeight: 400, scrollTop: 0, scrollBy: () => rolled++ };
    Object.assign(box, size); lay(doc, go); await step(() => fire(box, { type: 'scroll', bubbles: false })); await step(() => Bun.sleep(150));
    expect(go().textContent).toBe('往下看');
    await step(() => go().click()); await step(() => go().click()); expect(rolled).toBe(1);
    // 捲得久一點：過了 0.25 秒還在動
    for (let i = 0; i < 5; i++) { await Bun.sleep(60); await step(() => fire(box, { type: 'scroll', bubbles: false })); }
    await step(() => go().click()); expect(rolled).toBe(1);
    await step(() => Bun.sleep(PAGE_HOLD)); await step(() => go().click()); expect(rolled).toBe(2);
    // 捲到底，剛變成「讀完了」，也不會一起翻過去
    Object.assign(box, { scrollTop: 600 }); await step(() => Bun.sleep(200)); await step(() => go().click());
    expect(go().textContent).toBe('讀完了');
  });
  expect(turned).toBe(0);
});
test('詞語磚：在同一個位置一直點，一塊一塊收回來，每一下都算', async () => {
  const hand = { id: 't', kind: 'tiles', tiles: ['甲', '乙', '丙', '丁'], gap: '', accept: ['甲乙丙丁'] } as never;
  await onPage(h(Phone, null, h(Hands, { h: hand, voiced: false, done: false, onChange: () => undefined })), async (doc, step) => {
    const built = () => [...doc.querySelectorAll<HTMLElement>('.hand-built button')];
    for (const [i, t] of ['甲', '乙', '丙', '丁'].entries()) await step(() => fire(named(doc, t), { clientX: i * 60 }));
    expect(built().length).toBe(4); lay(doc, () => built()[0]); await rest(HOLD + 60);
    for (const left of [3, 2, 1, 0]) { await step(() => built()[0]!.click()); expect(built().length).toBe(left); }
  });
});
test('開場：連點只翻一格，不會跳過；過一下再按才翻下一格', async () => {
  await onPage(h(Phone, null, h(Opening, { onDone: () => undefined })), async (doc, step) => {
    const turn = () => doc.querySelector<HTMLElement>('.turn')!, at = () => turn().getAttribute('data-page');
    lay(doc, turn); await step(() => turn().click()); await step(() => turn().click()); expect(at()).toBe('1');
    await rest(PAGE_HOLD + 50); await step(() => turn().click()); expect(at()).toBe('2');
  });
});
/** 按下去就換成另一顆；旁邊的一顆本來就在 */
const Swap = ({ log }: { log: string[] }) => { const [on, set] = useState(false); return h(Phone, null, h('button', { key: `${on}`, onClick: () => { log.push(on ? '乙' : '甲'); set(true); } }, on ? '乙' : '甲'), h('button', { onClick: () => log.push('旁邊') }, '旁邊')); };
test('鍵盤：Tab 到旁邊馬上按 Enter 算數；按鈕換掉、焦點移到新的一顆，連按的 Enter 不算', async () => {
  const log: string[] = [];
  await onPage(h(Swap, { log }), async (doc, step) => {
    named(doc, '甲').focus(); await step(() => key(doc, 'Enter')); expect(log).toEqual(['甲']);
    // 慢的手機：焦點過了一會兒才換到新的一顆，從那時候算起
    await rest(HOLD + 200); named(doc, '乙').focus(); await Bun.sleep(60); await step(() => key(doc, 'Enter')); expect(log).toEqual(['甲']);
    await step(() => key(doc, 'Tab')); named(doc, '旁邊').focus(); await step(() => key(doc, 'Enter')); expect(log).toEqual(['甲', '旁邊']);
  });
});
test('程式代按的（返回鍵）一律算數，也不會害孩子的下一下被擋；手指一碰就動的，剛換上來先不收', async () => {
  const log: string[] = [];
  await onPage(h(Swap, { log }), async (doc, step) => {
    lay(doc, () => doc.querySelector('button')); await step(() => named(doc, '甲').click()); await step(() => named(doc, '乙').click()); expect(log).toEqual(['甲']);
    await step(() => fire(named(doc, '乙'), { isTrusted: false })); expect(log).toEqual(['甲', '乙']);
  });
  let sand = 0; const Tray = () => { const [on, set] = useState(false); return h(Phone, null, on ? h('canvas', { 'data-tap': 'sand', 'data-press': true, onPointerDown: () => sand++ }) : h('button', { onClick: () => set(true) }, '水往哪裡流')); };
  await onPage(h(Tray), async (doc, step) => {
    const it = () => doc.querySelector('canvas') ?? doc.querySelector('button'), touch = () => step(() => fire(it(), { type: 'pointerdown', detail: 0 }));
    lay(doc, it); await step(() => named(doc, '水往哪裡流').click()); await touch(); expect(sand).toBe(0);
    await rest(HOLD + 60); await touch(); await touch(); expect(sand).toBe(2);
  });
  expect(readFileSync('src/ui/sand/SandTable.tsx', 'utf-8')).toContain('<canvas ref={map} data-tap="sand" data-press');
});
test('整個遊戲只有一套防連點：接在最外層，畫面自己不再計時；字會變的同一顆按鈕有記號', () => {
  const read = (f: string) => readFileSync(`src/ui/${f}`, 'utf-8');
  expect(read('App.tsx')).toContain('<main className="phone" data-text={desk.size} {...steady} onClick={click}>');
  const own = readdirSync('src/ui', { recursive: true }).map(String).filter((f) => f.endsWith('.tsx') && /born\.current/.test(read(f)));
  expect(own).toEqual([]);
  expect(read('Nest.tsx')).toContain('className="quiet feed" data-tap={i.id}');
  expect(read('Novel.tsx')).toContain('className="go" data-page={page}');
  for (const f of ['Mend.tsx', 'Plot.tsx', 'Forge.tsx']) expect(read(f)).toContain('data-linger');
});
