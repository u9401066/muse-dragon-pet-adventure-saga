import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../../../scripts/webp.ts';
import { roamers } from '../../../src/content/haunts.json';
import { borrowWalk, Footfall } from '../../../src/ui/world/roam-walk.ts';
import { roamSheets } from './sheet.ts';

test('名單與圖幅一致，原本懸浮、跳動的八種保留既有演出', () => {
  const other = new Set(['parchment-wyvern', 'grain-measure', 'loose-page', 'fog-bell', 'chest-mimic', 'prow-siren', 'ink-wraith', 'lamp-moth']);
  expect([...roamSheets.keys()].sort()).toEqual(roamers.map(f => f.id).filter(id => !other.has(id)).sort());
  expect(roamSheets.size).toBe(27);
  for (const [id, { url, w, h, tall }] of roamSheets) {
    const bytes = readFileSync(url);
    expect(url.endsWith('/' + id + '.webp')).toBe(true);
    expect(dimensions(bytes)).toEqual([6 * w, 3 * h]);
    expect(w * 6).toBeLessThanOrEqual(2048);
    expect(w * h * 18).toBeLessThanOrEqual(1440000);
    expect(tall).toBeGreaterThan(h * .5);
    expect(tall).toBeLessThan(h);
    expect(bytes.byteLength).toBeLessThanOrEqual(200000);
  }
});

test('同距離同腳步、側身翻面、正背不翻、停步不漂', () => {
  const feet = new Footfall(0, 0, 1);
  feet.advance(-.4, 0, true, 0, 0);
  expect([feet.frame, feet.flip]).toEqual([2, true]);
  feet.advance(-.4, -.2, true, 0, 0);
  expect([feet.frame, feet.flip]).toEqual([15, false]);
  feet.advance(-.4, -.2, false, 0, 1);
  expect(feet.frame).toBe(6);
  feet.advance(-.4, -.2, false, 0, 0);
  expect(feet.frame).toBe(6);
});

test('同種共用，最後一隻離場釋放；舊請求抵達不會蓋過新圖', async () => {
  const live = new Set<string>();
  const textures = {
    exists: (k: string) => live.has(k), remove: (k: string) => live.delete(k),
    addSpriteSheet: (k: string) => { if (live.has(k)) throw Error('重複上傳'); return live.add(k); },
  } as unknown as Parameters<typeof borrowWalk>[0];
  const load = async () => ({ width: 6 * 320, height: 3 * 216 }) as HTMLImageElement;
  const old = borrowWalk(textures, 'stone-ox', load)!;
  old.release();
  const a = borrowWalk(textures, 'stone-ox', load)!, b = borrowWalk(textures, 'stone-ox', load)!;
  expect(await old.ready).toBeNull();
  expect(await a.ready).toBeTruthy();
  expect(a.ready).toBe(b.ready);
  a.release(); a.release();
  expect(live.size).toBe(1);
  b.release(); expect(live.size).toBe(0);
  expect(borrowWalk(textures, 'gentle-stone-ox', load)).toBeUndefined();
});
