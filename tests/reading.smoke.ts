import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { readingSchema } from '../src/content/schema.ts';
import { artIndex, bankIndex, indexOf, LISTS } from '../scripts/list-content.ts';
import { shelf } from '../src/engine/library.ts';

const dir = 'src/content/readings/';
const all = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => ({ f, r: readingSchema.parse(JSON.parse(readFileSync(dir + f, 'utf-8'))) })) : [];

describe('書庫短篇', () => {
  test('載入清單是最新的（bun run content）', () => { for (const d of LISTS) expect(readFileSync(`src/content/${d}/index.ts`, 'utf-8')).toBe(indexOf(d)); expect(readFileSync('src/content/banks.ts', 'utf-8')).toBe(bankIndex()); expect(readFileSync('src/ui/art-list.ts', 'utf-8')).toBe(artIndex()); });
  test('手札同時夾三張沒讀過的，先給自己的程度，讀完就換下一張', () => {
    const make = (grade: number, n: number) => ({ readingId: `r${grade}-00${n}`, grade, questions: [{ id: `${grade}-${n}-a` }, { id: `${grade}-${n}-b` }] });
    const books = [make(5, 1), make(3, 1), make(3, 2), make(3, 3), make(3, 4)], none = { seen: {}, wrongBook: [] };
    expect(shelf(books, 3, none).fresh.map((r) => r.readingId)).toEqual(['r3-001', 'r3-002', 'r3-003']);
    const later = shelf(books, 3, { seen: { '3-1-a': 1 }, wrongBook: ['3-1-b'] });
    expect(later.fresh.map((r) => r.readingId)).toEqual(['r3-002', 'r3-003', 'r3-004']);
    expect(later.read.map((r) => r.readingId)).toEqual(['r3-001']);
    expect(shelf(books, 5, none).fresh[0]!.readingId).toBe('r5-001');
  });
  test('檔名就是編號，標題與編號不重複', () => {
    for (const { f, r } of all) expect(f).toBe(`${r.readingId}.json`);
    expect(new Set(all.map((x) => x.r.readingId)).size).toBe(all.length);
    expect(new Set(all.map((x) => x.r.title)).size).toBe(all.length);
  });
  test('沒有兩篇共用大段相同文字', () => {
    const seen = new Map<string, string>();
    for (const { r } of all) for (const s of new Set(r.text.split(/[。！？\n]/).filter((x) => x.length >= 18))) {
      expect(seen.get(s) ?? r.readingId).toBe(r.readingId);
      seen.set(s, r.readingId);
    }
  });
});
