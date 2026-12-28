/** 提交檢查自己（scripts/precommit-test.ts）：該跑的有沒有挑到 */
import { expect, test } from 'bun:test';

const pick = (...files: string[]): string[] => Bun.spawnSync([process.execPath, 'scripts/precommit-test.ts', '--pick', ...files], { cwd: `${import.meta.dir}/..` }).stdout.toString().trim().split('\n');

test('只改對手的數值，也會重算打不打得贏、賺多少', () => {
  expect(pick('src/content/foes.json')).toEqual(expect.arrayContaining(['./tests/duel.smoke.ts', './assets/items/economy/economy.smoke.ts']));
});
