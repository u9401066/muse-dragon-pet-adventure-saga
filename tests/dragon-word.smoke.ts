/** Smoke：那條龍一律叫「小龍」，「幼龍」只當成長階段的名稱（scripts/dragon-word.ts） */
import { expect, test } from 'bun:test';
import { mended, misused, skipped, slips } from '../scripts/dragon-word.ts';

test('全專案沒有新的混用；有的話執行 bun run dragon-word --fix', () => {
  expect(slips().map((s) => `${s.file}:${s.line} ${s.text}`)).toEqual([]);
});
test('叫牠的句子換掉，說成長階段的留著；再跑一次不會變', () => {
  expect(mended('幼龍打了一個噴嚏。你看看幼龍。')).toBe('小龍打了一個噴嚏。你看看小龍。');
  const stage = "egg: '龍蛋', hatchling: '幼龍', juvenile: '少年龍'";
  expect(misused(stage)).toEqual([]);
  expect(misused('龍蛋 → 幼龍 → 少年龍')).toEqual([]);
  expect(misused('重養以後變回幼龍，對手血量也照幼龍重算')).toEqual([]);
  const both = '幼龍（幼龍 15/少年 30）很餓';
  expect(mended(both)).toBe('小龍（幼龍 15/少年 30）很餓');
  expect(mended(mended(both))).toBe(mended(both));
  expect([skipped('CHANGELOG.md'), skipped('src/content/story/ch-g0-last-line.json')]).toEqual([true, false]);
});
