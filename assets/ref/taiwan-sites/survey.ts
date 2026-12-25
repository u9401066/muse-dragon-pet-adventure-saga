/** 規劃圖專用，依遊戲已登錄的故事和地區取樣，完全不讀王國總圖的舊座標。 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sites from './sites.ts';
import { kingdom, talesOn, zoneNamed } from '../../../src/ui/content.ts';
import { roadId, stationX } from '../../../src/ui/road/walk.ts';
import { branches, roadY, SPEED, WIDTH } from '../../maps/expedition/route.ts';
import { crossings } from '../../maps/expedition/terrain.ts';

const round = (n: number) => Math.round(n * 100) / 100;
export function anchor(regionIndex: number, x: number, offset: number) {
  return {
    region: kingdom.regions[regionIndex]!.id, regionIndex, road: roadId(regionIndex),
    at: [x, round(roadY(regionIndex, x) + offset)] as [number, number],
    offset: round(offset), seconds: round(x / SPEED),
  };
}

export function survey() {
  return kingdom.regions.flatMap((region, r) => {
    const tales = talesOn(region.id);
    const stations = region.stops.map((s, i) => ({
      id: roadId(r) + '#' + i, kind: 'station', name: s.name, grade: s.grade,
      zone: zoneNamed(s.name)?.id ?? null, ...anchor(r, stationX(i), 0),
    }));
    const forks = branches(r).map(({x, y}, i) => {
      const story = tales[i];
      if (!story || story.stop !== i + 1) throw Error(region.name + '缺少第' + (i + 1) + '則長路故事');
      const offset = y - roadY(r, x);
      return {
        id: story.id, kind: 'fork', name: story.title, grade: story.grade, stop: story.stop,
        ...anchor(r, x, offset), detourSeconds: round(2 * Math.abs(offset) / SPEED),
      };
    });
    const points = [...stations, ...forks].sort((a, b) => a.at[0] - b.at[0]);
    return points.map((point, i) => ({
      ...point, gapSeconds: round((point.at[0] - (points[i-1]?.at[0] ?? 0)) / SPEED),
    }));
  });
}

export const bridges = () => kingdom.regions.map((_, r) => crossings(r, 0, WIDTH).map(round));

if (import.meta.main) {
  const dir = process.argv[2];
  if (!dir) throw Error('請指定規劃資料輸出目錄，例如 /tmp/long-road');
  await mkdir(dir, {recursive: true});
  for (const [name, data] of Object.entries({sites, existing: survey(), bridges: bridges()})) {
    await Bun.write(join(dir, name + '.json'), JSON.stringify(data, null, 2) + '\n');
  }
}
