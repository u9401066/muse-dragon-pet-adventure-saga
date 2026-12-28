/**
 * 舊 iPhone 也要玩得動。底線是 Safari 15.4：遊戲到處在用的 at()、structuredClone、Object.hasOwn 都從那一版開始有；iPhone 6s、7 和第一代 SE 停在 iOS 15，不會再更新（docs/packs.md「一打開」）。
 * 打包只把型別拿掉，不會補上瀏覽器沒有的函式。比底線新的，要先問有沒有（typeof x、'x' in y、x?.()），或換一種寫法。
 */
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { graph, reach } from '../scripts/modules.ts';
import { rounded } from '../src/ui/world/ink.ts';
import { bare, path, root, tree, ts } from './kit/syntax.ts';

/** 哪一種東西的做法都認：a.名字(…)。後面是 Safari 從哪一版才有；記不準的寫「更新的版本」 */
const METHODS: Record<string, string> = {
  toSorted: '16', toReversed: '16', toSpliced: '16', with: '16', roundRect: '16', createConicGradient: '16.1', isWellFormed: '16.4', toWellFormed: '16.4', transferControlToOffscreen: '16.4', requestFullscreen: '更新的版本',
  union: '17', intersection: '17', difference: '17', symmetricDifference: '17', isSubsetOf: '17', isSupersetOf: '17', isDisjointFrom: '17',
  ...Object.fromEntries(['startViewTransition', 'checkVisibility', 'showPopover', 'hidePopover', 'togglePopover', 'setHTMLUnsafe', 'getHTML', 'moveBefore', 'toBase64', 'toHex', 'setFromBase64', 'setFromHex', 'getOrInsert', 'getOrInsertComputed', 'transferToFixedLength', 'waitAsync'].map((n) => [n, '17 以後'])),
};
/** 全域的東西，寫 window. 在前面也一樣 */
const SHARED: Record<string, string> = {
  'AbortSignal.timeout': '16', 'AbortSignal.any': '17.4', 'Promise.try': '18.2', 'RegExp.escape': '18.2', 'Iterator.from': '18.4', 'CSS.registerProperty': '16.4',
  ...Object.fromEntries(['Object.groupBy', 'Map.groupBy', 'Promise.withResolvers', 'Array.fromAsync', 'URL.canParse', 'URL.parse', 'OffscreenCanvas', 'DecompressionStream', 'CompressionStream', 'CSSStyleSheet', 'navigator.wakeLock', 'navigator.userActivation', 'screen.orientation', 'Iterator'].map((n) => [n, '16.4 以後'])),
  ...Object.fromEntries(['requestIdleCallback', 'cancelIdleCallback', 'scheduler', 'navigation', 'Highlight', 'CloseWatcher', 'URLPattern', 'EyeDropper', 'Float16Array', 'Math.f16round', 'Math.sumPrecise', 'Error.isError', 'Uint8Array.fromBase64', 'Uint8Array.fromHex', 'Temporal', 'DisposableStack', 'AsyncDisposableStack', 'Atomics.waitAsync'].map((n) => [n, '更新的版本'])),
};
const HELPERS = new Set(['map', 'filter', 'flatMap', 'reduce', 'some', 'every', 'find', 'toArray', 'take', 'drop', 'forEach']);
/** 一個相關的字都沒有寫的檔，不必拆開看，省下大半時間 */
const MAYBE = new RegExp(`\\b(${[...Object.keys(METHODS).filter((n) => n !== 'with'), ...Object.keys(SHARED).map((n) => n.replace('.', '\\s*(?:\\.|\\[.)\\s*')), 'matchAll'].join('|')})\\b|\\.with\\(|\\.(values|keys|entries)\\(\\)|Symbol\\.iterator|\\breset\\(|function ?\\*|static \\{|/[dgimsuy]*v[dgimsuy]*[,;).\\]\\s]|\\(\\?<[=!]`);
/** 這份程式用了哪些舊手機沒有的東西。同一個函式裡先問過有沒有的不算；別的函式問過，不能替這裡擔保 */
function tooNew(code: string, kind: 'ts' | 'tsx' = 'ts'): string[] {
  if (!MAYBE.test(code)) return [];
  const { js, nodes, declared, from } = tree(code, kind), out = new Set<string>();
  const used = (n: ts.Node, name: string, since: string): void => {
    const ask = name.split('.').at(-1)!, asked = new RegExp(`typeof (\\w+\\.)*${ask}\\b|["']${ask}["'] in |\\b${ask}\\?\\.`), around: ts.Node[] = [];
    for (let up = n.parent; up; up = up.parent) if (ts.isFunctionLike(up)) around.push(up);
    if (!around.length) for (let up = n; up.parent; up = up.parent) if (ts.isSourceFile(up.parent)) around.push(up); // 不在函式裡：看那一句
    if (!around.some((f) => asked.test(f.getText()))) out.add(`${name}（Safari ${since}）`);
  };
  /** 一個一個拿的東西（Map 的 values()、matchAll()、function*），不是陣列，舊手機上沒有 map、filter 這些 */
  const walkers = new Set<string>(), makers = new Set(nodes.flatMap((n) => (ts.isFunctionDeclaration(n) && n.asteriskToken && n.name ? [n.name.text] : [])));
  const steps = (e: ts.Expression): boolean => {
    const at = bare(e); if (ts.isIdentifier(at)) return walkers.has(at.text); if (!ts.isCallExpression(at)) return false;
    const by = bare(at.expression); if (ts.isIdentifier(by)) return makers.has(by.text); if (ts.isElementAccessExpression(by)) return by.argumentExpression.getText() === 'Symbol.iterator';
    return ts.isPropertyAccessExpression(by) && (by.name.text === 'matchAll' || (!at.arguments.length && /^(values|keys|entries)$/.test(by.name.text)));
  };
  for (const n of nodes) {
    if (ts.isVariableDeclaration(n) && n.initializer && ts.isIdentifier(n.name) && steps(n.initializer)) walkers.add(n.name.text);
    if (ts.isClassStaticBlockDeclaration(n)) out.add('類別裡的 static 區塊（Safari 16.4）');
    if (ts.isRegularExpressionLiteral(n) && /v[a-z]*$/.test(n.text.slice(n.text.lastIndexOf('/')))) out.add('比對的 v 記號（Safari 17）');
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)) {
      const { name: { text: name }, expression: of } = n.expression;
      if (Object.hasOwn(METHODS, name) && !from.get(root(of))?.startsWith('zod#')) used(n, name, METHODS[name]!); // z.union 是 zod 的
      if (HELPERS.has(name) && steps(of)) out.add('迭代器直接接 map、filter（Safari 18.4）');
      if (name === 'reset' && /^(g|ctx|context|pen)$/.test(path(of).split('.').at(-1)!)) used(n, 'reset', '17');
    }
    // 全域的：叫它、new 它、往裡面拿東西才會出錯；只寫名字，前面沒有 window. 也會
    if (!ts.isIdentifier(n) && !ts.isPropertyAccessExpression(n) && !ts.isElementAccessExpression(n)) continue;
    const full = path(n), up = n.parent; if (!Object.hasOwn(SHARED, full) || declared.has(root(n))) continue;
    if (ts.isIdentifier(n) && (ts.isPropertyAccessExpression(up) && up.name === n || ts.isPropertyAssignment(up) && up.name === n || ts.isTypeOfExpression(up))) continue;
    if (Object.hasOwn(SHARED, path(up as ts.Expression)) && (ts.isPropertyAccessExpression(up) || ts.isElementAccessExpression(up))) continue; // Iterator.from 記一次就好
    if (ts.isIdentifier(n) || ((ts.isCallExpression(up) || ts.isNewExpression(up) || ts.isPropertyAccessExpression(up)) && up.expression === n)) used(n, full, SHARED[full]!);
  }
  if (/\(\?<[=!]/.test(js)) out.add('往回看的比對（Safari 16.4）');
  return [...out];
}

test('遊戲裡的程式不用舊 iPhone 沒有的寫法：用了就會整格出錯', () => {
  const files = [...reach(graph(), ['src/ui/main-packs.ts', 'src/ui/main-single.ts'])].filter((f) => /\.tsx?$/.test(f));
  expect(files.length).toBeGreaterThan(600);
  expect(files.flatMap((f) => tooNew(readFileSync(f, 'utf-8'), f.endsWith('x') ? 'tsx' : 'ts').map((what) => `${f}：${what}`))).toEqual([]);
});
test('edge：認得出來，也不冤枉先問過的、註解、zod 的 union 和底線以前就有的', () => {
  const bad = ['a.toSorted()', 'a.with(0, 1)', 'g.roundRect(0, 0, 1, 1, 1)', 'Object.groupBy(a, f)', 'new Set(a).union(b)', 'Promise.withResolvers()', 'm.values().map(f)', '/(?<=a)b/.test(s)', 'class A { static { f(); } }', 's.match(/a/v)', 'new OffscreenCanvas(1, 1)', 'requestIdleCallback(f)', 'AbortSignal.timeout(9)',
    'Promise.try(f)', 'new window.OffscreenCanvas(1, 1)', 'new globalThis.OffscreenCanvas(1, 1)', 'Iterator.from(a)', 'RegExp.escape(s)', 'g.reset()', "canvas.getContext('2d').createConicGradient(0, 0, 0)", 'screen.orientation.lock("portrait")', 'navigator.wakeLock.request("screen")', 'document.startViewTransition(f)',
    'const it = m.values(); it.map(f)', 's.matchAll(/a/g).map(f)', 'const all = s.matchAll(/a/g); all.filter(f)', 'a[Symbol.iterator]().map(f)', 'function* f() { yield 1; } f().map(g)', "Object['groupBy'](a, f)",
    // 別的函式問過，不能替這裡擔保
    'const ok = (g) => typeof g.roundRect === "function"; const draw = (g) => { g.roundRect(0, 0, 1, 1, 1); };', 'class A { a(g) { return g.roundRect?.(0, 0, 1, 1, 1); } b(g) { g.roundRect(0, 0, 1, 1, 1); } }'];
  expect(bad.filter((code) => tooNew(code).length !== 1)).toEqual([]);
  const good = ['// a.toSorted()\nf()', 'if (typeof g.roundRect === "function") g.roundRect(0, 0, 1, 1, 1)', 'a.toSorted?.()', 'if (typeof OffscreenCanvas !== "undefined") new OffscreenCanvas(1, 1)', "import { z } from 'zod'; z.union([a, b])", '[...m.values()].map(f)', 'a.at(-1); structuredClone(a); Object.hasOwn(a, "b"); a.findLast(f)', 'a.replace(/v/g, "")',
    'navigator.wakeLock?.request("screen")', 'walk.reset(); this.river.reset()', 'const rows = [...m.values()]; rows.map(f)', 'Object.values(a).map(f)', 'const f = (g) => { if ("roundRect" in g) a.forEach(() => g.roundRect(0, 0, 1, 1, 1)); }', '"a.toSorted()"', 'const screen = { orientation: { angle: 1 } }; screen.orientation.angle'];
  expect(good.filter((code) => tooNew(code).length)).toEqual([]);
});
test('沒有 roundRect 的手機：石板照樣畫得出來，四個角都走到，圓角不超過半個石頭', () => {
  const at: [number, number][] = [], arcs: number[] = [], g = { moveTo: (x: number, y: number) => at.push([x, y]), arcTo: (x: number, y: number, _: number, __: number, r: number) => { at.push([x, y]); arcs.push(r); }, closePath: () => undefined };
  rounded(g as unknown as CanvasPath, 10, 20, 30, 8, 6);
  expect([at, arcs]).toEqual([[[14, 20], [40, 20], [40, 28], [10, 28], [10, 20]], [4, 4, 4, 4]]);
  const asked: number[][] = []; rounded({ roundRect: (...a: number[]) => { asked.push(a); } } as unknown as CanvasPath, 1, 2, 3, 4, 1); expect(asked).toEqual([[1, 2, 3, 4, 1]]);
});
