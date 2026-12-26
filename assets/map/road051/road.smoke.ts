import { expect, test } from 'bun:test';
import { HALF, SCALE } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { LOOK } from '../../../src/ui/world/land-art.ts';
import { route } from '../../maps/route-land/route.ts';
import { cluster, nearRoute } from './bank.ts';
import { edge } from './shoulder.ts';

const world = realm();

test('九條大道兩側仍保有原路寬，轉角重繪不改變路肩', () => {
  let count = 0, asymmetry = 0;
  for (const [i, line] of world.roads.lines.entries()) {
    for (const [j, [x,y]] of line.entries()) {
      const next = line[j+1];
      if (!next) continue;
      const a = Math.atan2(next[1] - y, next[0] - x);
      const step = { x: x*SCALE, y: y*SCALE, n: i*7919 + j, nx: -Math.sin(a), ny: Math.cos(a) };
      const widths = [-1, 1].map(side => {
        const point = edge(step, side);
        expect(edge(step, side)).toEqual(point);
        const w = side * ((point.x-step.x)*step.nx + (point.y-step.y)*step.ny);
        expect(w).toBeGreaterThan(HALF.road*SCALE);
        expect(w).toBeLessThanOrEqual(HALF.road*SCALE + 18);
        return w;
      });
      if (Math.abs(widths[0]! - widths[1]!) > 2) asymmetry++;
      count++;
    }
  }
  expect(count).toBeGreaterThan(3000);
  expect(asymmetry).toBeGreaterThan(count * .25);
});

test('石磨鎮與三燈港兩線的草叢留在乾地，跨圖塊的候選位置一致', () => {
  const aspect = () => 1.6;
  let plants = 0;
  for (const line of route(world).lines) for (const [u,v] of line) {
    for (let k = -3; k <= 3; k++) {
      const x = (u+k)*SCALE, y = v*SCALE;
      const plant = cluster(world, x, y, LOOK, aspect);
      if (!plant) continue;
      plants++;
      const X = Math.floor(x/512) * 512, Y = Math.floor(y/512) * 512;
      expect(nearRoute(world,X,Y,512,116)).toBeTrue();
      expect(cluster(world, x, y, LOOK, aspect)).toEqual(plant);
      expect(world.dryLand(x/SCALE, y/SCALE, .75)).toBeTrue();
      expect(world.verge(x/SCALE, y/SCALE)*SCALE).toBeGreaterThanOrEqual(16 + Math.hypot(plant.size, plant.size * .8));
    }
  }
  expect(plants).toBeGreaterThan(100);
});
