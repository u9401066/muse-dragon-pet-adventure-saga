/** 連點的第二下，不會按到剛換上來的另一顆按鈕；正常連按不必等（src/ui/steady-tap.ts） */
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'bun:test';
import { createElement as h, useState } from 'react';
import { apply, type GameAction } from '../src/save/actions.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { content, itemById } from '../src/ui/content.ts';
import { Forge } from '../src/ui/Forge.tsx';
import { Shop } from '../src/ui/Shop.tsx';
import { Bubble } from '../src/ui/StoryPanel.tsx';
import { HOLD, PAGE_HOLD, steadyTaps, WATCH, type Seen, type Tap } from '../src/ui/steady-tap.ts';
import { lay, onPage, Phone } from './page.ts';

const named = (doc: Document, name: string | RegExp) => [...doc.querySelectorAll<HTMLElement>('button')].find((b) => { const t = b.getAttribute('aria-label') ?? b.textContent ?? ''; return typeof name === 'string' ? t === name : name.test(t); })!;
/** 一本可以拿來按的書 */
const Play = ({ save: first, page }: { save: SaveData; page: (save: SaveData, act: (a: GameAction) => ReturnType<typeof apply>) => React.ReactElement }) => {
  const [save, set] = useState(first);
  return h(Phone, null, page(save, (a) => { const r = apply(save, a, new Date(), content); set(r.save); return r; }));
};

test('規則：底下換了別顆、又才剛換好，就不算；同一顆、別的位置、等一下再按都算', () => {
  let under: Seen | null = null;
  const start: Seen = { sign: '開始' }, close: Seen = { sign: '收工' }, line: Seen = { sign: '下一句', page: true };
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
    lay(doc, () => named(doc, /^放上/)); await Bun.sleep(HOLD + 60);
    // 同一顆「放上」連按兩下，兩下都算
    await step(() => named(doc, /^放上/).click()); await step(() => named(doc, /^放上/).click());
    expect(named(doc, '開始打磨').hasAttribute('disabled')).toBe(false);
    lay(doc, () => doc.querySelector('.forge .row .go')); await Bun.sleep(HOLD + 60);
    await step(() => named(doc, '開始打磨').click()); await step(() => named(doc, '收工').click());
    expect([closed, doc.querySelector('.forge')?.textContent?.includes('打磨過一次')]).toEqual([0, true]);
    await Bun.sleep(HOLD + 60); await step(() => named(doc, '收工').click());
    expect(closed).toBe(1);
  });
});
test('商店：賣掉最後一個，下一列補上來，連點的第二下不會把它也賣掉；同一種可以一直賣', async () => {
  const save = defaultSave(); save.inventory = [{ item: 'mill-loaf', count: 2 }, { item: 'ridge-pear', count: 1 }];
  const loaf = itemById('mill-loaf')!.name, pear = itemById('ridge-pear')!.name; let now = save;
  await onPage(h(Play, { save, page: (s, act) => { now = s; return h(Shop, { shop: content.shop('lantern')!, zone: 'everlight', save: s, act, onClose: () => undefined }); } }), async (doc, step) => {
    const first = () => doc.querySelector<HTMLElement>('.item .do button')!, have = (id: string) => now.inventory.find((i) => i.item === id)?.count ?? 0;
    lay(doc, first);
    await step(() => named(doc, '賣').click()); await Bun.sleep(HOLD + 60);
    expect(first().getAttribute('aria-label')).toContain(loaf);
    await step(() => first().click()); await step(() => first().click());
    expect([have('mill-loaf'), have('ridge-pear')]).toEqual([0, 1]);
    expect(first().getAttribute('aria-label')).toContain(pear);
    await step(() => first().click()); expect(have('ridge-pear')).toBe(1);
    await Bun.sleep(HOLD + 60); await step(() => first().click()); expect(have('ridge-pear')).toBe(0);
  });
});
test('對話框：連點不會把剛出現的那句也翻掉，讀得快照樣一句接一句', async () => {
  const lines = ['第一句。', '第二句。', '第三句。'], Talk = () => { const [at, go] = useState(0); return h(Phone, null, h(Bubble, { key: at, who: '羊', text: lines[at]!, onNext: () => go(at + 1) })); };
  await onPage(h(Talk), async (doc, step) => {
    const bubble = () => doc.querySelector<HTMLElement>('.bubble')!;
    lay(doc, bubble);
    await step(() => bubble().click()); await step(() => bubble().click());
    expect(bubble().textContent).toContain('第二句');
    await Bun.sleep(PAGE_HOLD + 50); await step(() => bubble().click());
    expect(bubble().textContent).toContain('第三句');
  });
});
test('整個遊戲只有一套防連點：接在最外層，畫面自己不再計時；字會變的同一顆按鈕有記號', () => {
  const read = (f: string) => readFileSync(`src/ui/${f}`, 'utf-8');
  expect(read('App.tsx')).toContain('<main className="phone" data-text={desk.size} onClickCapture={steady} onClick={click}>');
  const own = readdirSync('src/ui', { recursive: true }).map(String).filter((f) => f.endsWith('.tsx') && /born\.current/.test(read(f)));
  expect(own).toEqual([]);
  expect(read('Nest.tsx')).toContain('className="quiet feed" data-tap={i.id}');
  expect(read('Novel.tsx')).toContain('className="go" data-page={last}');
});
