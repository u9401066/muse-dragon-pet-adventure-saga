import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../../../../scripts/webp.ts';
import { culverts } from '../../../../docs/roads080/bridges.json';
import { reaches } from '../sheet.ts';
import { drainKeys } from '../../crossings070/drain.ts';
import { bankCell, drainFiles, drains } from './sheet.ts';

test('七十五處涵洞逐點對回定案路段與溪溝，渡頭、廢路和草原各有畫法', () => {
  const points = reaches.filter(b => b.kind === 'drain');
  expect(points.length).toBe(75);
  expect(drains.length).toBe(culverts.length);
  expect(new Set(drains.map(d => d.join('/'))).size).toBe(culverts.length);
  for (const [i, b] of points.entries()) {
    const site = culverts[i]!;
    expect([b.drain, b.road, b.at], b.id).toEqual([i, site.road, site.at]);
    const mode = site.road === 'grey-ferry' ? 'quay' : site.road === 'old-straight-1' ? 'ruin'
      : site.road === 'pasture-ferry' ? 'grass' : undefined;
    expect(drains[i]![4], b.id).toBe(mode);
    expect(Math.abs(Math.sin(b.flow - b.angle)), b.id).toBeGreaterThanOrEqual(.6);
  }
});

test('載入各處涵洞只需對應的涵口和共用岸景，格線與實際圖檔相符', () => {
  const keys = new Set<string>();
  for (const [i, [wall, near, far]] of drains.entries()) {
    expect(drainKeys(i)).toEqual(['drain-' + wall, 'drain-banks']);
    for (const k of drainKeys(i)) keys.add(k);
    for (const tag of [near, far]) expect(bankCell[tag]).toBeWithin(0, 12);
  }
  expect([...keys].sort()).toEqual(Object.keys(drainFiles).sort());
  for (const key of keys) {
    const file = readFileSync(drainFiles[key]!);
    expect(dimensions(file), key).toEqual(key === 'drain-banks' ? [384, 216] : [256, 104]);
    const alpha = file.toString('ascii', 12, 16) === 'VP8L' ? file[24]! & 16 : file[20]! & 16;
    expect(alpha, key).toBeTruthy();
  }
});
