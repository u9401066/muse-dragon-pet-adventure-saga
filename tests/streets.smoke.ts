import { expect, test } from 'bun:test';
import { drawn, faceOf, hasArt, overgrown, sourcesOf } from '../assets/map/streets/catalog.ts';
import { cleared, streetKeys, streetOf } from '../assets/map/streets/index.ts';
import { sceneryKeys } from '../assets/map/millstone/scenery.ts';
import { readFileSync } from 'node:fs';
import { touched } from '../scripts/scope.ts';
import { arrange, detours, keepOf, written, yardKeep } from '../scripts/streets.ts';
import { dimensions } from '../scripts/webp.ts';
import { files as streetFiles } from '../src/content/maps/streets/index.ts';
import { files as mapFiles } from '../src/content/maps/index.ts';
import { streetSchema, zoneSchema } from '../src/content/schema.ts';
import { isBlocked, reachable, safePosition, TILE } from '../src/engine/map.ts';
import { about, before, cellsOf, COMPANIES, CROWD, doorsteps, faults, homesSeen, inside, inView, kindOf, mayBuild, peopleIn, PLANS, porchOf, settled, spareOf, touching, yardFaults, type Cell } from '../src/engine/streets.ts';
import { cut } from '../src/ui/world/board.ts';

const zones = new Map(mapFiles.map((f) => zoneSchema.parse(f)).map((z) => [z.id, z]));
const streets = streetFiles.map((f) => streetSchema.parse(f));

test('背景房屋不佔可走的格子、不擋門口與任何任務物件，相鄰的不重複', () => {
  // 排進規劃的每一個地區都要有街景，一個都不能少
  expect(streets.map((s) => s.zone).sort()).toEqual(Object.keys(PLANS).sort());
  for (const s of streets) {
    const zone = zones.get(s.zone)!;
    expect(faults(zone, s.houses, keepOf(zone))).toEqual([]);
    for (const h of s.houses) for (const [c, r] of cellsOf(h)) if (inside(zone, c, r)) expect(isBlocked(zone, c, r)).toBe(true);
    for (const [i, a] of s.houses.entries()) for (const b of s.houses.slice(i + 1)) if (touching(a, b)) expect(faceOf(a.art)).not.toBe(faceOf(b.art));
  }
});

test('間數照 docs/world-scale.md 與 docs/town-renewal.md 的表', () => {
  const count = Object.fromEntries(streets.map((s) => [s.zone, homesSeen(zones.get(s.zone)!, s.houses)]));
  expect(count).toEqual({
    millstone: 37, everlight: 60, 'everlight-market': 32, 'everlight-eastgate': 32, 'everlight-oldwall': 26, 'lamp-harbor-quay': 36, 'lamp-harbor-hill': 29,
    'three-lamps-harbor': 27, 'north-store': 40, greyford: 40, 'seven-wells': 35, 'crossroads-inn': 12, 'cloud-pasture': 15, 'east-post': 9, 'old-ferry': 19, 'late-pear': 16, 'parchment-mill': 17, 'sealed-library': 6, 'silent-granary': 9, 'turnback-reef': 18,
    'tide-tower': 12, 'road-tower': 8, 'book-tower': 9, 'scale-tower': 10, 'star-tower': 14, 'everlight-tower': 12, 'tower-square': 12,
    'east-bridge': 7, 'thunder-cliff': 6, 'pear-pass': 5, 'chime-watch': 6,
  });
  // 雲上牧場是七戶人家：看起來有人住的不可以超過七間，其他都是羊舍和柴草棚
  const pasture = zones.get('cloud-pasture')!, homes = (art: string) => !/\/(barn|ruin|empty)-/.test(art);
  expect(pasture.objects.filter((o) => o.kind === 'building' && o.id !== 'barn').length + streetOf('cloud-pasture').houses.filter((h) => homes(h.art)).length).toBe(7);
  // 從前有人的荒野只有空屋和破屋
  for (const id of ['east-bridge', 'thunder-cliff', 'pear-pass', 'chime-watch']) expect(streetOf(id).houses.filter((h) => homes(h.art))).toEqual([]);
  expect(streets.some((s) => s.zone === 'evening-bell')).toBe(false);
});

const stands = (id: string): Cell[] => [...reachable(zones.get(id)!)].map((k) => k.split(',').map(Number) as [number, number]);

test('一個手機畫面平均看得到的間數到達目標', () => {
  for (const [id, { each }] of Object.entries(PLANS)) if (each) expect(inView(zones.get(id)!, streetOf(id).houses, stands(id)).mean, id).toBeGreaterThanOrEqual(each);
  // 回頭礁南半張是退潮才走得到的礁石，不能蓋房子；只算村子那一半
  const reef = stands('turnback-reef').filter(([, r]) => r < 18);
  expect(inView(zones.get('turnback-reef')!, streetOf('turnback-reef').houses, reef).mean).toBeGreaterThanOrEqual(2);
});

test('蓋在草地上的房子留著走道，任務都走得到，也不會多繞遠路', () => {
  let yards = 0;
  for (const { zone: id, houses, lots = [] } of streets) {
    const zone = zones.get(id)!, bare = before(zone, lots), cut = new Set(lots.map((c) => c.join())), mine = houses.filter((h) => [...cellsOf(h)].some((c) => cut.has(c.join())));
    yards += mine.length;
    // 地圖和街景兩份資料要對得起來：記下的每一格都是擋路的 T，也都有房子
    expect(lots.filter(([c, r]) => zone.rows[r]?.[c] !== 'T')).toEqual([]);
    expect(lots.length).toBe(mine.flatMap((h) => [...cellsOf(h)]).filter((c) => cut.has(c.join())).length);
    if (!mine.length) continue;
    const free = reachable(bare);
    if (touched(id)) expect(yardFaults(bare, mine, houses, free, yardKeep(bare)), id).toEqual([]);
    expect(reachable(zone).size, id).toBe(free.size - lots.length);
    // 各種進度都量：支線擺出來的東西也會擋路，不可以多走超過一成，也不可以把草地圍起來
    if (touched(id)) expect(detours(bare, zone), id).toEqual([]);
  }
  expect(yards).toBeGreaterThan(20);
  // 兩條支線的東西同時擺著才會繞路的、把草地圍起來的，都要量得出來
  const mill = before(zones.get('parchment-mill')!, streetOf('parchment-mill').lots), house = [23, 24].flatMap((c) => [9, 10, 11].map((r): Cell => [c, r]));
  expect(detours(mill, settled(mill, house))).toEqual(['出口 31,12 → ox-pit：16 格變成 18']);
  expect(detours(mill, settled(mill, [[2, 22], [3, 23], [2, 24], [1, 23]]))).toContain('2,23 被圍住了，走不到');
});

test('舊存檔停在後來蓋了房子的格子上，會移到旁邊走得到的地方', () => {
  for (const { zone: id, lots = [] } of streets) {
    const zone = zones.get(id)!, here = reachable(zone);
    for (const [c, r] of lots) for (const [dx, dy] of [[0.5, 0.5], [0.1, 0.9], [0.9, 0.1]] as const) {
      const [x, y] = safePosition(zone, [(c + dx) * TILE, (r + dy) * TILE]);
      expect(here.has(`${Math.floor(x / TILE)},${Math.floor(y / TILE)}`), `${id} ${c},${r}`).toBe(true);
      expect(isBlocked(zone, Math.floor(x / TILE), Math.floor(y / TILE))).toBe(false);
      expect(Math.hypot(x / TILE - c - dx, y / TILE - r - dy), `${id} ${c},${r}`).toBeLessThan(2.6);
    }
  }
});

test('同一塊地在不同年級是兩張地圖，房子要一模一樣', () => {
  for (const [id, { twin }] of Object.entries(PLANS)) if (twin) expect(streets.find((s) => s.zone === id)!.houses).toEqual(streets.find((s) => s.zone === twin)!.houses);
});

test('雪地只用積雪的房子，還沒畫好的大圖留著空地', () => {
  for (const s of streets) {
    const zone = zones.get(s.zone)!, spare = spareOf(s.zone).map((c) => c.join());
    if (PLANS[s.zone]!.snow) {
      expect(s.houses.filter((h) => !h.art.endsWith('-snow'))).toEqual([]);
      // 穀倉不算住家；煙畫死在圖裡的石屋、有銅頂的觀星小屋，都不可以一整排蓋在街上
      const homes = sourcesOf(s.houses.filter((h) => kindOf(h.art).homes).map((h) => h.art));
      expect(homes.filter((k) => ['town-stores', 'town-cottage', 'town-dome'].includes(k))).toEqual([]);
    }
    expect(s.houses.filter((h) => [...cellsOf(h)].some((c) => spare.includes(c.join())))).toEqual([]);
    // 留的地不可以佔到走得到的格子，以後放上大圖才不會改變通行
    for (const [c, r] of spareOf(s.zone)) if (inside(zone, c, r)) expect(mayBuild(zone, c, r), `${s.zone} ${c},${r}`).toBe(true);
  }
});

test('七井看得出從前人多：空屋門前長了草，集中在一起；街上的人比別的鎮少', () => {
  const wells = streets.find((s) => s.zone === 'seven-wells')!, empty = wells.houses.filter((h) => h.art.includes('/empty-'));
  expect(empty.length).toBeGreaterThanOrEqual(8);
  // 每一間空屋附近都還有另一間
  for (const a of empty) expect(empty.some((b) => a !== b && Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) <= 8), a.at.join()).toBe(true);
  // 領水表寫著「南邊十二戶」：進鎮那條路兩旁要看得到有人住的房子，空屋都在西邊
  expect(wells.houses.filter((h) => h.at[1] > 26 && h.art.includes('/front-')).length).toBeGreaterThanOrEqual(4);
  expect(empty.every((h) => h.at[0] < 9)).toBe(true);
  expect(peopleIn(wells)).toBeLessThanOrEqual(8);
  for (const id of ['three-lamps-harbor', 'north-store']) expect(peopleIn(wells)).toBeLessThan(peopleIn(streets.find((s) => s.zone === id)!));
});

test('空屋門前都長了草，看得出很久沒有人住；雷痕崖的破屋和空屋都積著雪', () => {
  for (const s of streets) for (const { art } of s.houses) if (art.includes('/empty-') && !art.endsWith('-snow') && !(art in drawn && !art.startsWith('ridge/'))) expect(overgrown[art]?.some((p) => p.src === 'town-reed'), art).toBe(true);
  const cliff = streetOf('thunder-cliff').houses;
  expect(cliff.filter((h) => !h.art.endsWith('-snow'))).toEqual([]);
  // 〈守鈴老人抱鈴回家〉說守鈴老人的房子在坡下：比下山的西邊路口還要低
  expect(cliff.find((h) => h.art.includes('/empty-'))!.at[1]).toBeGreaterThan(zones.get('thunder-cliff')!.exits!.find((e) => e.dir === 'west')!.at[1]);
});

test('每個代號都有圖，進那張地圖以前就會載入', () => {
  for (const s of streets) {
    const codes = [...s.houses, ...s.groups].map((x) => x.art), keys = new Set(sceneryKeys(s.zone));
    expect(codes.filter((c) => !hasArt(c))).toEqual([]);
    expect(sourcesOf(codes).filter((k) => !keys.has(k))).toEqual([]);
    expect(sceneryKeys(s.zone).length).toBe(keys.size);
    // 房子底下和門前那一排不再長樹石，門才看得清楚
    const bare = cleared(zones.get(s.zone)!);
    for (const h of s.houses) for (const [c, r] of [...cellsOf(h), ...porchOf(h)]) if (inside(bare, c, r)) expect(bare.rows[r]![c]).not.toMatch(/[#T]/);
  }
  // 正式圖佔的格子要和規則層說的一樣，圖才不會蓋到別格
  for (const [code, d] of Object.entries(drawn)) {
    if (code.startsWith('common/')) { expect(Object.keys(COMPANIES)).toContain(code); expect([...d.tiles]).toEqual([2, 1]); }
    else expect([...d.tiles]).toEqual([...kindOf(code).size]);
    expect(dimensions(readFileSync(d.url))![0] * d.scale, code).toBe(d.tiles[0] * TILE);
  }
  // 沒開的地圖不多載
  expect(streetKeys('evening-bell')).toEqual([]);
});

test('路人不擋路、不佔任務位置，同一組只出現一次，早晚人數不同', () => {
  for (const s of streets) {
    const zone = zones.get(s.zone)!, keep = new Set(keepOf(zone).map((c) => c.join())), porch = new Set(s.houses.flatMap(porchOf).map((c) => c.join())), stood = new Set<string>(), steps = new Set(doorsteps(zone).map((c) => c.join()));
    expect(peopleIn(s)).toBeLessThanOrEqual(CROWD);
    expect(new Set(s.groups.map((g) => g.art)).size).toBe(s.groups.length);
    for (const { at: [c, r] } of s.groups) for (const x of [c, c + 1]) {
      expect(isBlocked(zone, x, r)).toBe(false);
      // 站在路邊或空地，路面留給人走
      expect(zone.rows[r]![x]).toMatch(/[.:]/);
      expect(keep.has(`${x},${r}`) || porch.has(`${x},${r}`)).toBe(false);
      stood.add(`${x},${r}`);
    }
    for (const f of s.folk) for (const [c, r] of [f.at, ...f.path]) {
      expect(isBlocked(zone, c, r)).toBe(false);
      expect(keep.has(`${c},${r}`) || stood.has(`${c},${r}`)).toBe(false);
      // 走得過門前，但是不停在那裡
      expect(porch.has(`${c},${r}`) || steps.has(`${c},${r}`), `${s.zone} ${c},${r}`).toBe(false);
    }
    const out = (hour: number, wet = false) => { const now = about(s, hour, wet); return { all: peopleIn({ folk: s.folk.filter((_, i) => now.folk[i]), groups: s.groups.filter((_, i) => now.groups[i]) }), stalls: s.groups.filter((g, i) => now.groups[i] && COMPANIES[g.art]!.open).length }; };
    const day = peopleIn(s) / 1.2;
    expect(out(17.5).all).toBe(peopleIn(s));
    expect(Math.abs(out(12).all - day)).toBeLessThanOrEqual(1.5);
    expect(Math.abs(out(7).all - day * 0.7)).toBeLessThanOrEqual(1.5);
    expect(Math.abs(out(22).all - day * 0.2)).toBeLessThanOrEqual(1.5);
    expect([out(22).stalls, out(12, true).stalls]).toEqual([0, 0]);
  }
  // 白掉的塔、沒醒的村子、沒有人住的地方，街上不可以多出人來
  for (const id of ['everlight-tower', 'tower-square', 'late-pear', 'greyford', 'silent-granary', 'old-ferry', 'sealed-library', 'turnback-reef', 'east-bridge', 'thunder-cliff', 'pear-pass', 'chime-watch']) expect(peopleIn(streets.find((s) => s.zone === id)!)).toBe(0);
});

test('每個地區都排得出來，結果每次相同，不蓋在水上、路上或出城的路旁', () => {
  const ids = Object.keys(PLANS).filter(touched);
  for (const id of ids) {
    const zone = zones.get(id)!, once = arrange(zone);
    // 有沒有用到亂數，每張地圖都一樣：重排一張就看得出來，不必每張排兩次
    if (id === ids[0]) expect(written(arrange(zone))).toBe(written(once));
    expect(streetSchema.parse(JSON.parse(written(once)))).toEqual(once);
    expect(faults(zone, once.houses, keepOf(zone))).toEqual([]);
    expect([...once.houses, ...once.groups].filter((h) => !hasArt(h.art))).toEqual([]);
    // 重排一次，草地要還原成同樣的格子
    expect(once.lots ?? []).toEqual(streetOf(id).lots ?? []);
    const goal = PLANS[id]!.goal;
    if (goal) expect(homesSeen(zone, once.houses)).toBe(goal);
  }
  const harbour = zones.get('three-lamps-harbor')!;
  for (let r = 0; r < harbour.rows.length; r++) for (let c = 0; c < harbour.rows[0]!.length; c++) if (harbour.rows[r]![c] === '~') expect(mayBuild(harbour, c, r)).toBe(false);
}, 120_000);

test('地面切塊蓋滿整張，相鄰兩塊只重疊幾個像素', () => {
  for (const [cols, rows, cell] of [[26, 38, 96], [44, 54, 85], [10, 10, 96]] as const) {
    const parts = cut(cols, rows, cell), area = parts.reduce((n, p) => n + p.w * p.h, 0);
    expect(area / (cols * rows * cell * cell)).toBeLessThan(1.01);
    for (let y = 0; y < rows * cell; y += 31) for (let x = 0; x < cols * cell; x += 31) if (!parts.some((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h)) throw new Error(`${x},${y} 沒有地面`);
  }
});
