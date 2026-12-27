/** Smoke：遊戲會顯示的字，字型裡都要有；少了要重跑 scripts/fonts/subset.py */
import { expect, test } from 'bun:test';
import { Glob } from 'bun';
import { foes } from '../src/ui/content.ts';
import { oldGlyph, RUNES } from '../src/ui/battle/script.ts';

const root = `${import.meta.dir}/..`;
test('劇本、題庫、出題程式與知識卡的字都在字型裡', async () => {
  const have = new Set(await Bun.file(`${root}/src/ui/fonts/chars.txt`).text()), missing = new Map<string, string>();
  for (const pattern of ['src/content/**/*.json', 'src/engine/**/*.ts', 'data/questions/*.json', 'data/knowledge/*.json'])
    for await (const file of new Glob(pattern).scan(root))
      for (const c of await Bun.file(`${root}/${file}`).text()) if (/[\u3105-\u312f\u3400-\u9fff]/.test(c) && !have.has(c)) missing.set(c, file);
  expect([...missing].slice(0, 20)).toEqual([]);
});

/** 這些欄位的字會用宋體或毛筆顯示；少了要重跑 scripts/fonts/faces.py，不然會退回芫荽 */
test('標題與真名的字，宋體和毛筆裡都有', async () => {
  const read = async (f: string) => new Set(await Bun.file(`${root}/src/ui/fonts/${f}.txt`).text()), titles = await read('titles'), names = await read('names');
  const missing = new Set<string>(), walk = (o: unknown): void => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      if (typeof v !== 'string') { walk(v); continue; }
      const want = ['title', 'name'].includes(k) ? titles : ['inscription', 'words', 'verse'].includes(k) ? names : undefined;
      for (const c of want ? v : '') if (/[\u3400-\u9fff]/.test(c) && !want!.has(c)) missing.add(k + c);
    }
  };
  for await (const file of new Glob('src/content/**/*.json').scan(root)) walk(await Bun.file(`${root}/${file}`).json());
  expect([...missing].slice(0, 20)).toEqual([]);
});
test('不同的失名者寫不同的古字；盧恩不放被極端組織用過的字母', () => {
  const at = (id: string, char = '日') => oldGlyph(foes.find((f) => f.id === id)!, char, 2);
  expect(at('parchment-wyvern')).toMatchObject({ script: 'rune' });
  expect(at('stone-ox')).toEqual({ script: 'seal', text: '日' });
  expect(at('stone-ox', '磨')).toBeUndefined();
  expect(at('bookworm')).toEqual({ script: 'type', text: '日' });
  expect(at('straw-guard')).toEqual({ script: 'faded', text: '日' });
  expect(at('fog-bell')?.script).toBe('uncial');
  expect(at('torn-banner')?.script).toBe('black');
  for (const bad of 'ᛟᛋᛏᛉᛇᛣ') expect(RUNES).not.toContain(bad);
});
