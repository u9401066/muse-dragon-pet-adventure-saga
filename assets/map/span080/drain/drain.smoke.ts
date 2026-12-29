import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../../../../scripts/webp.ts';
import { culverts } from '../../../ref/span080/plan082.ts';
import { reaches } from '../sheet.ts';
import { keysFor } from '../../crossings070/works.ts';
import { drainFiles, drains, mouths } from './sheet.ts';

test('保留七十五個原編號，兩處移入橋表的踏石不在原地再鋪一次', () => {
  expect(culverts).toHaveLength(75);
  const points = reaches.filter(b => b.id.startsWith('drain-'));
  expect(points).toHaveLength(45);
  expect(points.filter(b => b.kind === 'slab')).toHaveLength(41);
  expect(Object.keys(drains)).toHaveLength(43);
  const moved: string[] = [];
  for (const [i, site] of culverts.entries()) {
    const id = 'drain-' + String(i + 1).padStart(2, '0');
    const b = points.find(p => p.id === id);
    if (site.build === 'none') {
      expect(b, id).toBeUndefined();
      expect(drains[i + 1], id).toBeUndefined();
      if (site.movedTo) {
        moved.push(id + '/' + site.movedTo);
        const ford = reaches.find(p => p.id === site.movedTo)!;
        expect([ford.kind, ford.water, ...keysFor(ford)]).toEqual(['ford', 'game', 'span-ford']);
      }
      continue;
    }
    expect([b!.road, [...b!.at], b!.build, b!.water], id).toEqual([site.road, site.at, site.build, site.water]);
    if (site.build === 'ford') {
      expect([6, 10]).toContain(i + 1);
      expect(drains[i + 1]).toBeUndefined();
      expect(keysFor(b!)).toEqual(['span-ford']);
      expect(b!.water).toBe(i + 1 === 6 ? 'gully' : 'game');
      continue;
    }
    expect(b!.drain, id).toBe(i);
    const stone = drains[i + 1]!;
    if (site.build === 'slab') {
      expect([b!.width, b!.beam, b!.water, b!.gully], id).toEqual([0, 0, '', undefined]);
      expect(keysFor(b!), id).toEqual(['drain-' + stone]);
    } else {
      expect([2, 3]).toContain(i + 1);
      expect([stone, b!.water, b!.gully]).toEqual([i === 1 ? 'granite' : 'sandstone', 'gully', id]);
      expect(keysFor(b!)).toEqual(['drain-' + stone, 'drain-banks']);
      expect(Math.abs(Math.sin(b!.flow - b!.angle)), id).toBeGreaterThanOrEqual(.6);
    }
  }
  expect(moved).toEqual(['drain-17/millbrook-ford', 'drain-23/second-ford']);
});

test('只有涵口載入岸景，未用的檜木和杉樑留在參考資料夾', () => {
  const keys = new Set(reaches.filter(b => b.drain !== undefined).flatMap(keysFor));
  expect([...keys].sort()).toEqual(Object.keys(drainFiles).sort());
  for (const m of Object.values(mouths)) {
    for (const n of [m.near, m.far]) expect(n).toBeWithin(0, 11);
  }
  for (const key of keys) {
    const file = readFileSync(drainFiles[key]!);
    expect(dimensions(file), key).toEqual(key === 'drain-banks' ? [384, 216] : [256, 104]);
    const alpha = file.toString('ascii', 12, 16) === 'VP8L' ? file[24]! & 16 : file[20]! & 16;
    expect(alpha, key).toBeTruthy();
  }
  for (const old of ['cedar', 'cypress']) {
    expect(drainFiles['drain-' + old]).toBeUndefined();
    expect(dimensions(readFileSync(import.meta.dir + '/../../../ref/span080/drain/' + old + '.webp'))).toEqual([256, 104]);
  }
});
