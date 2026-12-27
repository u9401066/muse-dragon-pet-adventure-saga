/** 舊存檔的保險箱：留哪幾天、什麼時候清掉（docs/save-vault.md） */
import { expect, test } from 'bun:test';
import { MADE_WRONG, noted } from '../src/save/actions.ts';
import { DAYS, keyOf, REST, stale } from '../src/save/keep.ts';

const at = (d: number, h = 4) => new Date(Date.UTC(2026, 11, d, h)).toISOString();
test('同一天只留最後一份，以臺灣的日期算', () => {
  expect(keyOf({ book: 'a', at: '2026-12-27T15:59:00.000Z' })).toBe('a/2026-12-27');
  expect(keyOf({ book: 'a', at: '2026-12-27T16:00:00.000Z' })).toBe('a/2026-12-28');
});
test('每一本各留最近玩過的五天，隔很久才玩也算五天', () => {
  const a = [1, 3, 9, 10, 20, 21, 27].map((d) => ({ book: 'a', at: at(d) })), b = [2, 5].map((d) => ({ book: 'b', at: at(d) }));
  expect(DAYS).toBe(5);
  expect(stale([...a, ...b], new Date(at(27)), ['a', 'b'])).toEqual(['a/2026-12-03', 'a/2026-12-01']);
});
test('刪掉的書留三十天；還在書架上的書，放再久也不清', () => {
  const old = [{ book: 'gone', at: at(1) }], late = new Date(Date.parse(at(1)) + (REST + 1) * 86_400_000);
  expect(stale(old, new Date(at(20)))).toEqual([]);
  expect(stale(old, late)).toEqual(['gone/2026-12-01']);
  expect(stale(old, late, ['gone'])).toEqual([]);
});
test('時鐘往回調也不會把新的存檔當成舊的', () => { expect(stale([{ book: 'a', at: at(27) }], new Date(at(1)))).toEqual([]); });

test('臨時出的錯題滿了先放掉最舊的，題庫的題都留著', () => {
  let book: string[] = ['math-g3-core-001'];
  for (let i = 0; i < MADE_WRONG + 20; i++) book = noted(book, `math-g3-gen-add-1-${i}`);
  expect(book).toHaveLength(MADE_WRONG + 1);
  expect(book[0]).toBe('math-g3-core-001');
  expect(book[1]).toBe('math-g3-gen-add-1-20');
  expect(book.at(-1)).toBe(`math-g3-gen-add-1-${MADE_WRONG + 19}`);
});
test('遊戲程式不用舊 iPhone 看不懂的寫法（Safari 16.4 以前沒有往回看的比對）', async () => {
  const bad: string[] = [];
  for (const dir of ['src', 'assets']) for await (const f of new Bun.Glob('**/*.{ts,tsx}').scan(dir)) {
    if (/smoke|(^|\/)ref\/|check|audit/.test(f)) continue;
    if (/\(\?<[=!]/.test(await Bun.file(`${dir}/${f}`).text())) bad.push(`${dir}/${f}`);
  }
  expect(bad).toEqual([]);
});
