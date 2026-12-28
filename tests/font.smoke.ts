/** Smoke：遊戲會顯示的字，字型檔裡都要真的有；少了要重跑 scripts/fonts/subset.py、faces.py，再跑 cover-text.ts 和 cover.py（docs/fonts.md「缺字怎麼補」） */
import { expect, test } from 'bun:test';
import { Glob } from 'bun';
import { shownIn } from '../scripts/fonts/cover-text.ts';
import { glyphsIn } from '../scripts/fonts/glyphs.ts';
import { foes } from '../src/ui/content.ts';
import { oldGlyph, RUNES } from '../src/ui/battle/script.ts';
import { flourish, handOf, oldInk, printed } from '../src/ui/hand.ts';
import { readings, scripts } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';

const root = `${import.meta.dir}/..`, HAN = /[\u2e80-\u2fdf\u3105-\u312f\u3400-\u9fff]/;
/** 打開字型檔看，不看 chars.txt、names.txt：那幾份記的是想要的字，原字型沒有的也在上面 */
const font = (name: string) => glyphsIn(`src/ui/fonts/${name}.woff2`);
const kai = font('kai-game'), fix = font('round-fix'), round = new Set([...font('round-game'), ...fix]), song = font('song-game'), brush = font('brush-game');
/** 芫荽的原檔就沒有這幾個字，會用手機的明體代替（docs/fonts.md）。不要為了過測試往這裡加：先看能不能換一個字 */
const NO_KAI = new Set('哐啨噔抇輥鎯筯騌');
/** 美術夾裡也有給孩子讀的字；參考圖與測試不算。docs 那一份是定稿了、還沒接進遊戲的失名者 */
const shown = new Map<string, string>();
for (const pattern of ['src/{content,engine,ui}/**/*.{ts,tsx,json}', 'assets/**/*.{ts,tsx}', 'data/{questions,knowledge}/*.json', 'docs/foe-new*.json'])
  for await (const file of new Glob(pattern).scan(root)) if (!/\/ref\/|\.smoke\./.test(file)) {
    const text = await Bun.file(`${root}/${file}`).text();
    shown.set(file, file.startsWith('docs/') ? JSON.stringify(JSON.parse(text).foes) : text);
  }
/** 一段文字用到哪些中文字。全部兩千七百萬字，一個一個字拆開要兩秒多，所以用編號畫記 */
const chars = (text: string): string[] => {
  const seen = new Uint8Array(0x10000), out: string[] = [];
  for (let i = 0; i < text.length; i++) seen[text.charCodeAt(i)] = 1;
  for (let c = 0x2e80; c < 0xa000; c++) if (seen[c]) { const char = String.fromCharCode(c); if (HAN.test(char)) out.push(char); }
  return out;
};
const used = new Map([...shown].map(([file, text]) => [file, chars(text)]));
/** 這些檔裡有、字型沒有的字。程式的註解不給孩子看，真的缺了才拆開來看是不是註解 */
const lacks = (have: ReadonlySet<string>, files: RegExp, but: ReadonlySet<string> = new Set()): string[] => [...used].filter(([file]) => files.test(file)).flatMap(([file, all]) => {
  const look = (list: readonly string[]) => list.filter((c) => !have.has(c) && !but.has(c)), miss = look(all);
  return (miss.length && !file.endsWith('.json') ? look(chars(shownIn(file))) : miss).map((c) => `${c} ${file}`);
});

test('劇本、題庫、地理誌、介面與知識卡的字，芫荽和粉圓裡都有', () => {
  expect(lacks(kai, /./, NO_KAI).slice(0, 20)).toEqual([]);
  expect(lacks(round, /./).slice(0, 20)).toEqual([]);
  // 以後換了字型，補得到的字就從清單拿掉
  expect([...NO_KAI].filter((c) => kai.has(c))).toEqual([]);
});
test('昭源環方有的字和樣式寫的範圍一樣；少寫一個，那個字就會變成手機的字型', async () => {
  const line = (await Bun.file(`${root}/src/ui/game.css`).text()).split('\n').find((l) => l.includes('round-fix.woff2'))!;
  expect([...line.matchAll(/U\+([0-9A-F]+)/g)].map((m) => String.fromCodePoint(parseInt(m[1]!, 16))).sort()).toEqual([...fix].sort());
});

/** 這些欄位的字會用宋體或毛筆顯示；少了要重跑 scripts/fonts/faces.py，不然會退回芫荽，同一行字粗細不一 */
test('標題、失名者的名字與真名，宋體和毛筆裡都有', () => {
  const missing = new Set<string>(), walk = (file: string, o: unknown): void => {
    if (Array.isArray(o)) return o.forEach((v) => walk(file, v));
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      if (typeof v !== 'string') { walk(file, v); continue; }
      const want = ['title', 'name'].includes(k) ? [song] : ['inscription', 'words', 'verse'].includes(k) ? [song, brush] : [];
      for (const have of want) for (const c of v) if (HAN.test(c) && !have.has(c)) missing.add(`${have === song ? '宋體' : '毛筆'} ${c} ${file}`);
    }
  };
  for (const [file, text] of shown) if (/^(src\/content|docs)\/.*json$/.test(file)) walk(file, JSON.parse(text));
  expect([...missing].slice(0, 20)).toEqual([]);
  // 寫在程式裡的標題（地理誌、自然圖鑑、幕名、開場）；過橋和王家裝備的真名
  expect(lacks(song, /^src\/(ui\/|content\/(peak-groups|crossings)|engine\/regalia)/).slice(0, 20)).toEqual([]);
  expect(lacks(brush, /^src\/(content\/crossings|engine\/regalia)\.ts/).slice(0, 20)).toEqual([]);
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
test('書頁和署名的字，縮好的字型裡都有；安心顯示換過的詞也算', () => {
  const pages = font('song-text'), signs = font('sign-game'), missing = new Set<string>();
  const look = (n: { title: string; text: string; hand?: Parameters<typeof handOf>[1] }, grade: number) => {
    const hand = handOf(n.title, n.hand);
    if (printed(hand, grade)) for (const c of n.text) if (HAN.test(c) && !pages.has(c)) missing.add(c);
    if (hand === 'letter') for (const l of flourish(n.text, grade).flat()) if (l.style === 'sign') for (const c of l.text) if (/[\u3400-\u9fff]/.test(c) && !signs.has(c)) missing.add(`署${c}`);
  };
  for (const s of scripts) for (const n of Object.values(s.nodes)) if (n.type === 'passage' || n.type === 'tale') look(n, Number(/\d/.exec('questId' in s ? s.questId : 'taleId' in s ? s.taleId : s.chapterId)![0]));
  for (const r of readings) look(r, r.grade);
  expect([...missing].slice(0, 20)).toEqual([]);
  // 安心顯示會換掉書頁上的幾個詞，水蛇變河鯉。書頁上沒有注音
  expect(lacks(pages, /^assets\/gentle\/(display|reading-\w+|trials)\.ts/).filter((l) => !/^[ㄅ-ㄩ]/.test(l)).slice(0, 20)).toEqual([]);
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
