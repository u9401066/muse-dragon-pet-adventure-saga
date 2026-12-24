/** Smoke：課綱與劇情對照表（data/curriculum-map.json） */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { z } from 'zod';

const entrySchema = z.object({
  code: z.string().min(1),
  subject: z.enum(['數學', '國語文', '英語文', '自然科學', '社會', '健康與體育', '藝術', '綜合活動', '本土語文']),
  grade: z.number().int().min(3).max(7),
  term: z.enum(['上', '寒', '下', '暑']),
  usual: z.string().min(1),
  summary: z.string().min(2),
  place: z.string().min(1),
  via: z.enum(['主線', '支線', '書庫', '題庫', '大地圖', '聽寫']),
  status: z.enum(['已有', '已規劃', '缺']),
  idea: z.string().min(4),
  verified: z.boolean(),
}).strict();

const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf-8'));
const entries = z.array(entrySchema).parse(read('data/curriculum-map.json'));

const span = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => `${prefix}-${i + 1}`);

/** 出自《十二年國民基本教育課程綱要－數學領域》學習內容（逐年編碼） */
const MATH_CODES: Record<number, string[]> = {
  3: [...span('N-3', 17), ...span('S-3', 4), ...span('R-3', 2), ...span('D-3', 1)],
  5: [...span('N-5', 16), ...span('S-5', 7), ...span('R-5', 3), ...span('D-5', 1)],
};

/** 王國全圖上叫得出名字的地方 */
const kingdomPlaces = (): Set<string> => {
  const named = z.object({ name: z.string() });
  const map = z.object({
    center: named, practice: named, finale: named,
    regions: z.array(named.extend({ stops: z.array(named) })),
    villages: z.array(named),
  }).parse(read('src/content/maps/kingdom.json'));
  return new Set([
    map.center, map.practice, map.finale, ...map.villages, ...map.regions, ...map.regions.flatMap((r) => r.stops),
  ].map((p) => p.name));
};

describe('smoke：課綱與劇情對照表', () => {
  // 不同科別會用同一個代碼（例如國語文與英語文都有 Aa-II-1），所以要連科別一起比
  test('同一科、同一年級，代碼不重複', () => {
    const keys = entries.map((e) => `${e.subject} ${e.code} ${e.grade}`);
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });

  test('地點都在王國全圖上', () => {
    const places = kingdomPlaces();
    expect(entries.filter((e) => !places.has(e.place)).map((e) => `${e.code} ${e.place}`)).toEqual([]);
  });

  for (const [grade, codes] of Object.entries(MATH_CODES)) {
    test(`${grade} 年級數學逐年條目齊全，沒有多也沒有少`, () => {
      const found = entries.filter((e) => e.subject === '數學' && e.grade === Number(grade)).map((e) => e.code);
      expect(found.sort()).toEqual([...codes].sort());
    });
  }

  test('五個年級、四個學期都有條目，文件裡也找得到每個代碼', () => {
    const doc = readFileSync('docs/curriculum-map.md', 'utf-8');
    for (const grade of [3, 4, 5, 6, 7]) {
      for (const term of ['上', '寒', '下', '暑']) {
        expect(entries.some((e) => e.grade === grade && e.term === term)).toBe(true);
      }
    }
    expect(entries.filter((e) => !doc.includes(`${e.code} ${e.summary}`)).map((e) => e.code)).toEqual([]);
  });
});
