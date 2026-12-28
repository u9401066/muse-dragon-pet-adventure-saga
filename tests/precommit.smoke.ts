/** 提交檢查自己（scripts/precommit-test.ts）：該跑的有沒有挑到，分成兩條線以後一支都不能少 */
import { expect, test } from 'bun:test';
import { spentIn, split } from '../scripts/lanes.ts';

const pick = (...files: string[]): string[] => Bun.spawnSync([process.execPath, 'scripts/precommit-test.ts', '--pick', ...files], { cwd: `${import.meta.dir}/..` }).stdout.toString().trim().split('\n');

test('只改對手的數值，也會重算打不打得贏、賺多少', () => {
  expect(pick('src/content/foes.json')).toEqual(expect.arrayContaining(['./tests/duel.smoke.ts', './assets/items/economy/economy.smoke.ts']));
});

test('兩條線照上次的秒數分得差不多久，型別算在其中一條；每一支剛好跑一次', () => {
  const seconds = { 型別: 10, 甲: 9, 乙: 8, 丙: 6, 丁: 5, '甲（部分地區）': 1 }, tests = ['丁', '甲', '丙', '乙'], sum = (l: string[]) => l.reduce((n, t) => n + seconds[t as '甲'], 0);
  const [after, beside] = split(tests, '型別', false, seconds);
  expect([...after, ...beside].sort()).toEqual([...tests].sort());
  expect(Math.abs(10 + sum(after) - sum(beside))).toBeLessThan(5);
  // 只看一個地區時，甲只要一秒，不必佔掉一條線
  expect(split(['甲', '乙'], '型別', true, seconds)).toEqual([[], ['乙', '甲']]);
});
test('edge：沒有紀錄也分得出來；太少就不多開一個行程；沒有測試就兩條都空著', () => {
  const many = Array.from({ length: 9 }, (_, i) => `新的${i}`), both = split(many, null, false, {});
  expect(both.flat().sort()).toEqual(many); expect(both.every((l) => l.length >= 4)).toBe(true);
  expect(split(['新的1', '新的2'], null, false, {})).toEqual([[], ['新的1', '新的2']]);
  expect(split([], '型別', false, {})).toEqual([[], []]);
});
test('秒數真的讀得到：一支測試檔一列，裡面的小節不重複算', () => {
  const junit = ['<testsuites time="3">', '  <testsuite name="a" file="tests/a.smoke.ts" tests="2" time="2.0" hostname="vm">', '    <testsuite name="小節" file="tests/a.smoke.ts" time="1.5" hostname="vm">', '  <testsuite name="b" file="tests/b.smoke.ts" tests="1" time="1.0" hostname="vm">'].join('\n');
  expect(spentIn(junit, 1.5, true)).toEqual({ './tests/a.smoke.ts（部分地區）': 1, './tests/b.smoke.ts（部分地區）': .5 });
  expect(spentIn('', 1, false)).toEqual({});
});
