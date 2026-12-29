import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { forks, stations } from '../../../../docs/roads080/crossings.json';
import { roads } from '../../../../docs/roads080/routes.json';
import { roadTales } from '../../../../src/content/catalog.ts';
import { regions } from '../../../../src/content/maps/kingdom.json';
import { stations as stops } from '../../../../src/content/maps/kingdom-stations.json';
import { SCALE } from '../../../../src/engine/realm.ts';
import { LANDMARK, ROAD, STATION } from '../../../../src/ui/art-list.ts';
import { forkFiles080, forkKeys080, forks080, paintForks080 } from './sheet.ts';

test('五十個路口與三十個小站沿用定案點位，逐一對上原來的章名或站名與主景', () => {
  const source = [...forks, ...stations];
  expect(forks080.map(p => p.id)).toEqual(source.map(p => p.id));
  expect(new Set(forks080.map(p => p.key)).size).toBe(80);
  for (const [i, s] of source.entries()) {
    const p = forks080[i]!, road = roads.find(t => t.id === p.road);
    expect([...p.at], p.id).toEqual(s.at);
    expect(road, p.id).toBeDefined();
    if ('mouth' in s) {
      const region = regions.findIndex(t => t.name === s.region);
      expect([p.region, p.fork, p.mouth && [...p.mouth], p.road], p.id).toEqual([region, s.fork, s.mouth, s.mouthRoad]);
      expect(roadTales.find(t => t.id === p.id), p.id).toMatchObject({
        title: s.title, region: regions[region]!.id, stop: s.fork + 1, grade: s.grade,
      });
      expect(p.key).toBe(`r${region + 1}-${String(s.fork + 1).padStart(2, '0')}`);
      expect(LANDMARK[p.key] ?? ROAD[p.key], p.id).toBeTruthy();
    } else {
      expect(p.mouth).toBeUndefined();
      expect(stops.find(t => t.id === p.id)?.name).toBe(s.name);
      expect(roadTales.some(t => t.station === p.id), p.id).toBeTrue();
      if (s.suggestNearest) expect(p.road, p.id).toBe(s.suggestNearest.road);
      else expect(road!.level, p.id).toBe('水路');
      expect(p.key).toBe('st-' + p.id);
      expect(STATION[p.id], p.id).toBeTruthy();
    }
    expect(forkKeys080(p.id).length, p.id).toBe(s.doubt ? 1 : 0);
  }
});

test('十三個補景讀透明原圖，換地磚後圖框仍連續，未開放或圖未到時不畫', () => {
  const ids = forks080.filter(p => p.backdrop);
  expect(ids).toHaveLength(13);
  expect(ids.flatMap(p => forkKeys080(p.id)).sort()).toEqual(Object.keys(forkFiles080).sort());
  for (const p of ids) {
    const { key, art: [dx, dy, w] } = p.backdrop!;
    const data = readFileSync(forkFiles080[key]!);
    expect(data.length).toBeLessThan(500_000);
    expect(data.toString('ascii', 8, 16)).toBe('WEBPVP8X');
    expect(data[20]! & 16).toBe(16);
    const naturalWidth = data.readUIntLE(24, 3) + 1, naturalHeight = data.readUIntLE(27, 3) + 1;
    const img = { naturalWidth, naturalHeight } as HTMLImageElement;
    const x = p.at[0] * SCALE + dx - w / 2, y = p.at[1] * SCALE + dy, h = w * naturalHeight / naturalWidth;
    const calls: unknown[][] = [];
    const g = { drawImage(...args: unknown[]) { calls.push(args); } } as unknown as CanvasRenderingContext2D;
    const art = { [key]: img }, mid = x + w / 2, top = y - h;
    paintForks080(g, {}, mid, top, 512, [p.id]);
    paintForks080(g, art, mid, top, 512, []);
    paintForks080(g, art, mid, y + 3, 512);
    expect(calls).toHaveLength(0);
    for (const left of [mid - 512, mid]) paintForks080(g, art, left, top, 512, [p.id]);
    expect(calls, p.id).toEqual([[img, x, top, w, h], [img, x, top, w, h]]);
  }
});
