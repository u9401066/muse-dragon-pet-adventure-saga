/** 文件：README 與目錄的連結都打得開，每份文件都找得到入口 */
import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { brief, refill } from '../scripts/stats.ts';

const read = (f: string) => readFileSync(f, 'utf-8');
const links = (f: string) => [...read(f).matchAll(/(?:\]\(|src=")([^)"\s]+)/g)].map((m) => m[1]!).filter((l) => !/^(https?:|#)/.test(l)).map((l) => l.split('#')[0]!);

describe('文件', () => {
  test('README 與文件總覽的連結和圖片都存在', () => {
    for (const f of ['README.md', 'docs/README.md']) expect(links(f).filter((l) => !existsSync(join(dirname(f), l)))).toEqual([]);
  });
  test('docs/ 裡的每份文件都列在文件總覽', () => {
    const listed = new Set(links('docs/README.md'));
    expect(readdirSync('docs').filter((f) => f.endsWith('.md') && f !== 'README.md' && !listed.has(f))).toEqual([]);
  });
  test('README 的統計表能由 bun run stats 更新，其他文字不動', () => {
    const now = read('README.md'), next = refill(now, brief());
    expect(refill(next, brief())).toBe(next);
    expect(next.split('<!-- 統計開始 -->')[0]).toBe(now.split('<!-- 統計開始 -->')[0]!);
  });
});
