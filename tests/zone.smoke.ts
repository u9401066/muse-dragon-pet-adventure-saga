/** Smoke：地區地圖走得通、每個物件都碰得到、劇情與對手接得上 */
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { foeFileSchema, kingdomSchema, storyChapterSchema, terrainSchema, zoneSchema } from '../src/content/schema.ts';
import { isTooHard, speedBonus, timeLimit } from '../src/engine/foe.ts';
import { bearing, isBlocked, latLon, paceAt, reachable, standTiles, step, TILE } from '../src/engine/map.ts';

const json = (path: string): unknown => JSON.parse(readFileSync(path, 'utf-8'));
const { foes } = foeFileSchema.parse(json('src/content/foes.json'));

for (const file of readdirSync('src/content/maps').filter((f) => !f.startsWith('kingdom'))) {
  describe(`smoke：${file}`, () => {
    const zone = zoneSchema.parse(json(`src/content/maps/${file}`));
    const story = storyChapterSchema.parse(json(`src/content/story/${zone.story}.json`));

    test('每個物件都走得到旁邊', () => {
      const seen = reachable(zone);
      expect(seen.size).toBeGreaterThan(20);
      for (const o of zone.objects) {
        expect([o.id, standTiles(o).some(([c, r]) => seen.has(`${c},${r}`))]).toEqual([o.id, true]);
      }
    });

    test('劇本節點與對手都存在', () => {
      for (const b of zone.beats) {
        expect(story.nodes[b.at]).toBeDefined();
        if (b.until) expect(story.nodes[b.until]).toBeDefined();
      }
      const wanted = [
        ...zone.objects.flatMap((o) => (o.foe ? [o.foe] : [])),
        ...Object.values(story.nodes).flatMap((n) => (n.type === 'battle' ? [n.foe] : [])),
      ];
      for (const id of wanted) expect(foes.map((f) => f.id)).toContain(id);
    });

    test('地區名稱與大地圖一致', () => {
      const k = kingdomSchema.parse(json('src/content/maps/kingdom.json'));
      expect(k.regions.flatMap((r) => r.stops.map((s) => s.name))).toContain(zone.name);
    });

    test('走不進牆裡', () => {
      let p = { x: (zone.spawn[0] + 0.5) * TILE, y: (zone.spawn[1] + 0.5) * TILE };
      for (let i = 0; i < 2000; i++) p = step(zone, p.x, p.y, 7, i % 2 ? 5 : -5);
      expect(isBlocked(zone, Math.floor(p.x / TILE), Math.floor(p.y / TILE))).toBe(false);
    });
  });
}

describe('edge：限時與難度', () => {
  test('不限時、時間歸零、超時都不會算出奇怪的加成', () => {
    expect(timeLimit(1, 30, 3)).toBe(30);
    expect(timeLimit(1, 30, 3, 'relaxed')).toBe(45);
    expect(timeLimit(3, 0, 7, 'off')).toBeNull();
    expect(speedBonus(-5, 30)).toBe(0);
    expect(speedBonus(99, 30)).toBe(0.5);
    expect(isTooHard(5, 3)).toBe(true);
    expect(isTooHard(3, 3)).toBe(false);
  });
});

describe('smoke：王國全圖可以走', () => {
  const k = kingdomSchema.parse(json('src/content/maps/kingdom.json'));
  const g = terrainSchema.parse(json('src/content/maps/kingdom-terrain.json'));

  test('從長明城出發，除了灰渡以外每個地點都到得了', () => {
    const seen = new Set<string>();
    const queue: [number, number][] = [[k.center.at[0], k.center.at[1]]];
    while (queue.length > 0) {
      const [x, y] = queue.pop()!;
      const key = `${Math.floor(x / g.cell)},${Math.floor(y / g.cell)}`;
      if (seen.has(key) || !paceAt(g, x, y)) continue;
      seen.add(key);
      queue.push([x + g.cell, y], [x - g.cell, y], [x, y + g.cell], [x, y - g.cell]);
    }
    const near = ([x, y]: [number, number]) => seen.has(`${Math.floor(x / g.cell)},${Math.floor(y / g.cell)}`);
    for (const p of [k.practice, ...k.villages, ...k.regions.flatMap((r) => r.stops)]) expect([p.name, near(p.at)]).toEqual([p.name, true]);
    expect(near(k.finale.at)).toBe(false);
  });

  test('方位、距離與經緯度算得對', () => {
    expect(bearing(k.geo, [0, 0], [400, 0])).toEqual({ km: 100, dir: '東' });
    expect(bearing(k.geo, [0, 0], [0, -200])).toEqual({ km: 50, dir: '北' });
    expect(latLon(k, k.center.at)).toEqual({ lat: 42, lon: 0 });
  });
});
