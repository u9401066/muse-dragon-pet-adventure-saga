/**
 * 測試自己的四種壞習慣，寫了就擋。機器一忙它們就會誤報，或把別支測試弄壞：
 * 短時限（要停就由 bun run t 和提交檢查停）、拿真的時鐘比快慢、真的坐著等（改用 kit/clock.ts 自己撥）、自己借全域（改用 kit/borrow.ts，用完一起還）。
 * 以前留下來的記在 tests/habits.tsv，一支一支寫明幾處、為什麼。修掉一處就要把數字改小，總數不可以比上一次提交多。
 */
import { expect, test } from 'bun:test';
import { Glob, spawnSync } from 'bun';
import { readFileSync } from 'node:fs';

const HABITS: Record<string, RegExp> = {
  短時限: /^(\s*)(?:test|it)\b.*\{\n(?:(?!\1\}).*\n)*\1\}, ?[\d_]+\);$|\bsetDefaultTimeout\(|\btimeout: ?\d/gm,
  真時鐘: /\b(performance|Date)\.now\(\) ?[-<>]|[-<>]=? ?(performance|Date)\.now\(\)/g,
  坐著等: /\bBun\.sleep(Sync)?\(|\bset(Timeout|Interval)\(/g,
  自己借: /\bglobalThis(\.\w+|\[[^\]]+\]) = |\bObject\.(assign|defineProperty|defineProperties)\(globalThis\b|= globalThis[,;]|\bspyOn\(|\bmock\.module\(|\bconsole\.\w+ = |\bMath\.random = /g,
};
const parsers = { ts: new Bun.Transpiler({ loader: 'ts' }), tsx: new Bun.Transpiler({ loader: 'tsx' }) };
/** 一支測試有哪幾種、各幾處。註解和型別先拿掉 */
function habitsOf(code: string, kind: 'ts' | 'tsx' = 'ts'): Record<string, number> {
  const js = parsers[kind].transformSync(code), out = Object.fromEntries(Object.entries(HABITS).map(([name, seen]) => [name, js.match(seen)?.length ?? 0]).filter(([, n]) => n)) as Record<string, number>;
  // 借了、停了時鐘，檔案裡要看得到還
  if (/kit\/borrow/.test(js) && /\b(lend|hush|swap)\(/.test(js) && !/\bgiveBack\b/.test(js.replace(/^import .*$/gm, ''))) out.借了沒還 = 1;
  if (/kit\/clock/.test(js) && /\bstop\(\)/.test(js) && !/\bstart(\(\)|\))/.test(js)) out.時鐘沒還 = 1;
  return out;
}
const TABLE = 'tests/habits.tsv';
const parse = (text: string) => text.trim().split('\n').slice(1).map((l) => { const [file, habit, n, why] = l.split('\t') as [string, string, string, string?]; return { file, habit, n: Number(n), why }; });
const totals = (rows: readonly { habit: string; n: number }[]) => rows.reduce<Record<string, number>>((sum, r) => ({ ...sum, [r.habit]: (sum[r.habit] ?? 0) + r.n }), {});
const known = parse(readFileSync(TABLE, 'utf-8'));

test('測試不自己寫短時限、不拿真的時鐘比快慢、不坐著等、不自己借全域', () => {
  // 這一支的例子就是壞習慣，不看自己；kit/ 是大家共用的工具，由 kit.smoke.ts 看著；assets/ref 是一次性的稽核，提交檢查本來就不跑
  const files = ['tests/**/*.{ts,tsx}', '{assets,src,scripts,daemon}/**/*.{smoke,edge}.{ts,tsx}'].flatMap((g) => [...new Glob(g).scanSync('.')]).filter((f) => !/^(tests\/kit|assets\/ref)\//.test(f) && f !== 'tests/habits.smoke.ts').sort();
  expect(files.length).toBeGreaterThan(250);
  const seen = files.flatMap((file) => Object.entries(habitsOf(readFileSync(file, 'utf-8'), file.endsWith('x') ? 'tsx' : 'ts')).map(([habit, n]) => `${file} ${habit} ${n}`)), listed = known.map((k) => `${k.file} ${k.habit} ${k.n}`);
  // 左邊是新寫的，要改掉；右邊是已經修掉的，把名單的數字改小或刪掉
  expect([seen.filter((s) => !listed.includes(s)), listed.filter((l) => !seen.includes(l))]).toEqual([[], []]);
  expect(known.filter((k) => !k.why)).toEqual([]);
});
test('舊例外的名單只能變少：每一種的總數都不比上一次提交多', () => {
  const last = spawnSync(['git', 'show', `HEAD:${TABLE}`], { stderr: 'ignore' }); if (last.exitCode) return; // 第一次放進來
  const was = totals(parse(last.stdout.toString()));
  expect(Object.entries(totals(known)).filter(([habit, n]) => n > (was[habit] ?? 0))).toEqual([]);
});
test('edge：認得出來，也不冤枉', () => {
  const bad = ["test('a', () => { f(); }, 5000);", 'setDefaultTimeout(9);', 'const t = performance.now(); expect(performance.now() - t).toBeLessThan(5);', 'while (Date.now() < late) f();', 'await Bun.sleep(20);', 'await new Promise((ok) => setTimeout(ok, 5));', 'globalThis.fetch = f;', "Object.defineProperty(globalThis, 'window', {});", "spyOn(console, 'warn');", "mock.module('x', f);", 'const g = globalThis; g.window = 1;', 'Math.random = f;', "import { lend } from './kit/borrow.ts'; lend('window', {});", "import { stop } from './kit/clock.ts'; stop();"];
  expect(bad.filter((code) => Object.keys(habitsOf(code)).length !== 1)).toEqual([]);
  const good = ['// await Bun.sleep(20);\nf();', "import { giveBack, lend } from './kit/borrow.ts'; afterEach(giveBack); lend('window', {});", "import { start, stop } from './kit/clock.ts'; afterEach(start); stop();", 'apply(s, a, new Date(), content);', 'expect(new Date(5).getTime()).toBe(5);', "test('a', () => { f(); });", 'const real = globalThis.fetch;'];
  expect(good.map((code) => habitsOf(code)).filter((h) => Object.keys(h).length)).toEqual([]);
});
