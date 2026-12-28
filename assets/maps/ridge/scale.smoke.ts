import { expect, test } from 'bun:test';
import { mapKm, stageMetres, travel } from './scale.ts';
test('世界地理與角色模型各用自己的比例尺，試走不更動王國的里程', () => {
  expect([travel.widthKm, travel.heightKm]).toEqual([300, 420]);
  expect([travel.widthM, travel.heightM]).toEqual([1800, 2520]);
  expect(mapKm(48)).toBe(.25);
  expect(stageMetres(48)).toBe(1.5);
  expect(travel.roadKm).toBeCloseTo(48.077, 3);
  expect(travel.roadM).toBeCloseTo(288.46, 2);
});

import { route, fullScale, edge, gates } from './route.ts';
import { paving } from './mesh.ts';
import { party } from './art.ts';

test('試走四種比例的地理公里不變，門、道路、角色都維持原尺寸', () => {
  const gap = gates[1].x - route.at(route.length).x;
  try {
    for (const divisor of [1, 10, 30, fullScale]) {
      route.expand(fullScale / divisor);
      expect(mapKm(route.length)).toBeCloseTo(travel.roadKm, 7);
      expect(stageMetres(route.length) * divisor).toBeCloseTo(travel.roadKm * 1000, 6);
      const end = route.at(route.length);
      expect(gates[1].x - end.x).toBeCloseTo(gap, 6);
      expect(paving(end.x, end.y)).toBeLessThan(0);
      expect(paving(gates[1].x, gates[1].y)).toBeLessThan(0);
      let worst = 0;
      for (let i = 0; i <= 1000; i++) {
        const s = route.length * i / 1000;
        for (const p of party(s, 1, true)) worst = Math.max(worst, edge(p.x, p.y));
      }
      expect(worst).toBeLessThan(39.36);
    }
  } finally { route.expand(1); }
});
