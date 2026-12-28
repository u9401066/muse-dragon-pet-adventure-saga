import { schoolGate } from '../../../src/engine/landform/school.ts';
import { expect, test } from 'bun:test';
import { HALF, SCALE } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { PER_METER } from '../../map/scale.ts';
import { textures } from '../depth/textures.ts';
import { framing } from '../station-fit/frame.ts';
import { sizes } from '../station-fit/sizes.ts';
import { setback } from '../station-fit/verge.ts';
import { boroughs, lampsByKey } from './index.ts';
import { blocks } from './streets.ts';

test('聚落入口、燈位、貼圖與圖幅都對應同一把尺', () => {
  expect(blocks).toHaveLength(14);
  expect(Object.keys(boroughs)).toHaveLength(blocks.length);
  expect(new Set(blocks.map(b => b.id)).size).toBe(blocks.length);
  for (const b of blocks) {
    const file = Bun.file(import.meta.dir + '/../depth/' + b.id + '.webp');
    expect(textures[b.id], b.name).toBeTruthy();
    expect(file.size, b.name).toBeGreaterThan(0);
    expect(file.size, b.name).toBeLessThanOrEqual(500000);
    const [w, h] = b.size, [x, y, high] = b.door, view = boroughs[b.name]!;
    expect(sizes[view.key]).toEqual(b.size);
    expect(w / view.width, b.name).toBeGreaterThan(2);
    expect(high * view.height / h).toBeCloseTo(b.clearance * PER_METER);
    expect(b.clearance).toBeGreaterThanOrEqual(1.95);
    expect(b.clearance).toBeLessThanOrEqual(2.7);
    expect(lampsByKey[view.key]).toHaveLength(b.lights.length);
    expect(b.lights.length).toBeGreaterThan(0);
    for (const [u, v] of [...b.lights, [x, y] as const, [x, y - high] as const]) {
      expect(u > 0 && u < w && v > 0 && v < h, b.name).toBe(true);
    }
  }
});

test('門前停靠點與屋群同框，基腳在岸上，屋頂也要讓出道路與路肩', () => {
  const r = realm();
  for (const [name, b] of Object.entries(boroughs)) {
    const s = r.stops.find(stop => stop.name === name)!;
    const x = s.at[0] * SCALE, y = s.at[1] * SCALE;
    if (b.id==='knights') {
      // 校場本身是可走的草地，石門中心需壓在道路上，場中心落在馬廄與草靶之間。
      const [gx,gy]=schoolGate;
      expect(r.verge(gx,gy)).toBeLessThan(0);
      expect(Math.abs(x-gx*SCALE+b.dx)).toBeLessThan(b.width*.18);
      expect((y-gy*SCALE+b.dy)/b.height+.97).toBeWithin(.45,.7);
      continue;
    }
    const [u, v] = setback(r, x, y, b.width, b.height, !r.isLand(...s.at));
    for (const d of [-.5, 0, .5]) {
      expect(r.dryLand((u + d * b.width) / SCALE, v / SCALE, .35), name).toBe(true);
    }
    const gate = { at: { x, y }, x: u, y: v, width: b.width, height: b.height };
    for (const [w, h] of [[320, 568], [390, 844]] as const) {
      const f = framing(x, y, w, h, gate);
      const left = w / 2 + (u - x - b.width / 2 + f.dx) * f.zoom;
      const top = h / 2 + (v - y - .97 * b.height + f.dy) * f.zoom;
      expect(left > 0 && left + b.width * f.zoom < w, name).toBe(true);
      expect(top > 0 && top + b.height * f.zoom < h, name).toBe(true);
      expect(w / 2 - Math.abs(f.dx * f.zoom), name).toBeGreaterThan(20);
    }
    let gap = Infinity;
    for (const [net, half] of [[r.roads, HALF.road], [r.trails, HALF.trail]] as const) {
      for (const line of net.lines) for (let i = 1; i < line.length; i++) {
        const a = line[i - 1]!, z = line[i]!;
        const l = (a[0] * SCALE - u), m = (z[0] * SCALE - u);
        if (Math.min(l, m) > b.width / 2 + 60 || Math.max(l, m) < -b.width / 2 - 60) continue;
        for (let k = 0; k <= 16; k++) {
          const t = k / 16;
          const dx = Math.abs(l + t * (m - l)) - b.width / 2;
          const dy = Math.abs((a[1] + t * (z[1] - a[1])) * SCALE - v + .47 * b.height) - b.height / 2;
          gap = Math.min(gap, Math.hypot(Math.max(0, dx), Math.max(0, dy)) - half * SCALE);
        }
      }
    }
    expect(gap, name).toBeGreaterThan(8);
  }
});
