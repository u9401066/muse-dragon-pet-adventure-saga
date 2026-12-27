/** Smoke：地區地圖走得通、每個物件都碰得到、劇情與對手接得上 */
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { foeFileSchema, kingdomSchema, storyChapterSchema, terrainSchema, zoneSchema } from '../src/content/schema.ts';
import { isTooHard, speedBonus, timeLimit } from '../src/engine/foe.ts';
import { atGate, bearing, doorstep, gatesOf, isBlocked, latLon, objectsOf, paceAt, present, reachable, roomZone, standTiles, step, TILE } from '../src/engine/map.ts';

const json = (path: string): unknown => JSON.parse(readFileSync(path, 'utf-8'));
const { foes } = foeFileSchema.parse(json('src/content/foes.json'));

for (const file of readdirSync('src/content/maps').filter((f) => f.endsWith('.json') && !f.startsWith('kingdom'))) {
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
      expect([k.center.name, k.finale.name, ...(k.later ?? []).map((p) => p.name), ...k.villages.map((v) => v.name), ...k.regions.flatMap((r) => r.stops.map((s) => s.name))]).toContain(zone.ward ? zoneSchema.parse(json(`src/content/maps/${zone.ward}.json`)).name : zone.name); // 城區畫在主城那一點上
    });

    test('每個房間走得進也走得出，裡面的東西都碰得到', () => {
      const seen = reachable(zone), town = gatesOf(zone, null);
      for (const room of zone.rooms ?? []) {
        const [c, r] = doorstep(zone, room.id), owner = zone.objects.find((o) => o.door?.to === room.id)!, [dc, dr] = owner.door!.at;
        // 門在建築最下排，門外的格子站得住、走得到，而且在那裡會出現進門按鈕
        expect([room.id, dc >= owner.at[0] && dc < owner.at[0] + owner.size![0], dr]).toEqual([room.id, true, owner.at[1] + owner.size![1] - 1]);
        expect([room.id, seen.has(`${c},${r}`)]).toEqual([room.id, true]);
        expect(town.some((g) => g.id === room.id && atGate(g, (c + 0.5) * TILE, (r + 0.5) * TILE))).toBe(true);
        const inner = roomZone(zone, room.id), way = reachable(inner), [out] = gatesOf(zone, room.id);
        expect([room.id, way.has(room.door.join(','))]).toEqual([room.id, true]);
        for (const o of inner.objects) expect([o.id, standTiles(o).some(([a, b]) => way.has(`${a},${b}`))]).toEqual([o.id, true]);
        // 一進門不會立刻又被送出去；往下走就到得了門口
        let p = { x: (room.spawn[0] + 0.5) * TILE, y: (room.spawn[1] + 0.5) * TILE };
        expect(atGate(out!, p.x, p.y)).toBe(false);
        for (let i = 0; i < 40; i++) p = step(inner, p.x, p.y, 0, 4);
        expect([room.id, atGate(out!, p.x, p.y) && p.y > out!.y + 6]).toEqual([room.id, true]);
      }
    });

    test('邊緣出口走得到，起點不會碰到出口', () => {
      const seen = reachable(zone);
      for (const g of gatesOf(zone, null).filter((e) => e.edge)) {
        const e = zone.exits![Number(g.id.split('-')[1])]!, [dx, dy] = { north: [0, -4], south: [0, 4], west: [-4, 0], east: [4, 0] }[e.dir] as [number, number];
        expect([e.label, seen.has(e.at.join(','))]).toEqual([e.label, true]);
        let p = { x: (e.at[0] + 0.5) * TILE, y: (e.at[1] + 0.5) * TILE };
        for (let i = 0; i < 30; i++) p = step(zone, p.x, p.y, dx, dy);
        expect([e.label, atGate(g, p.x, p.y)]).toEqual([e.label, true]);
        expect(atGate(g, (zone.spawn[0] + 0.5) * TILE, (zone.spawn[1] + 0.5) * TILE)).toBe(false);
      }
    });

    test('鎮民走動的每一段路都暢通，結局前後都一樣', () => {
      for (const solved of [false, true]) {
        const now = present(zone, solved), seen = reachable(now);
        for (const o of objectsOf(now)) {
          if (!o.path) continue;
          const stops = [o.at, ...o.path, o.at];
          for (const [i, to] of stops.entries()) {
            expect([o.id, to, seen.has(to.join(','))]).toEqual([o.id, to, true]);
            if (i === 0) continue;
            const from = stops[i - 1]!;
            let p = { x: (from[0] + 0.5) * TILE, y: (from[1] + 0.5) * TILE };
            const goal = { x: (to[0] + 0.5) * TILE, y: (to[1] + 0.5) * TILE };
            for (let n = 0; n < 900 && Math.hypot(goal.x - p.x, goal.y - p.y) > 2; n++) { const d = Math.hypot(goal.x - p.x, goal.y - p.y); p = step(now, p.x, p.y, ((goal.x - p.x) / d) * 1.5, ((goal.y - p.y) / d) * 1.5); }
            expect([o.id, to, Math.hypot(goal.x - p.x, goal.y - p.y) < 3]).toEqual([o.id, to, true]);
          }
        }
      }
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
    expect(timeLimit(1, 30, 3, 'standard', true)).toBe(45);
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

test('每個走得進去的城鎮都有一座路砧，也都買得到補給', () => {
  const zones = readdirSync('src/content/maps').filter((f) => f.endsWith('.json') && !f.startsWith('kingdom')).map((f) => zoneSchema.parse(JSON.parse(readFileSync(`src/content/maps/${f}`, 'utf-8'))));
  expect(zones.length).toBeGreaterThan(5);
  for (const z of zones) {
    const all = [...z.objects, ...(z.rooms ?? []).flatMap((r) => r.objects)];
    expect([z.name, z.objects.filter((o) => o.forge).length, all.some((o) => o.shop)]).toEqual([z.name, 1, true]);
  }
});

test('每張地圖的名字都不一樣，不然從大地圖會走錯地方', () => {
  const names = readdirSync('src/content/maps').filter((f) => f.endsWith('.json') && !f.startsWith('kingdom')).map((f) => (JSON.parse(readFileSync(`src/content/maps/${f}`, 'utf-8')) as { name: string }).name);
  expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
});
