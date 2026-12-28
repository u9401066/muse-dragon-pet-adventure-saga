/** 王國的行走世界（docs/world-map.md）：腳程、可達性、小站與舊存檔換算 */
import { describe, expect, test } from 'bun:test';
import '../src/ui/packs-all.ts';
import { existsSync } from 'node:fs';
import { Boarding, seaStops } from '../src/engine/ferry.ts';
import { paceOf, SCALE, STROLL, length } from '../src/engine/realm.ts';
import type { Zone } from '../src/content/schema.ts';
import { defaultSave } from '../src/save/types.ts';
import { aimsOf, boardOf } from '../src/ui/aims.ts';
import { pilesOf, sagaOf } from '../src/ui/events.ts';
import { FAR, homeZone, inMist, kingdom, mistOf, places, quests, zones } from '../src/ui/content.ts';
import { placeOf, realm, roadsAt, stations, taleAt } from '../src/ui/realm.ts';
import { roadFile } from '../src/ui/road/art.ts';
import { LAND_ART } from '../src/ui/world/land-art.ts';

const r = realm(), can = (x: number, y: number) => paceOf(r.ground(x, y)) > 0;
/** 沿大道走完要幾分鐘 */
const minutes = (units: number, pace = paceOf('=')) => (units * SCALE) / (STROLL * pace) / 60;

describe('腳程與可達性', () => {
  test('每個大區從這頭走到那頭約五分鐘', () => {
    r.ways.forEach((w, i) => { const m = minutes(w.total, i === 4 ? paceOf('b') : undefined); expect(m, kingdom.regions[i]!.name).toBeGreaterThan(3.8); expect(m).toBeLessThan(6.2); });
  });
  test('大道與航線每一步都走得過去', () => { for (const l of r.roads.lines) for (const p of l) if (r.fade(p[0], p[1]) < 0.5) expect(can(p[0], p[1]), `${p}`).toBe(true); });
  test('地點、小站與五十個故事都能沿路走到', () => {
    const home = kingdom.center.at;
    for (const p of [...places.filter((q) => q.name !== '長明城').map((q) => q.at), ...r.stations.map((s) => s.at), ...r.spots.map((s) => s.at)]) {
      const way = r.route(home, p); expect(way.length, `${p}`).toBeGreaterThan(2);
      const end = way.at(-1)!; expect(Math.hypot(end[0] - p[0]!, end[1] - p[1]!)).toBeLessThan(3);
    }
  });
  test('一步步推搖桿，走不進水裡、山裡和白蝕', () => {
    let [x, y] = kingdom.center.at as readonly [number, number] as [number, number];
    for (let i = 0; i < 4000; i++) { const a = i / 90, p = r.step(x, y, Math.cos(a) * 0.4, Math.sin(a * 1.7) * 0.4); expect(can(p.x, p.y)).toBe(true); x = p.x; y = p.y; }
  });
  test('舊存檔停在水裡或山裡，會挪到能站的地方', () => { for (const at of [[60, 60], [300, 1060], [700, 520], [1000, 1010]] as const) { const p = r.settle(at[0], at[1]); expect(can(p[0], p[1]), `${at}`).toBe(true); } });
  test('讀檔以後不會困在走不出去的地方：全圖每 4 單位取一點，挪好位置都走得回長明城', () => {
    // 海上的小島和群山裡的凹地，0.7.0 就走不進去，也不會有人在那裡存檔
    const never = [[94, 1274, 150, 1326], [398, 1438, 442, 1474], [758, 1394, 822, 1438], [282, 462, 298, 478], [310, 394, 370, 418], [314, 442, 326, 450], [350, 474, 358, 486], [402, 362, 418, 370], [710, 282, 718, 286], [754, 314, 758, 318]];
    const [W, H] = kingdom.size as [number, number], [hx, hy] = kingdom.center.at as [number, number], was = r.mistStep;
    try {
      r.retreat(4);
      const home = new Uint8Array(W * H), next = [hx + hy * W]; home[next[0]!] = 1;
      while (next.length) { const i = next.pop()!, x = i % W, y = (i - x) / W; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const u = x + a, v = y + b, k = u + v * W; if (u < 0 || v < 0 || u >= W || v >= H || home[k]) continue; home[k] = can(u, v) ? 1 : 2; if (home[k] === 1) next.push(k); } }
      const back = (x: number, y: number) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (home[Math.round(x) + a + (Math.round(y) + b) * W] === 1) return true; return false; };
      const lost: string[] = [];
      for (let x = 2; x < W; x += 4) for (let y = 2; y < H; y += 4) {
        if (!r.isLand(x, y) || never.some(([a, b, c, d]) => x > a! - 3 && x < c! + 3 && y > b! - 3 && y < d! + 3)) continue;
        const p = r.settle(x, y); if (!back(p[0], p[1])) lost.push(`${x},${y}→${p}`);
      }
      expect(lost).toEqual([]);
      // 灰渡東邊那一塊回到城門，從城門走得回長明城；在城這一岸的不動
      for (const at of [[1010, 1005], [1033, 1021], [1062, 1030]] as const) expect(r.settle(at[0], at[1])).toEqual([1000, 1010]);
      expect(r.route([1000, 1010], [hx, hy]).length).toBeGreaterThan(20);
      expect(r.settle(990, 1000)).toEqual([990, 1000]);
      // 白霧還蓋著灰渡的時候也不會留在那裡
      const [x, y] = r.retreat(2).settle(1069, 1035); expect([can(x, y), Math.hypot(x - 1069, y - 1035) > 60]).toEqual([true, true]);
    } finally { r.retreat(was); }
  }, 20_000);
});

describe('小站', () => {
  test('三十站，代號不重複，彼此與故事、城鎮都隔開', () => {
    expect(stations).toHaveLength(30); expect(new Set(stations.map((s) => s.id)).size).toBe(30);
    const names = places.map((p) => p.name);
    for (const s of r.stations) {
      expect(names).not.toContain(s.name); expect([...kingdom.regions.map((q) => q.id), 'crown']).toContain(s.region);
      for (const o of r.stations) if (o !== s) expect(Math.hypot(o.at[0] - s.at[0], o.at[1] - s.at[1]), `${s.name}與${o.name}`).toBeGreaterThan(20);
      for (const o of r.spots) expect(Math.hypot(o.at[0] - s.at[0], o.at[1] - s.at[1]), `${s.name}與故事`).toBeGreaterThan(9);
      for (const o of r.stops) expect(Math.hypot(o.at[0] - s.at[0], o.at[1] - s.at[1]), `${s.name}與${o.name}`).toBeGreaterThan(20);
      if (s.isle) expect(r.isLand(...s.isle), s.name).toBe(true);
    }
  });
});

describe('故事與舊存檔', () => {
  test('五十個路口都有故事', () => { for (const s of r.spots) expect(taleAt(s), `${s.region}/${s.fork}`).toBeDefined(); });
  test('停在長路上的存檔，換到同一區的大道上', () => {
    kingdom.regions.forEach((q, i) => { for (const x of [0, 6000, 19800]) { const p = placeOf({ zone: `road/${q.id}`, at: [x, 30] })!; expect(can(...p), q.name).toBe(true); expect(r.progress(i, ...p), q.name).not.toBeNull(); } });
    expect(placeOf({ zone: 'millstone', at: [1, 1] })).toBeNull();
  });
  test('走過的大道只會增加，回頭不會變少', () => {
    const far = r.ways[0]!.pts.at(-4)!, back = r.ways[0]!.pts[20]!, one = roadsAt(far, {})!, two = roadsAt(back, { [one.region]: { x: one.x, off: 0, max: one.max, depths: one.depths } })!;
    expect(one.region).toBe('silver-ridge'); expect(two.max).toBe(one.max); expect(two.x).toBeLessThan(one.x);
    const s = r.spots[12]!, got = roadsAt(s.at, {})!; expect(got.region).toBe('whisperwood'); expect(got.depths[s.fork]).toBeGreaterThan(0);
  });
  test('地面與樹石的圖都在', () => { for (const k of LAND_ART) expect(existsSync(roadFile(k)), k).toBe(true); });
  test('海岸大道連得回來', () => { expect(length(r.roads.lines[r.shore]!)).toBeGreaterThan(300); });
});

test('smoke：白霧一步一步退，露出來的城鎮都有路走得到；路邊故事的位置不跟著變', () => {
  const r = realm(), spots = JSON.stringify(r.spots), from = kingdom.center.at as [number, number];
  const seen = [0, 1, 2, 3, 4].map((step) => {
    r.retreat(step);
    for (const f of FAR.filter((e) => e.step <= step)) {
      const way = r.route(from, f.at as [number, number]), end = way.at(-1)!;
      expect(Math.hypot(end[0] - f.at[0], end[1] - f.at[1]), f.name).toBeLessThan(2);
      for (const [x, y] of way) expect('?~^', `${f.name} ${x},${y}`).not.toContain(r.ground(x, y));
    }
    return r.stops.filter((s) => FAR.some((f) => f.name === s.name)).length;
  });
  expect(seen).toEqual([0, 1, 2, 3, 3]);
  expect(JSON.stringify(r.spots)).toBe(spots);
  expect(r.retreat(0).ground(...(FAR[2]!.at as [number, number]))).toBe('?');
});

test('edge：白霧跟著國一的故事走，沒讀到以前不洩漏地名', () => {
  const p = (flags: string[], ...done: string[]) => ({ ...defaultSave().progress, flags, story: Object.fromEntries(done.map((id) => [id, { beat: 9, at: null, ending: 'e', turns: [] }])) });
  expect(mistOf(p([]))).toBe(0);
  expect(mistOf(p(['volume-7']))).toBe(1);
  expect(mistOf(p(['volume-7'], 'm7-count-yourselves'))).toBe(2);
  expect(mistOf(p(['volume-7'], 'm7-count-yourselves', 'm7-read-the-road'))).toBe(3);
  expect(mistOf(p(['volume-7'], 'm7-read-the-road', 'ch-g7-wind-from-east'))).toBe(1);
  expect(mistOf(p(['volume-7'], 'm7-read-the-road', 'ch-g7-wind-from-east', 'm7-close-from-outside'))).toBe(4);
  expect(inMist({ name: '灰渡' } as Zone, p([]))).toBe(true);
  expect(inMist({ name: '石磨鎮' } as Zone, p([]))).toBe(false);
});

test('edge：把往東的路念出來以前，地圖、下一站和手札都不會先說出灰渡', async () => {
  const last = 'm7-read-the-road', acts = [...zones.map((z) => z.story), ...quests.filter((q) => q.thread === 'main').map((q) => q.questId)];
  // 三年級到國一上學期，每一卷都走到底，只差那一幕；國一下接在它後面，走不到
  const save = defaultSave();
  save.player.grade = 7;
  save.progress.flags = ['volume-3', 'volume-4', 'volume-5', 'volume-6', 'volume-7', ...[3, 4, 5, 6].flatMap((g) => ['one', 'two', 'three'].map((n) => `part-${n}-read-${g}`))];
  const early = [...zones.filter((z) => z.grade < 7 || ['pear-pass', 'late-pear'].includes(z.id)).map((z) => z.story), ...quests.filter((q) => q.thread === 'main' && q.questId !== last && (/^m[3-6]-/.test(q.questId) || ['pear-pass', 'late-pear'].includes(q.zone))).map((q) => q.questId)];
  expect(acts).toContain(last);
  for (const n of [...Array.from({ length: Math.ceil(early.length / 12) }, (_, i) => i * 12), early.length - 1, early.length]) {
    save.progress.story = Object.fromEntries(early.slice(0, n).map((id) => [id, { beat: 9, at: null, ending: 'e', turns: [] }]));
    const p = save.progress, step = mistOf(p), aims = aimsOf(save, homeZone), board = boardOf(save, homeZone.id);
    const shown = [...realm().retreat(step).stops.map((s) => s.name), ...FAR.filter((f) => f.step <= step).map((f) => f.name), ...zones.filter((z) => !inMist(z, p)).map((z) => z.name), aims.onward, ...sagaOf(save).stops.map((s) => s.name), ...pilesOf(save).map((z) => z.name)];
    expect(shown.join('／'), `走了 ${n} 幕`).not.toContain('灰渡');
  }
  save.progress.story[last] = { beat: 9, at: null, ending: 'e', turns: [] };
  expect(realm().retreat(mistOf(save.progress)).stops.map((s) => s.name)).toContain('灰渡');
  realm().retreat(0);
  // 隨機出的題目不看進度，所以題庫裡一個字也不能寫
  for (const f of new Bun.Glob('*gen*.ts').scanSync('src/engine')) expect(await Bun.file(`src/engine/${f}`).text(), f).not.toContain('灰渡');
}, 20_000);

test('兩岸手動出海先停下，拒絕後能退回，選搭船才離岸，海上讀檔可直接靠岸', () => {
  const piers = seaStops(r);
  expect(piers.map(p => p.destination)).toEqual(['晚鐘號', '回頭礁']);
  for (const pier of piers) {
    const trip = new Boarding(), x = pier.x / SCALE, y = pier.y / SCALE;
    const dx = .04 * Math.cos(pier.angle), dy = .04 * Math.sin(pier.angle);
    const move = (forward: number) => r.step(x, y, dx * forward, dy * forward);
    const next = move(1), offer = trip.step(r, x, y, next, true);
    expect(next).toEqual({ x, y });
    expect(offer?.guided).toBe(false);
    expect(offer?.destination).toBe(pier.destination);
    offer!.choose(false);
    const held = move(1);
    expect(trip.step(r, x, y, held, true)).toBeUndefined();
    expect(held).toEqual({ x, y });
    const back = move(-1);
    expect(trip.step(r, x, y, back, true)).toBeUndefined();
    expect(back).not.toEqual({ x, y });
    trip.step(r, x, y, move(0), false);
    trip.step(r, x, y, move(1), true)!.choose(true);
    const sailing = move(0);
    trip.step(r, x, y, sailing, false);
    expect(r.ground(sailing.x, sailing.y)).toBe('b');
    const [a, b] = r.settle(sailing.x, sailing.y), landing = r.step(a, b, -dx, -dy);
    expect(new Boarding().step(r, a, b, landing, true)).toBeUndefined();
    expect(r.isLand(landing.x, landing.y)).toBe(true);
  }
});

test('沿路走往返三燈港與潮塔，每趟只問一次，確認後能走完航線', () => {
  const town = kingdom.regions[4]!.stops, port = town[0]!, tower = town[3]!;
  for (const [from, to] of [[port, tower], [tower, port]] as const) {
    const trip = new Boarding(), prompts: string[] = [];
    let [x, y] = from.at;
    for (const [a, b] of r.route(from.at, to.at)) {
      for (let i = 0; i < 40 && Math.hypot(a - x, b - y) > .15; i++) {
        const d = Math.hypot(a - x, b - y), next = r.step(x, y, .07 * (a - x) / d, .07 * (b - y) / d);
        const offer = trip.step(r, x, y, next, false, to.at);
        if (offer) {
          expect(offer.guided).toBe(true);
          expect(next).toEqual({ x, y });
          prompts.push(offer.destination);
          offer.choose(true);
        }
        ({ x, y } = next);
      }
    }
    expect(prompts).toEqual([to.name]);
    expect(Math.hypot(x - to.at[0], y - to.at[1])).toBeLessThan(2);
  }
});

test('沿路走要去的地方不在海灣裡，碼頭問的是這條路真正會靠的港', () => {
  const tower = kingdom.regions[4]!.stops[3]!, port = kingdom.regions[4]!.stops[0]!, road = kingdom.regions.flatMap((q) => q.stops).find((s) => s.name === '路塔')!;
  const trip = new Boarding(), prompts: string[] = [], path = r.route(tower.at, road.at);
  let [x, y] = tower.at;
  path.forEach(([a, b], n) => {
    for (let i = 0; i < 40 && !prompts.length && Math.hypot(a - x, b - y) > .15; i++) {
      const d = Math.hypot(a - x, b - y), next = r.step(x, y, .07 * (a - x) / d, .07 * (b - y) / d);
      const offer = trip.step(r, x, y, next, false, path.at(-1), path.slice(n));
      if (offer) prompts.push(offer.destination);
      ({ x, y } = next);
    }
  });
  expect(prompts).toEqual([port.name]);
});

test('碼頭外的淺灘不能直接開船，島上仍可回航', () => {
  const world = realm().retreat(4);
  const prompts:string[] = [];
  const trip = new Boarding(s=>prompts.push(s));
  const pier = seaStops(world)[0]!;
  const x=pier.x/SCALE + 3, y=pier.y/SCALE;
  let sy=y-10;
  while (sy<y+10 && world.isLand(x,sy+.04)) sy+=.04;
  expect(world.isLand(x,sy)).toBe(true);
  const next={x,y:sy+.04};
  expect(world.ground(next.x,next.y)).toBe('b');
  expect(trip.step(world,x,sy,next,true)).toBeUndefined();
  expect(next).toEqual({x,y:sy});
  expect(prompts[0]).toContain('碼頭');
  for (const station of world.stations.filter(s=>s.isle)) {
    const [ix,iy]=station.isle!;
    let shore=iy;
    while (shore<iy+9 && world.isLand(ix,shore+.04))shore+=.04;
    const sea={x:ix,y:shore+.04};
    expect(world.ground(sea.x,sea.y)).toBe('b');
    expect(new Boarding().step(world,ix,shore,sea,true)?.destination).toBe('三燈灣主航線');
  }
});
