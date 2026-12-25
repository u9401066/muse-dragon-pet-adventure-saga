/** Smoke：遊戲會顯示的字，字型裡都要有；少了要重跑 scripts/fonts/subset.py */
import { expect, test } from 'bun:test';
import { Glob } from 'bun';

const root = `${import.meta.dir}/..`;
test('劇本、題庫、出題程式與知識卡的字都在字型裡', async () => {
  const have = new Set(await Bun.file(`${root}/src/ui/fonts/chars.txt`).text()), missing = new Map<string, string>();
  for (const pattern of ['src/content/**/*.json', 'src/engine/**/*.ts', 'data/questions/*.json', 'data/knowledge/*.json'])
    for await (const file of new Glob(pattern).scan(root))
      for (const c of await Bun.file(`${root}/${file}`).text()) if (/[\u3105-\u312f\u3400-\u9fff]/.test(c) && !have.has(c)) missing.set(c, file);
  expect([...missing].slice(0, 20)).toEqual([]);
});
