/** Smoke：按了才下載的東西拿不到時，只在原地說，不弄壞整個遊戲；古字的字型沒到，不拿一般的字代替 */
import { afterEach, expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { patience } from '../assets/runtime/steady.ts';
import { foes } from '../src/ui/content.ts';
import { Old } from '../src/ui/battle/Old.tsx';
import { fetched } from '../src/ui/fetched.tsx';
import { Safe } from '../src/ui/Safe.tsx';
import { pass, settle, start, stop } from './kit/clock.ts';
import { onPage } from './page.ts';

afterEach(start);

test('下載不到：說拿不到，給「再試一次」；連上了就打得開，其他畫面一直都在', async () => {
  stop(); // 隔幾秒再試、試幾次，都照遊戲真的設定
  let online = false, asked = 0;
  const Page = fetched(async () => { asked++; if (!online) throw new TypeError('Failed to fetch dynamically imported module'); return ({ word }: { word: string }) => h('p', null, word); }, '正在找…');
  await onPage(h(Safe, null, h('main', null, h('p', null, '小註'), h(Page, { word: '找到了' }))), async (doc, step) => {
    expect(doc.body.textContent).toContain('正在找…');
    const come = async (word: string) => { for (let t = 0; t < 30 && !doc.body.textContent!.includes(word); t++) await step(() => pass(500)); expect(doc.body.textContent).toContain(word); };
    await come('現在拿不到');
    expect([asked, doc.body.textContent!.includes('小註'), doc.body.textContent!.includes('畫面出了一點問題')]).toEqual([patience.tries, true, false]);
    online = true;
    await step(() => doc.querySelector('button')!.click());
    await come('找到了');
  });
});

test('篆書還沒到或下載不到，空格就空著，不把答案印成一般的字；到了才畫。淡墨字不必等', async () => {
  const ox = foes.find((f) => f.id === 'stone-ox')!, straw = foes.find((f) => f.id === 'straw-guard')!;
  for (const [name, load, want] of [['下載不到', () => Promise.reject(new Error('離線')), ''], ['還在下載', () => new Promise(() => undefined), ''], ['到了', async () => [{}], '日']] as const) {
    await onPage(h('b', null), async (doc) => {
      Object.assign(doc, { fonts: { check: () => false, load } });
      const { createRoot } = await import('react-dom/client'), { act } = await import('react'), box = doc.body.appendChild(doc.createElement('div')), root = createRoot(box);
      await act(async () => { root.render(h('span', null, h('i', null, h(Old, { foe: ox, char: '日', at: 1 })), h('u', null, h(Old, { foe: straw, char: '日', at: 1 })))); await settle(); });
      expect([name, doc.querySelector('i')!.textContent, doc.querySelector('u')!.textContent]).toEqual([name, want, '日']);
      await act(async () => root.unmount());
    });
  }
});
