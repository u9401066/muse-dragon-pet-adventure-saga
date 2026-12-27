/** 在正式九條路上往返，每條從兩端各出發 20 次。用固定亂數複核，忽略打開視窗的時間。 */
import { STROLL, SCALE, paceOf, type Pt } from '../../../src/engine/realm.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { foes, FAR, places } from '../../../src/ui/content.ts';
import { realm } from '../../../src/ui/realm.ts';
import { RoadWatch } from './road.ts';

const r = realm().retreat(3),
  stops = [...places, ...r.stations, ...FAR];
function path(line: readonly Pt[]) {
  const points: { at: Pt; ground: string; time: number }[] = [];
  let time = 0;
  for (let j = 1; j < line.length; j++) {
    const a = line[j - 1]!,
      b = line[j]!,
      dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const n = Math.ceil(dist / 0.25);
    for (let k = 1; k <= n; k++) {
      const at: Pt = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
      const ground = r.ground(...at);
      time += ((dist / n) * SCALE) / STROLL / paceOf(ground);
      points.push({ at, ground, time });
    }
  }
  return { start: line[0]!, points };
}
const tracks = r.roads.lines.flatMap((line) => [path(line), path([...line].reverse())]);
export function sample(rate: 'rare' | 'normal' | 'often') {
  const save = defaultSave('旅人', 3);
  Object.assign(save.settings, { encounterRate: rate });
  const gaps: number[] = [],
    first: number[] = [];
  let seed = 77007,
    seconds = 0,
    total = 0;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let rep = 0; rep < 20; rep++)
    for (const { start, points } of tracks) {
      const w = new RoadWatch();
      w.arrive(start);
      let last = 0;
      for (const p of points) {
        const found = w.advance(p.at, p.ground, stops, save, foes, p.time * 1000, rand);
        if (found) {
          (last ? gaps : first).push(p.time - last);
          last = p.time;
          total++;
        }
      }
      seconds += points.at(-1)!.time;
    }
  gaps.sort((a, b) => a - b);
  const mean = (l: number[]) => l.reduce((s, x) => s + x, 0) / l.length;
  const quantile = (f: number) => gaps[Math.floor(f * gaps.length)]!;
  return {
    rate,
    total,
    每次影子秒: seconds / total,
    首次平均: mean(first),
    間隔平均: mean(gaps),
    中位數: quantile(0.5),
    前一成: quantile(0.1),
    後一成: quantile(0.9),
  };
}
if (import.meta.main) console.table((['rare', 'normal', 'often'] as const).map(sample));
