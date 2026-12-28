import { expect, test } from 'bun:test';
import { touched } from '../../../scripts/scope.ts';
import { files as maps } from '../../../src/content/maps/index.ts';
import { files as scripts } from '../../../src/content/quests/index.ts';
import { questSchema, zoneSchema } from '../../../src/content/schema.ts';
import { gatesOf, present, reachable, TILE } from '../../../src/engine/map.ts';
import { sites } from './clearance.ts';

const quests = scripts.map(q => questSchema.parse(q));
const towns = maps.map(file => {
  const zone = zoneSchema.parse(file);
  const extras = quests.filter(q => q.zone === zone.id).flatMap(q => q.adds ?? []).filter(o => !o.room);
  return { ...zone, objects: [...zone.objects, ...extras] };
});

test('全鎮預留支線場景，解謎前後從可走的地方看得到小景，門口、橋面、路面和巡邏線留空', () => {
  expect(towns.length).toBeGreaterThanOrEqual(27);
  for (const zone of towns.filter((z) => touched(z.id))) {
    const before = JSON.stringify(zone);
    const access = [false, true].map(solved => reachable(present(zone, solved)));
    const gates = gatesOf(zone, null);
    for (const [w, h] of [[24, 24], [40, 40], [24, 68], [68, 32], [68, 68]] as const) {
      const options = sites(zone, w, h);
      const spread: typeof options = [];
      let score = Infinity;
      for (const p of options) {
        const { x, y } = p;
        const fail = (why: string) => { throw new Error(zone.id + ' ' + x + ',' + y + ' ' + why); };
        if (p.score > score) fail('分數沒有依序排列');
        score = p.score;
        const l = x - w/2, r = x + w/2, t = y - h;
        const row = Math.floor(y / TILE), c = Math.floor(x / TILE);
        const tile = zone.rows[row]![c]!;
        if (!'.H#T'.includes(tile) || t < 0 || l < 0 || r > zone.rows[row]!.length*TILE) fail('超出可擺設的範圍');
        const view = tile === '.' ? row : row + 1;
        for (let i = Math.floor(l/TILE); i < Math.ceil(r/TILE); i++) {
          if (zone.rows[row]![i] !== tile || zone.rows[view]?.[i] === 'B') fail('跨出牆腳或占用橋面');
          if (!access.every(s => s.has(i + ',' + view))) fail('前方無法抵達');
          for (let j = Math.floor(t/TILE); j <= row; j++)
            if ('=B:'.includes(zone.rows[j]![i]!)) fail('遮住道路');
        }
        const covers = (a: number, b: number, dx: number, dy: number) =>
          l < a + dx && r > a - dx && t < b + dy && y > b - dy;
        if (gates.some(g => covers(g.x, g.y, 36, 36))) fail('擋住出入口');
        if (covers((zone.spawn[0]+.5)*TILE, (zone.spawn[1]+.5)*TILE, 48, 48)) fail('擋住出生點');
        for (const o of zone.objects) {
          if (o.kind === 'building') continue;
          const stops = [o.at, ...o.path ?? [], o.at];
          for (let j = 1; j < stops.length; j++) {
            const a = stops[j-1]!, b = stops[j]!;
            const n = 1 + Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1])*4);
            for (let k = 0; k < n; k++) {
              const u = (a[0]+.5+(b[0]-a[0])*k/n)*TILE, v = (a[1]+.5+(b[1]-a[1])*k/n)*TILE;
              if (covers(u, v, 20, 24)) fail('遮住 ' + o.id);
            }
          }
        }
        if (spread.every(q => Math.hypot(x-q.x,y-q.y) > 2*TILE)) spread.push(p);
      }
      // 大型擺設不必塞滿小鎮。一般尺寸至少有八處相隔兩格以上的選擇。
      expect(spread.length, zone.id + ' ' + w + '×' + h).toBeGreaterThanOrEqual(w <= 40 && h <= 40 ? 8 : 1);
    }
    expect(JSON.stringify(zone)).toBe(before);
  }
}, 30000);
