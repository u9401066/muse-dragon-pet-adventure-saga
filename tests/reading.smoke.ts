import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { readingSchema } from '../src/content/schema.ts';

const dir = 'src/content/readings/';
const all = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => ({ f, r: readingSchema.parse(JSON.parse(readFileSync(dir + f, 'utf-8'))) })) : [];

describe('書庫短篇', () => {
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
