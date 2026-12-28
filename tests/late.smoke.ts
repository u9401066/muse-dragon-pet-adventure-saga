/** Smoke：按了才下載的東西拿不到時，只在原地說，不弄壞整個遊戲；古字的字型沒到，不拿一般的字代替 */
import { expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { patience } from '../assets/runtime/steady.ts';
import { foes } from '../src/ui/content.ts';
import { Old } from '../src/ui/battle/Old.tsx';
import { fetched } from '../src/ui/fetched.tsx';
import { Safe } from '../src/ui/Safe.tsx';
import { onPage } from './page.ts';

test('下載不到：說拿不到，給「再試一次」；連上了就打得開，其他畫面一直都在', async () => {
  const wait = patience.wait; patience.wait = 1;
  let online = false, asked = 0;
  const Page = fetched(async () => { asked++; if (!online) throw new TypeError('Failed to fetch dynamically imported module'); return ({ word }: { word: string }) => h('p', null, word); }, '正在找…');
  try {
    await onPage(h(Safe, null, h('main', null, h('p', null, '小註'), h(Page, { word: '找到了' }))), async (doc, step) => {
      expect(doc.body.textContent).toContain('正在找…');
      const settle = async (word: string) => { for (let i = 0; i < 50 && !doc.body.textContent!.includes(word); i++) await step(() => Bun.sleep(5)); expect(doc.body.textContent).toContain(word); };
      await settle('現在拿不到');
      expect([asked, doc.body.textContent!.includes('小註'), doc.body.textContent!.includes('畫面出了一點問題')]).toEqual([patience.tries, true, false]);
      online = true;
      await step(() => doc.querySelector('button')!.click());
      await settle('找到了');
    });
  } finally { patience.wait = wait; }
});

test('篆書還沒到或下載不到，空格就空著，不把答案印成一般的字；到了才畫。淡墨字不必等', async () => {
  const ox = foes.find((f) => f.id === 'stone-ox')!, straw = foes.find((f) => f.id === 'straw-guard')!;
  for (const [name, load, want] of [['下載不到', () => Promise.reject(new Error('離線')), ''], ['還在下載', () => new Promise(() => undefined), ''], ['到了', async () => [{}], '日']] as const) {
    await onPage(h('b', null), async (doc) => {
      Object.assign(doc, { fonts: { check: () => false, load } });
      const { createRoot } = await import('react-dom/client'), { act } = await import('react'), box = doc.body.appendChild(doc.createElement('div')), root = createRoot(box);
      await act(async () => { root.render(h('span', null, h('i', null, h(Old, { foe: ox, char: '日', at: 1 })), h('u', null, h(Old, { foe: straw, char: '日', at: 1 })))); await Bun.sleep(5); });
      expect([name, doc.querySelector('i')!.textContent, doc.querySelector('u')!.textContent]).toEqual([name, want, '日']);
      await act(async () => root.unmount());
    });
  }
});
