import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { pageAt, waysides } from '../../src/ui/realm.ts';
import { visits } from '../maps/ways070/visits.ts';
import { entries } from '../../src/ui/nature/entries.ts';
import { more } from '../../src/ui/nature/more.ts';

test('圖鑑可對應實際路旁見聞，五境均有動植物，特有身分可回查', () => {
  const all = [...entries, ...more];
  const region = new Map([...waysides, ...visits].map(w => [w.id, w.region]));
  const coverage = new Set<string>();
  expect(new Set(all.map(e => e.id)).size).toBe(all.length);
  for (const e of all) {
    const page = pageAt.get(e.page);
    if (!page) throw Error(e.name + ' 找不到見聞 ' + e.page);
    expect(existsSync(page.url), e.name).toBe(true);
    expect([e.name,e.fact,e.observe,e.habitat,e.publisher].every(s => s.trim()), e.name).toBe(true);
    expect(new URL(e.source).protocol, e.name).toBe('https:');
    if (e.endemic) expect(e.taxon, e.name).toMatch(/^https:\/\/taicol\.tw\/zh-hant\/taxon\/t\d+$/);
    coverage.add(region.get(e.page) + '/' + e.kind);
  }
  for (const r of new Set(waysides.map(w => w.region))) {
    expect(coverage.has(r + '/動物'), r).toBe(true);
    expect(coverage.has(r + '/植物'), r).toBe(true);
  }
});

import { pictures } from '../../src/ui/nature/pictures.ts';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
test('每一則都有獨立圖版，圖檔內容與美術清冊吻合', () => {
  const manifest=readFileSync('assets/MANIFEST.md','utf8');
  expect(Object.keys(pictures).sort()).toEqual([...entries,...more].map(e=>e.id).sort());
  const hashes=new Set<string>();
  for(const [id,url] of Object.entries(pictures)){
    expect(url.endsWith('/'+id+'.webp')).toBe(true);
    const digest=createHash('sha256').update(readFileSync(url)).digest('hex');
    const row=manifest.split('\n').find(line=>line.includes('nature074/plates/'+id+'.webp'));
    expect(row,id).toContain(digest);
    hashes.add(digest);
  }
  expect(hashes.size).toBe(Object.keys(pictures).length);
});
