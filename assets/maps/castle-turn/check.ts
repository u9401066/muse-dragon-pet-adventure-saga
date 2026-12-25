/** 由 Claude 套用 gate.patch 後執行，按遊戲的取點與轉向門檻模擬 20 fps。 */
import { realm } from '../../../src/ui/realm.ts';
import { HALF, SCALE, STROLL } from '../../../src/engine/realm.ts';

const world = realm(), start = world.k.center.at;
for (const dest of [...world.stops.slice(1), ...world.stations]) {
  let [x, y] = start, frame = 0, min = Infinity;
  const path = world.route(start, dest.at).filter((_, i) => i % 2 === 0);
  if (!path.length) throw Error('找不到路 ' + dest.name);
  path.push(dest.at);
  for (const [a, b] of path) {
    while (Math.hypot(x - a, y - b) >= .55) {
      const step = STROLL / 20 / SCALE / Math.hypot(x - a, y - b);
      const next = world.step(x, y, (a - x) * step, (b - y) * step);
      x = next.x; y = next.y;
      if (++frame > 70000) throw Error('無法抵達 ' + dest.name);
      const dx = Math.abs(x - start[0]) * SCALE - 310;
      const dy = Math.abs((y - start[1]) * SCALE + 96 + .47 * 456) - .5 * 456;
      min = Math.min(min, Math.hypot(Math.max(0, dx), Math.max(0, dy)));
    }
  }
  const gap = min - HALF.road * SCALE;
  if (gap < 12) throw Error('道路貼近城牆 ' + dest.name);
  console.log(dest.name, frame / 20, '秒，路肩外淨距', gap.toFixed(1));
}
