import { Lines, SCALE, type Realm } from '../../../src/engine/realm.ts';

// 沿長明城北門繞牆的實際道路走，到石磨鎮折返，再沿南道到三燈港。
// ways 從各境第一座城鎮開始，正好是這次要畫的兩段大道的終點。
const index = new WeakMap<Realm, Lines>();
export function route(realm: Realm): Lines {
  let data = index.get(realm);
  if (!data) {
    data = new Lines([0, 4].map(i => {
      const road = realm.roads.lines[i]!;
      return road.slice(0, road.indexOf(realm.ways[i]!.pts[0]!) + 1);
    }));
    index.set(realm, data);
  }
  return data;
}

/** 世界像素。兩側八格內無衰減，過十三格完全回到原有地貌。 */
export function routeWeight(realm: Realm, x: number, y: number): number {
  const hit = route(realm).near(x / SCALE, y / SCALE, 13);
  if (!hit) return 0;
  const t = Math.min(1, (13 - hit.d) / 5);
  return t * t * (3 - 2 * t);
}
