/** 路砧、行囊和商店說的話，要和真的做到的事一樣（docs/forge.md） */
import { readFileSync } from 'node:fs';
import { expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AnvilWork, ItemFrame } from '../assets/ui/kit.tsx';
import type { Gear } from '../src/content/schema.ts';
import { FORGE, forgeMax } from '../src/engine/gear.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { itemById } from '../src/ui/content.ts';
import { Bag } from '../src/ui/Bag.tsx';
import { FINISH, Forge, standing, WORK } from '../src/ui/Forge.tsx';
import { onPage } from './page.ts';

const gear = (id: string) => itemById(id) as Gear, sword = gear('mill-blade'), shield = gear('flood-board-shield');

test('鐵砧上寫的字，就是剛做完的那一種；鑲過邊的外框和刻過銘的不一樣', () => {
  expect(WORK.map((action) => renderToStaticMarkup(h(AnvilWork, { action, anvil: 'anvil.webp' })).match(/<strong>(.+?)<\/strong>/)?.[1])).toEqual(FORGE.map((f) => f.name));
  const frames = FINISH.map((state) => renderToStaticMarkup(h(ItemFrame, { state, name: '劍', children: h('i') })).match(/aria-label="劍，(.+?)"/)?.[1]);
  expect(frames).toEqual(['平常', '打磨過', '刻銘過', '鑲過邊']);
  const css = readFileSync(`${import.meta.dir}/../assets/ui/kit.css`, 'utf-8');
  for (const state of FINISH.slice(1)) expect(css).toContain(`[data-finish="${state}"]`);
});
test('打完會說還能不能再打：最早那幾件兩次到底，其他的三次到底', () => {
  expect([forgeMax(sword), forgeMax(shield)]).toEqual([2, 3]);
  expect([0, 1, 2].map((n) => standing(sword, n))).toEqual(['還沒有打磨過。', '打磨過一次，還可以刻銘。', '刻過銘了。已經是最好的樣子了。']);
  expect([2, 3].map((n) => standing(shield, n))).toEqual(['刻過銘了。這件的料子厚，還可以鑲一道邊。', '邊也鑲好了。已經是最好的樣子了。']);
  // 剛敲完的那一頁也要說，不只在還沒動手以前說
  expect(readFileSync(`${import.meta.dir}/../src/ui/Forge.tsx`, 'utf-8')).toContain('{done && <p className="soft">{done}</p>}<p className="soft">{standing(one, times)}</p>');
});
test('行囊：沒有話要說的時候，不留一條空格子', () => {
  expect(readFileSync(`${import.meta.dir}/../src/ui/Bag.tsx`, 'utf-8')).toContain('{gear && notes && <p className="compare">');
});

const css = (f: string) => readFileSync(`${import.meta.dir}/../src/ui/${f}`, 'utf-8');
/** 打開路砧，選一件，看看寫了什麼 */
const pick = async (change: (s: SaveData) => void): Promise<{ near: string; page: string }> => {
  const save = defaultSave(); save.progress.story['ch-g3-millstone-wall'] = { beat: 1, at: null, ending: null, turns: [] }; change(save);
  let near = '', page = '';
  await onPage(h(Forge, { save, act: () => { throw Error('只是看'); }, onClose: () => undefined }), async (doc, step) => {
    await step(() => doc.querySelector<HTMLElement>('.item .do button')!.click());
    page = doc.querySelector('.forge')!.textContent!; near = doc.querySelector('.forge .lack')?.textContent ?? '';
    // 說明要緊接在按鈕上面，不能放在會捲動的那一塊裡
    expect(doc.querySelector('.forge .scroll .lack')).toBeNull();
    if (near) expect((doc.querySelector('.forge .lack') as unknown as { nextSibling: Element }).nextSibling.getAttribute('class')).toBe('row');
  });
  return { near, page };
};
test('路砧：還差幾份材料、幾枚銅幣，寫在「開始」按鈕的正上方；都夠就不寫', async () => {
  const bag = (count: number) => (s: SaveData, coins: number) => { s.player.coins = coins; s.inventory = [{ item: 'mill-blade', count: 1 }, { item: 'ox-hoof-flint', count }]; };
  expect((await pick((s) => bag(5)(s, 1))).near).toBe('還差 19 枚銅幣。');
  expect((await pick((s) => bag(1)(s, 50))).near).toBe('材料還不夠，還差 1 份。');
  expect((await pick((s) => bag(1)(s, 0))).near).toBe('材料還不夠，還差 1 份。還差 20 枚銅幣。');
  expect((await pick((s) => bag(5)(s, 50))).near).toBe('');
});
test('路砧：被上限擋住時，寫的是全身真的會多多少', async () => {
  // 擋水門板盾刻過銘是 33%，上限 35%：這件寫著再多 6%，全身只會多 2%
  const { page } = await pick((s) => { s.player.coins = 500; s.inventory = [{ item: shield.id, count: 1 }, { item: 'ox-hoof-flint', count: 9 }]; s.equipment.shield = shield.id; s.progress.tempered = { [shield.id]: 2 }; });
  const [, from, to, written, gain] = /從 (\d+)% 變成 (\d+)%。快到上限了：這件寫著多 (\d+)%，全身只會多 (\d+)%/.exec(page)!.map(Number);
  expect(to! - from!).toBe(gain!); expect(gain!).toBeLessThan(written!);
});
test('行囊：「穿戴中」「已鑲邊」各自成一塊，窄的手機也不會從字中間折開', async () => {
  const save = defaultSave(); save.progress.story['ch-g3-millstone-wall'] = { beat: 1, at: null, ending: null, turns: [] };
  save.inventory = [{ item: shield.id, count: 1 }]; save.equipment.shield = shield.id; save.progress.tempered = { [shield.id]: 3 };
  await onPage(h(Bag, { save, act: () => { throw Error('只是看'); }, onLift: () => undefined, onHome: () => undefined, onClose: () => undefined }), async (doc, step) => {
    await step(() => [...doc.querySelectorAll<HTMLElement>('.socket')].find((b) => b.getAttribute('aria-label')?.startsWith('盾，'))!.click());
    expect([...doc.querySelectorAll('.marks span')].map((s) => s.textContent)).toEqual(['希爾薇的盾', '穿戴中', '已鑲邊']);
  });
  expect(css('pack.css')).toContain('.pack .marks span { white-space: nowrap; }');
});
test('練習打贏：得到的東西橫著排，放在經驗條上面，「× 2」不用捲就看得到', () => {
  expect(css('game.css')).toContain('.battle .after > :is(.c17-xp, .c17-up) { order: 1; }');
  expect(css('game.css')).toMatch(/\.battle \.after \.c17-item \{[^}]*flex-flow: row;/);
});
