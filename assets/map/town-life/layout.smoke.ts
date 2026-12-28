import { expect, test } from 'bun:test';
import { touched } from '../../../scripts/scope.ts';
import { choose } from './plan.ts';
import { layout } from './layout.ts';
import { sheet, keys } from './atlas.ts';
import { zones } from '../../../src/ui/content.ts';
import { sceneryKeys, scenerySheets, towns } from '../millstone/scenery.ts';
import { gatesOf } from '../../../src/engine/map.ts';

test('所有城鎮在入場前都備好同一張生業圖集，並依完整支線保留通行空間', () => {
  expect(Object.keys(layout).sort()).toEqual(zones.map(z=>z.id).sort());
  expect(scenerySheets[sheet]?.url).toBeTruthy();
  expect(new Set(Object.values(layout).flat().map(p=>p[0]))).toEqual(new Set(keys));
  for (const zone of zones) {
    const id = zone.id, settings = layout[id]!;
    expect(towns[id]).toBeDefined();
    expect(sceneryKeys(id).filter(k=>k===sheet)).toHaveLength(1);
    expect(settings.length).toBeGreaterThanOrEqual(3);
    if (touched(id)) expect(settings).toEqual(choose(zone));
    for (const [,x,y,w] of settings) {
      for (const g of gatesOf(zone,null)) {
        expect(Math.hypot(Math.max(0,Math.abs(x-g.x)-w/2),y-g.y)).toBeGreaterThanOrEqual(56);
      }
    }
  }
});
