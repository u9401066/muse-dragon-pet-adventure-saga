/** Smoke：遊戲會顯示的字，字型裡都要有；少了要重跑 scripts/fonts/subset.py */
import { expect, test } from 'bun:test';
import { Glob } from 'bun';
import { foes } from '../src/ui/content.ts';
import { oldGlyph, RUNES } from '../src/ui/battle/script.ts';
import { flourish, handOf, oldInk, printed } from '../src/ui/hand.ts';
import { readings, scripts } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';

const root = `${import.meta.dir}/..`;
test('劇本、題庫、出題程式與知識卡的字都在字型裡', async () => {
  const have = new Set(await Bun.file(`${root}/src/ui/fonts/chars.txt`).text()), missing = new Map<string, string>();
  for (const pattern of ['src/content/**/*.json', 'src/engine/**/*.ts', 'data/questions/*.json', 'data/knowledge/*.json'])
    for await (const file of new Glob(pattern).scan(root))
      for (const c of await Bun.file(`${root}/${file}`).text()) if (/[\u3105-\u312f\u3400-\u9fff]/.test(c) && !have.has(c)) missing.set(c, file);
  // 美術夾裡也有給孩子讀的字；參考圖與測試不算
  for await (const file of new Glob('assets/**/*.{ts,tsx}').scan(root)) if (!/\/ref\/|\.smoke\./.test(file))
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

/** 五年級起的書頁用宋體，信的署名用落雁體；少了要重跑 scripts/fonts/faces.py */
test('書頁和署名的字，縮好的字型裡都有', async () => {
  const read = async (f: string) => new Set(await Bun.file(`${root}/src/ui/fonts/${f}.txt`).text()), pages = await read('pages'), signs = await read('signs'), missing = new Set<string>();
  const look = (n: { title: string; text: string; hand?: Parameters<typeof handOf>[1] }, grade: number) => {
    const hand = handOf(n.title, n.hand);
    if (printed(hand, grade)) for (const c of n.text) if (/[\u3400-\u9fff]/.test(c) && !pages.has(c)) missing.add(c);
    if (hand === 'letter') for (const l of flourish(n.text, grade).flat()) if (l.style === 'sign') for (const c of l.text) if (/[\u3400-\u9fff]/.test(c) && !signs.has(c)) missing.add(`署${c}`);
  };
  for (const s of scripts) for (const n of Object.values(s.nodes)) if (n.type === 'passage' || n.type === 'tale') look(n, Number(/\d/.exec('questId' in s ? s.questId : 'taleId' in s ? s.taleId : s.chapterId)![0]));
  for (const r of readings) look(r, r.grade);
  expect([...missing].slice(0, 20)).toEqual([]);
});
test('署名另外排，內文一個字也不少；日期不是署名，三四年級不用連寫', () => {
  const letter = '葛蘭大人：\n\n麥子到了。\n\n　　石磨鎮　湯瑪\n十月二日';
  expect(flourish(letter, 5).flat().filter((l) => l.style)).toEqual([{ text: '石磨鎮　湯瑪', style: 'sign' }]);
  const flat = (s: string) => s.replace(/[\s\u3000]/g, '');
  expect(flat(flourish(letter, 5).flat().map((l) => l.text).join(''))).toBe(flat(letter));
  expect(flourish('Dear Wendy,\n\nI am here.\n\nSam', 5).flat().map((l) => l.style)).toEqual(['script', undefined, 'script']);
  expect(flourish('Dear Nell,\n\nI am here.\n\nCaptain Jo', 3).flat().some((l) => l.style)).toBe(false);
  expect(printed('page', 4)).toBe(false); expect(printed('page', 5)).toBe(true); expect(printed('letter', 6)).toBe(false);
});
test('東方的字：有篆書的才寫篆書，其他原字糊著，不拿別的字代替', () => {
  const runs = oldInk('山上有人，回家');
  expect(runs.map((r) => r.text).join('')).toBe('山上有人，回家');
  expect(runs.some((r) => r.seal)).toBe(true); expect(runs.find((r) => r.text.includes('家'))!.seal).toBe(false);
});
