/**
 * 測試自己的四種壞習慣，寫了就擋。機器一忙它們就會誤報，或把別支測試弄壞：
 * 短時限（要停就由 bun run t 和提交檢查停）、拿真的時鐘比快慢、真的坐著等（改用 kit/clock.ts 自己撥）、自己借全域（改用 kit/borrow.ts，用完一起還）。
 * 以前留下來的記在 tests/habits.tsv，一支一支寫明幾處、為什麼。修掉一處就要把數字改小，總數不可以比上一次提交多。
 */
import { expect, test } from 'bun:test';
import { Glob, spawnSync } from 'bun';
import { existsSync, readFileSync } from 'node:fs';
import { path, root, tree, ts, type Tree } from './kit/syntax.ts';

const CLOCK = /^(performance\.(now|timeOrigin)|Date\.now|process\.(hrtime|uptime)|Bun\.nanoseconds)(\.|$)/, WAIT = /^(setTimeout|setInterval|Bun\.(sleep|sleepSync)|Atomics\.wait|bun#(sleep|sleepSync)|(node:)?timers(\/promises)?#.+)$/;
const FAKE = /^((bun:test#)?(spyOn|setSystemTime)|(bun:test#)?(jest|vi|mock)\.(module|spyOn|useFakeTimers|setSystemTime))$/, LIMIT = /^(bun:test#)?(setDefaultTimeout|jest\.setTimeout)$/, CHANGE = /^(Object\.(assign|defineProperty|defineProperties|setPrototypeOf)|Reflect\.(set|defineProperty|deleteProperty))$/;
/** 一支測試有哪幾種、各幾處。看的是語法，不是字：換行、改名、換個寫法都一樣算 */
function habitsOf(code: string, kind: 'ts' | 'tsx' = 'ts'): Record<string, number> {
  const { js, nodes, declared, from }: Tree = tree(code, kind), out: Record<string, number> = {}, add = (habit: string): void => { out[habit] = (out[habit] ?? 0) + 1; };
  /** 全域的東西：檔案裡沒有自己取過這個名字 */
  const shared = (n: ts.Expression): boolean => { const at = root(n); return !!at && !declared.has(at); };
  /** 這個名字原來是什麼：引入的照原來的名字，自己取的不算 */
  const real = (n: ts.Expression): string => { const at = root(n), full = path(n); return from.has(at) ? from.get(at)! + full.slice(at.length) : declared.has(at) ? '' : full; };
  const running = (n: ts.Node): boolean => ts.isCallExpression(n) ? running(n.expression) : ts.isPropertyAccessExpression(n) || ts.isIdentifier(n) ? /^(bun:test#)?(test|it|describe)(\.|$)/.test(real(n)) || (ts.isPropertyAccessExpression(n) && running(n.expression)) : false;
  /** 只是把現在幾點交給別人（當參數、當一格資料），沒有存起來比 */
  const handed = (n: ts.Node): boolean => { const it = ts.isCallExpression(n.parent) && n.parent.expression === n ? n.parent : null; return !!it && (ts.isCallExpression(it.parent) || ts.isNewExpression(it.parent) || ts.isPropertyAssignment(it.parent)); };
  for (const n of nodes) {
    if (ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment && shared(n.left)) add('自己借');
    else if ((ts.isDeleteExpression(n) && shared(n.expression)) || ((ts.isPostfixUnaryExpression(n) || ts.isPrefixUnaryExpression(n) && n.operator >= ts.SyntaxKind.PlusPlusToken && n.operator <= ts.SyntaxKind.MinusMinusToken) && shared(n.operand as ts.Expression))) add('自己借');
    else if (ts.isVariableDeclaration(n) && n.initializer && ts.isIdentifier(n.name) && /^(globalThis|window|self)$/.test(real(n.initializer))) add('自己借'); // 換個名字再改
    // 從全域拆出來的：const { sleep } = Bun
    if (ts.isVariableDeclaration(n) && n.initializer && ts.isObjectBindingPattern(n.name)) for (const one of n.name.elements) { const full = `${real(n.initializer)}.${(one.propertyName ?? one.name).getText()}`.replace(/^(globalThis|window|self)\./, ''); if (WAIT.test(full)) add('坐著等'); if (CLOCK.test(full)) add('真時鐘'); if (FAKE.test(full)) add('自己借'); }
    if (ts.isCallExpression(n)) {
      if (CHANGE.test(real(n.expression)) && n.arguments[0] && shared(n.arguments[0])) add('自己借');
      if (n.arguments.length > 2 && running(n.expression)) add('短時限');
    }
    if (ts.isNewExpression(n) && !n.arguments?.length && path(n.expression) === 'Date' && (ts.isPrefixUnaryExpression(n.parent) || ts.isBinaryExpression(n.parent) || (ts.isPropertyAccessExpression(n.parent) && /^(getTime|valueOf)$/.test(n.parent.name.text) && !handed(n.parent)))) add('真時鐘');
    if (ts.isPropertyAssignment(n) && n.name.getText() === 'timeout') add('短時限');
    if (!ts.isIdentifier(n) && !ts.isPropertyAccessExpression(n) && !ts.isElementAccessExpression(n)) continue;
    // 名字被提到就算，不必真的叫它；左邊正在被換掉的、名字的宣告、比較長的那一段裡的不重複算
    const up = n.parent;
    if ((ts.isIdentifier(n) && (ts.isPropertyAccessExpression(up) && up.name === n || ts.isPropertyAssignment(up) && up.name === n || ts.isImportSpecifier(up) || ts.isBindingElement(up) || ts.isVariableDeclaration(up) && up.name === n || ts.isTypeOfExpression(up))) || (ts.isBinaryExpression(up) && up.left === n && up.operatorToken.kind === ts.SyntaxKind.EqualsToken)) continue;
    const name = real(n);
    if (WAIT.test(name)) add('坐著等'); else if (CLOCK.test(name) && !(ts.isPropertyAccessExpression(up) && CLOCK.test(real(up))) && !handed(n)) add('真時鐘'); else if (FAKE.test(name)) add('自己借'); else if (LIMIT.test(name)) add('短時限');
  }
  // 借了、停了時鐘，檔案裡要看得到還
  if (/kit\/borrow/.test(js) && /\b(lend|hush|swap)\(/.test(js) && !/\bgiveBack\b/.test(js.replace(/^import .*$/gm, ''))) out.借了沒還 = 1;
  if (/kit\/clock/.test(js) && /\bstop\(\)/.test(js) && !/\bstart(\(\)|\))/.test(js)) out.時鐘沒還 = 1;
  return out;
}
const TABLE = 'tests/habits.tsv';
const parse = (text: string) => text.trim().split('\n').slice(1).map((l) => { const [file, habit, n, why] = l.split('\t') as [string, string, string, string?]; return { file, habit, n: Number(n), why }; });
const read = (file: string, text = readFileSync(file, 'utf-8')) => habitsOf(text, file.endsWith('x') ? 'tsx' : 'ts');
/** 這一支的例子就是壞習慣，不看自己；kit/ 是大家共用的工具，由 kit.smoke.ts 看著；assets/ref 是一次性的稽核，提交檢查本來就不跑 */
const watched = (f: string): boolean => /^tests\/.*\.tsx?$|^(assets|src|scripts|daemon)\/.*\.(smoke|edge)\.tsx?$/.test(f) && !/^(tests\/kit|assets\/ref)\//.test(f) && f !== 'tests/habits.smoke.ts';
const known = parse(readFileSync(TABLE, 'utf-8'));

test('測試不自己寫短時限、不拿真的時鐘比快慢、不坐著等、不自己借全域', () => {
  const files = [...new Glob('{tests,assets,src,scripts,daemon}/**/*.{ts,tsx}').scanSync('.')].filter(watched).sort();
  expect(files.length).toBeGreaterThan(250);
  const seen = files.flatMap((file) => Object.entries(read(file)).map(([habit, n]) => `${file} ${habit} ${n}`)), listed = known.map((k) => `${k.file} ${k.habit} ${k.n}`);
  // 左邊是新寫的，要改掉；右邊是已經修掉的，把名單的數字改小或刪掉
  expect([seen.filter((s) => !listed.includes(s)), listed.filter((l) => !seen.includes(l))]).toEqual([[], []]);
  expect(known.filter((k) => !k.why)).toEqual([]);
});
test('舊例外只能變少：照現在的認法，改到的檔加起來，每一種都不比上一次提交多', () => {
  const git = (...a: string[]) => spawnSync(['git', ...a], { stderr: 'ignore' }), before = (file: string): string | null => { const p = git('show', `HEAD:${file}`); return p.exitCode ? null : p.stdout.toString(); };
  if (before(TABLE) === null) return; // 第一次放進來
  const changed = git('diff', '--name-only', '--no-renames', '-z', 'HEAD').stdout.toString().split('\0').filter((f) => watched(f));
  const sum = (texts: readonly (readonly [string, string | null])[]) => { const all: Record<string, number> = {}; for (const [f, text] of texts) for (const [habit, n] of Object.entries(text === null ? {} : read(f, text))) all[habit] = (all[habit] ?? 0) + n; return all; };
  const was = sum(changed.map((f) => [f, before(f)])), now = sum(changed.map((f) => [f, existsSync(f) ? readFileSync(f, 'utf-8') : null]));
  expect(Object.entries(now).filter(([habit, n]) => n > (was[habit] ?? 0))).toEqual([]);
});
test('edge：認得出來，也不冤枉', () => {
  const bad = ["test('a', () => { f(); }, 5000);", 'setDefaultTimeout(9);', 'const t = performance.now(); expect(performance.now() - t).toBeLessThan(5);', 'while (Date.now() < late) f();', 'await Bun.sleep(20);', 'await new Promise((ok) => setTimeout(ok, 5));', 'globalThis.fetch = f;', "Object.defineProperty(globalThis, 'window', {});", "spyOn(console, 'warn');", "mock.module('x', f);", 'const g = globalThis; g.window = 1;', 'Math.random = f;', "import { lend } from './kit/borrow.ts'; lend('window', {});", "import { stop } from './kit/clock.ts'; stop();"];
  expect(bad.filter((code) => Object.keys(habitsOf(code)).length !== 1)).toEqual([]);
  // 換個寫法也一樣：改名、換行、包一層、先存進變數
  const sly: Record<string, string[]> = {
    短時限: ["test('a', () => f(), 50);", "test('a', plainCopies(() => f()), 50);", "test('a', () => plainCopies(() => {\n  f();\n}), 5_000);", "test.each([1, 2])('a %d', (n) => {\n  f(n);\n}, 50);", "test.if(ok)('a', f, { timeout: SHORT });", "import { it as check } from 'bun:test'; check('a', f, LIMIT);", "import { test } from 'bun:test'; const t = test; t('a', f, 9);", "import { jest } from 'bun:test'; jest.setTimeout(9);", 'spawnSync(cmd, { timeout: LIMIT });'],
    真時鐘: ['const a = performance.now(); f(); const b = performance.now(); expect(b - a < 5).toBe(true);', 'const now = performance.now; now();', 'const now = () => Date.now();', 'const { now } = performance; now();', "const t = performance['now']();", 'const t = window.performance.now();', 'const t = process.hrtime.bigint();', 'const t = Bun.nanoseconds();', 'expect(+new Date() - from).toBeLessThan(5);', 'const from = new Date().getTime();'],
    坐著等: ['const nap = Bun.sleep; await nap(5);', "import { sleep } from 'bun'; await sleep(5);", "import { sleep as nap } from 'bun'; await nap(5);", 'const { sleep: nap } = Bun; await nap(5);', "import { setTimeout as nap } from 'node:timers/promises'; await nap(5);", 'const later = setTimeout; later(f, 5);', 'globalThis.setTimeout(f, 5);', 'await new Promise((ok) =>\n  setTimeout(\n    ok, 5));', 'Atomics.wait(a, 0, 0, 5);', "Bun['sleep'](5);", 'poll(setInterval);'],
    自己借: ['performance.now = () => 0;', 'Date.now = f;', 'window.fetch = f;', 'window.x = 1;', 'document.title = f;', 'fetch = f;', "globalThis['fetch'] = f;", '(globalThis as unknown as { x: 1 }).x = 1;', 'delete globalThis.fetch;', 'Object.assign(window, { f });', "Reflect.set(globalThis, 'f', f);", "Object.defineProperty(window, 'f', {});", 'Object.assign(globalThis.navigator, {});', 'const w = window; w.f = f;', 'Array.prototype.at = f;', 'console.warn = f;', "import { spyOn as spy } from 'bun:test'; spy(a, 'b');", "import { jest } from 'bun:test'; jest.useFakeTimers();", "import { setSystemTime } from 'bun:test'; setSystemTime(d);", "process.env.HOME = '/x';", 'globalThis.count ??= 1;', 'globalThis.count++;'],
  };
  expect(Object.entries(sly).flatMap(([habit, list]) => list.filter((code) => !habitsOf(code)[habit]))).toEqual([]);
  const good = ['// await Bun.sleep(20);\nf();', "import { giveBack, lend } from './kit/borrow.ts'; afterEach(giveBack); lend('window', {});", "import { start, stop } from './kit/clock.ts'; afterEach(start); stop();", 'apply(s, a, new Date(), content);', 'expect(new Date(5).getTime()).toBe(5);', "test('a', () => { f(); });", 'const real = globalThis.fetch;', "test('a', () => { f(); });\ntest.each([[1, 2, 3]])('b', (a) => f(a));", 'const window = { x: 0 }; window.x = 1;', 'const at = { x: 0 }; at.x = 1; Object.assign(at, { x: 2 });', "expect('setTimeout(f, 5)').toBe('Date.now()');", 'const row = { at: Date.now() }; f(Date.now());', 'const { fetch: real } = globalThis;'];
  expect(good.map((code) => habitsOf(code)).filter((h) => Object.keys(h).length)).toEqual([]);
});
