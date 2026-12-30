import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { roads } from '../../../docs/roads080/routes.json';
import { dimensions } from '../../../scripts/webp.ts';
import { Lines, SCALE, type Pt, type Realm } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { roadFile } from '../../../src/ui/road/art.ts';
import type { Art, Growth } from '../../../src/ui/world/land.ts';
import { buried } from '../../../src/ui/world/vegetation.ts';
import { sun } from '../daylight/sun.ts';
import { cluster } from './bank.ts';
import { routeFlora, aboveSnow } from './flora.ts';

// 只量圖幅，不建畫布。路肩採用新路網，原本的道路與存檔留在原地。
const routes = roads.filter(r => r.openKey !== 'NEVER' && r.level !== '水路').map(r => ({
  level: r.level, pts: r.pts.map(([x, y]): Pt => [x!, y!]),
}));
const world = Object.create(realm()) as Realm;
const lines = (trail: boolean) => new Lines(routes.filter(r => (r.level === '小徑') === trail).map(r => r.pts));
Object.assign(world, { roads: lines(false), trails: lines(true) });
const art = Object.fromEntries(['reed', 'fern', 'tea', 'lily', 'rock-a', 'rock-b'].map(k => {
  const [width, height] = dimensions(readFileSync(roadFile(k)))!;
  return [k, { width, height, naturalWidth: width, naturalHeight: height }];
})) as Art;
const aspect = (k: string) => art[k]!.width / art[k]!.height;

test('全路網沿路抽查草叢，折返與換磚不換位置，草株不超出原有的路肩淨空', () => {
  const plants: Growth[] = [];
  for (const route of routes) for (let i = 2; i < route.pts.length; i += 17) {
    const [u, v] = route.pts[i]!;
    for (const dx of [-3, -2, 2, 3]) {
      const x = (u + dx) * SCALE, y = v * SCALE;
      const p = cluster(world, x, y, aspect);
      if (p) plants.push({ key: p.key, x, y, w: p.size * aspect(p.key), h: p.size, flip: p.flip });
    }
  }
  const display = routeFlora(world, art, plants);
  expect(display).toHaveLength(plants.length);
  expect(new Set(display.map(p=>p.key))).toEqual(new Set(['reed','fern','tea','lily']));
  expect(routeFlora(world, art, [...plants].reverse()).reverse()).toEqual(display);
  let changes = 0;
  for (const [i, before] of plants.entries()) {
    const item = display[i]!;
    if (item.key === before.key) continue;
    changes++;
    expect([item.x, item.y, item.flip]).toEqual([before.x, before.y, before.flip]);
    expect(item.w / item.h).toBeCloseTo(aspect(item.key));
    expect(item.h).toBeLessThanOrEqual(before.h + 1e-8);
    expect(item.w).toBeLessThanOrEqual(before.w + 1e-8);
    expect(buried(item.key, item.x, item.y)).toBeFalse();
  }
  expect(changes).toBeGreaterThan(0);
  expect(routeFlora(world, {}, plants)).toEqual(plants);
  expect(routeFlora(world, art, plants, plants)).toEqual(plants);
  const before = sun.story;
  try {
    sun.story = [{id:'g3-mill-snow-ground',lying:true,where:[{name:'全圖',at:[575,632],r:2000}]}];
    const snow = aboveSnow(routeFlora(world,art,plants));
    expect(snow.length).toBeLessThan(display.length);
    expect(snow.length).toBeGreaterThan(0);
    const roots = new Map(display.map(p=>[p.x+'/'+p.y,p]));
    for (const plant of snow) expect(plant).toEqual(roots.get(plant.x+'/'+plant.y)!);
  } finally { sun.story = before; }
});
