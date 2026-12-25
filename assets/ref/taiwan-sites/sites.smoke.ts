import { expect, test } from 'bun:test';
import { kingdom } from '../../../src/ui/content.ts';
import { forkNear, SHOULDER, stationAt, trekOn, walk } from '../../../src/ui/road/walk.ts';
import { SPEED, WIDTH } from '../../maps/expedition/route.ts';
import sites from './sites.ts';
import { anchor, bridges, survey } from './survey.ts';

const existing = survey(), bridgeCenters = bridges();

test('規劃圖沿用五分鐘長路的站、橋和已登錄故事', () => {
  expect(WIDTH / SPEED).toBe(300);
  expect(bridgeCenters.map(row => row.length)).toEqual([3, 10, 6, 9, 3]);
  expect(existing.filter(p => p.kind === 'fork')).toHaveLength(50);
  expect(existing.filter(p => p.kind === 'station')).toHaveLength(20);
  expect(new Set([...existing, ...sites].map(p => p.id)).size).toBe(80);
});

for (const [r, region] of kingdom.regions.entries()) {
  const route = existing.filter(p => p.regionIndex === r);
  const proposals = sites.filter(p => p.regionIndex === r);
  test(region.name + '各補一處三、五年級觀察點，取兩段不同的空檔', () => {
    expect(proposals.map(p => p.grade)).toEqual([3, 5]);
    const gaps = new Set<number>();
    for (const site of proposals) {
      const x = site.at[0]!;
      expect(site).toMatchObject(anchor(r, x, site.offset));
      expect(site.subject).toBe(['數學', '國語', '自然', '社會', '英語'][r]!);
      expect(new URL(site.source).protocol).toBe('https:');
      expect(site.note).toMatch(/^[A-Z]\d{2}$/);
      const next = route.findIndex(p => p.at[0]! > x);
      expect(route[next]!.gapSeconds).toBeGreaterThanOrEqual(30);
      gaps.add(next);
      expect(route.every(p => Math.abs(p.at[0]! - x) >= SPEED * 10)).toBe(true);
      expect(bridgeCenters[r]!.every(b => Math.abs(b - x) > 300)).toBe(true);
      if (r === 3 || r === 4) expect(Math.sign(site.offset)).toBe(r === 3 ? -1 : 1);
    }
    expect(gaps.size).toBe(2);
  });
  test(region.name + '實走路肩後返回，不觸發驛站、岔路或改寫岔路深度', () => {
    for (const site of proposals) {
      const x = site.at[0]!, direction = Math.sign(site.offset);
      const t = trekOn(r, undefined, x - SPEED);
      const depths = [...t.depths];
      for (let i = 0; i < 20; i++) walk(t, .05, {x: 1, y: 0});
      expect(t.x).toBe(x);
      expect(forkNear(t)).toBe(-1);
      expect(stationAt(t.x)).toBeNull();
      expect(Math.abs(site.offset)).toBeLessThan(SHOULDER);
      const steps = Math.abs(site.offset) / (SPEED * .05);
      for (let i = 0; i < steps; i++) walk(t, .05, {x: 0, y: direction});
      expect(t.off).toBe(site.offset);
      for (let i = 0; i < steps; i++) walk(t, .05, {x: 0, y: -direction});
      expect(t.off).toBe(0);
      expect(t.depths).toEqual(depths);
    }
  });
}
