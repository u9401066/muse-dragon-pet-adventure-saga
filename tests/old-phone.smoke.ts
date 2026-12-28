/**
 * 舊 iPhone 也要玩得動。底線是 Safari 15.4：遊戲到處在用的 at()、structuredClone、Object.hasOwn 都從那一版開始有；iPhone 6s、7 和第一代 SE 停在 iOS 15，不會再更新（docs/packs.md「一打開」）。
 * 打包只把型別拿掉，不會補上瀏覽器沒有的函式。比底線新的，要先問有沒有（typeof x、'x' in y、x?.()），或換一種寫法。
 */
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { graph, reach } from '../scripts/modules.ts';
import { rounded } from '../src/ui/world/ink.ts';

/** 名字、Safari 從哪一版才有、怎麼認。名字要和程式裡寫的一樣，才認得出前面有沒有先問過 */
const NEW: [name: string, since: string, seen: RegExp][] = [
  ...['toSorted', 'toReversed', 'toSpliced', 'with', 'roundRect'].map((n): [string, string, RegExp] => [n, '16', new RegExp(`\\.${n}\\(`)]),
  ...['isWellFormed', 'toWellFormed'].map((n): [string, string, RegExp] => [n, '16.4', new RegExp(`\\.${n}\\(`)]),
  ...['union', 'intersection', 'difference', 'symmetricDifference', 'isSubsetOf', 'isSupersetOf', 'isDisjointFrom'].map((n): [string, string, RegExp] => [n, '17', new RegExp(`(?<!\\bz)\\.${n}\\(`)]), // z.union 是 zod 的
  ...['startViewTransition', 'checkVisibility', 'showPopover'].map((n): [string, string, RegExp] => [n, '17 以後', new RegExp(`\\.${n}\\(`)]),
  ...['groupBy', 'withResolvers', 'fromAsync', 'canParse'].map((n): [string, string, RegExp] => [n, '16.4 以後', new RegExp(`\\b(Object|Map|Promise|Array|URL)\\.${n}\\(`)]),
  ['AbortSignal.timeout', '16', /AbortSignal\.timeout\(/], ['AbortSignal.any', '17.4', /AbortSignal\.any\(/],
  ...['OffscreenCanvas', 'DecompressionStream', 'CompressionStream', 'requestIdleCallback'].map((n): [string, string, RegExp] => [n, '16.4 以後', new RegExp(`(?<![.\\w])${n}\\(`)]),
  ['迭代器直接接 map、filter', '18.4', /\.(values|keys|entries)\(\)\.(map|filter|flatMap|reduce|some|every|find|toArray|take|drop|forEach)\(/],
  ['往回看的比對', '16.4', /\(\?<[=!]/], ['類別裡的 static 區塊', '16.4', /\bstatic \{/], ['比對的 v 記號', '17', /\/[dgimsuy]*v[dgimsuy]*(?=[,;).])/],
];
const parsers = { ts: new Bun.Transpiler({ loader: 'ts' }), tsx: new Bun.Transpiler({ loader: 'tsx' }) };
/** 這份程式用了哪些舊手機沒有的東西。註解和型別先拿掉；同一個檔裡先問過有沒有的不算 */
function tooNew(code: string, kind: 'ts' | 'tsx' = 'ts'): string[] {
  const js = parsers[kind].transformSync(code);
  return NEW.filter(([name, , seen]) => seen.test(js) && !(/^[\w.]+$/.test(name) && new RegExp(`typeof (\\w+\\.)*${name}\\b|["']${name}["'] in |\\b${name}\\?\\.\\(`).test(js))).map(([name, since]) => `${name}（Safari ${since}）`);
}

test('遊戲裡的程式不用舊 iPhone 沒有的寫法：用了就會整格出錯', () => {
  const files = [...reach(graph(), ['src/ui/main-packs.ts', 'src/ui/main-single.ts'])].filter((f) => /\.tsx?$/.test(f));
  expect(files.length).toBeGreaterThan(600);
  expect(files.flatMap((f) => tooNew(readFileSync(f, 'utf-8'), f.endsWith('x') ? 'tsx' : 'ts').map((what) => `${f}：${what}`))).toEqual([]);
});
test('edge：認得出來，也不冤枉先問過的、註解、zod 的 union 和底線以前就有的', () => {
  const bad = ['a.toSorted()', 'a.with(0, 1)', 'g.roundRect(0, 0, 1, 1, 1)', 'Object.groupBy(a, f)', 'new Set(a).union(b)', 'Promise.withResolvers()', 'm.values().map(f)', '/(?<=a)b/.test(s)', 'class A { static { f(); } }', 's.match(/a/v)', 'new OffscreenCanvas(1, 1)', 'requestIdleCallback(f)', 'AbortSignal.timeout(9)'];
  expect(bad.filter((code) => tooNew(code).length !== 1)).toEqual([]);
  const good = ['// a.toSorted()\nf()', 'if (typeof g.roundRect === "function") g.roundRect(0, 0, 1, 1, 1)', 'a.toSorted?.()', 'if (typeof OffscreenCanvas !== "undefined") new OffscreenCanvas(1, 1)', 'z.union([a, b])', '[...m.values()].map(f)', 'a.at(-1); structuredClone(a); Object.hasOwn(a, "b"); a.findLast(f)', 'a.replace(/v/g, "")'];
  expect(good.filter((code) => tooNew(code).length)).toEqual([]);
});
test('沒有 roundRect 的手機：石板照樣畫得出來，四個角都走到，圓角不超過半個石頭', () => {
  const at: [number, number][] = [], arcs: number[] = [], g = { moveTo: (x: number, y: number) => at.push([x, y]), arcTo: (x: number, y: number, _: number, __: number, r: number) => { at.push([x, y]); arcs.push(r); }, closePath: () => undefined };
  rounded(g as unknown as CanvasPath, 10, 20, 30, 8, 6);
  expect([at, arcs]).toEqual([[[14, 20], [40, 20], [40, 28], [10, 28], [10, 20]], [4, 4, 4, 4]]);
  const asked: number[][] = []; rounded({ roundRect: (...a: number[]) => { asked.push(a); } } as unknown as CanvasPath, 1, 2, 3, 4, 1); expect(asked).toEqual([[1, 2, 3, 4, 1]]);
});
