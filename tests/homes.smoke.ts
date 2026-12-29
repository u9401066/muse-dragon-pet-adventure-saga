/** 住下來的失名者在哪裡：全圖的小圖、圖鑑的那一句，和帶路走過去（src/ui/homes.ts、engine/foot.ts） */
import { expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { wayfinding, wayfoot, wayHint } from '../src/engine/foot.ts';
import { HAUNT_IDS } from '../src/engine/roam/habitat.ts';
import { diceOf, TUNE } from '../src/engine/roam/index.ts';
import { Shuns } from '../src/engine/roam/land.ts';
import { Nests } from '../src/engine/roam/nests.ts';
import { spread, whereabouts } from '../src/engine/roam/whereabouts.ts';
import { walk } from '../src/engine/kingdom-walk.ts';
import { paceOf, SCALE, STROLL, type Pt } from '../src/engine/realm.ts';
import { TownPaths } from '../src/engine/walls.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { kingdom, stopNamed, zones } from '../src/ui/content.ts';
import { FoeHome, FoeHomes } from '../src/ui/FoeHome.tsx';
import { lodges } from '../src/ui/homes.ts';
import '../src/ui/packs-all.ts';
import { realm } from '../src/ui/realm.ts';
import { countryOf } from '../src/ui/roaming.ts';

const { hypot, max } = Math, MILL = stopNamed('石磨鎮').at;
/** 住在石磨鎮西邊、站得住的一塊地 */
const west: [number, number] = [MILL[0] - 14, MILL[1]];
const book = (settled: SaveData['progress']['settled'], more: Partial<SaveData['progress']> = {}) => { const d = defaultSave('小測', 3, new Date('2026-12-28T04:00:00Z')); d.progress.story[zones.find((z) => z.name === '石磨鎮')!.story] = { beat: 0, at: null, ending: null, turns: [] }; Object.assign(d.progress, { settled }, more); return d; };
const at = (p: [number, number], wet = false) => ({ at: p, on: '2026-12-28', wet });

test('沒有住下來就什麼都不寫；住下來的說在哪座鎮的哪一邊，不寫幾分之幾', () => {
  expect(lodges(book({}))).toEqual([]);
  expect(renderToStaticMarkup(h(FoeHome, { id: 'stone-ox', progress: book({}).progress }))).toBe('');
  const { progress } = book({ 'stone-ox': at(west), '不認得的': at(west) }), [ox, ...rest] = lodges({ progress });
  expect(rest).toEqual([]); expect(ox!.where).toMatch(/^石磨鎮西邊的\S+$/);
  const page = renderToStaticMarkup(h(FoeHome, { id: 'stone-ox', progress, onSeek: () => {} }));
  expect(page).toContain(`牠住在${ox!.where}。`); expect(page).toContain('帶路'); expect(page).not.toMatch(/[％%／/]\s*\d/);
  // 圖鑑已經有牠的頁面，就不在「住在野外的」再列一次
  expect(renderToStaticMarkup(h(FoeHomes, { but: ['stone-ox'], progress }))).toBe(''); expect(renderToStaticMarkup(h(FoeHomes, { but: [], progress }))).toContain(ox!.where);
});

test('白霧蓋住的不標；每一種棲地都說得出來，遠的加上幾公里，一座城都還沒去過就只說樣子', () => {
  expect(lodges(book({ 'stone-ox': at([kingdom.finale.at[0]!, kingdom.finale.at[1]!]) }))).toEqual([]);
  const towns = [{ name: '石磨鎮', at: MILL }];
  for (const id of HAUNT_IDS) expect(whereabouts(kingdom.geo, west, id, towns)).toMatch(/^石磨鎮西邊的(?!原野)[^邊]+$/);
  expect(whereabouts(kingdom.geo, [MILL[0], MILL[1] + 80], '8', towns)).toBe('石磨鎮南邊，大約 20 公里外的農田裡');
  expect(whereabouts(kingdom.geo, west, '8', [])).toBe('農田裡');
});

test('路旁的住處全都帶得到：走到練習的距離，路上不踩水、不撞山壁，也不下海', () => {
  const r = realm(); r.retreat(4);
  const { land, shuns, roads } = countryOf(), nests = new Nests(land, new Shuns(shuns), diceOf('帶路'), roads); nests.advance(Infinity);
  expect(nests.all.length).toBeGreaterThan(100);
  const bad: string[] = [];
  for (const n of nests.all.filter((_, i) => i % 2 === 0)) {
    const { path, whole } = wayfoot(r, MILL, n.home), end = path.at(-1), name = n.home.map((v) => v.toFixed(1)).join();
    if (!whole || !end || hypot(end[0] - n.home[0], end[1] - n.home[1]) > TUNE.settled.practice - 0.56) { bad.push(`${name} 走不到`); continue; }
    // 離開大道以後的那一段，一步一步踩過
    const tail = path.slice(-6);
    for (let i = 1; i < tail.length; i++) { const [a, b] = [tail[i - 1]!, tail[i]!], steps = max(1, Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / 0.1)); for (let s = 0; s <= steps; s++) { const g = r.ground(a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps); if (!paceOf(g)) { bad.push(`${name} 踩到 ${g}`); break; } } }
  }
  expect(bad).toEqual([]);
});

test('找路一次只算一點點，畫面不會停住：手機上曾經要停三秒的那幾條', () => {
  const r = realm(); r.retreat(4);
  // 最後一條站在深山裡，回大路要繞很遠：細格子找不到，換寬格子找
  for (const [from, to, found] of [[[674.8, 946.1], [656.8, 946.1], true], [[575, 645], [442.8, 849.6], true], [[760.7, 519.4], [778.6, 516.9], true]] as const) {
    const work = wayfinding(r, [...from], [...to]), look = r.ground; let asked = 0, most = 0;
    // 數問了幾次地形，不看時鐘：電腦忙的時候也一樣準
    r.ground = (x, y) => { asked++; return look.call(r, x, y); };
    try { for (;;) { asked = 0; const step = work.next(); most = Math.max(most, asked); if (step.done) { expect([step.value.whole, step.value.path.length > 0]).toEqual([found, found]); break; } } } finally { r.ground = look; }
    expect(most).toBeLessThan(1500);
  }
});

test('站在原野上也回得到路上：小溪擋在前面就先繞過去', () => {
  const r = realm(); r.retreat(4);
  // 〈會爬坡的水〉旁邊，隔著小溪就是大道。以前直直走過去，被水擋住就不會動了
  const from: [number, number] = [560.6, 597.2], { path, whole } = wayfoot(r, from, MILL); let at: Pt = from;
  expect(whole).toBe(true); expect(path.at(-1)).toEqual(MILL);
  for (const p of path.slice(0, 12)) { const steps = Math.ceil(hypot(p[0] - at[0], p[1] - at[1]) / 0.1); for (let s = 0; s <= steps; s++) expect(paceOf(r.ground(at[0] + ((p[0] - at[0]) * s) / (steps || 1), at[1] + ((p[1] - at[1]) * s) / (steps || 1)))).toBeGreaterThan(0); at = p; }
});

test('夾在兩條溪中間、離大路很遠：先說大路在哪一邊，再一步一步帶回去；四周都是水就只指方向', () => {
  const r = realm(); r.retreat(4);
  // 0.8.0 這裡只會說「從這裡走不過去」，也叫不到驛馬
  const from: Pt = [680, 690], way = wayfoot(r, from, MILL), gate = way.gate!;
  expect(way.whole).toBe(true); expect(way.path.at(-1)).toEqual(MILL); expect(r.byRoad(...gate)).toBe(true);
  expect(wayHint(r.k.geo, from, way)).toMatch(/大路在\S{1,2}邊.*先帶你走回去/);
  // 照畫面走路的規矩一步一步走：離下一個轉彎 0.55 就轉，貼著水邊會滑，全程都要真的往前
  const walked = (start: Pt, path: readonly Pt[]) => {
    const walls = new TownPaths(r), left = [...path], v = STROLL / 60 / SCALE; let [x, y] = start;
    for (let n = 0; left.length && n < 60 * 600; n++) {
      const [u, w] = left[0]!, d = hypot(u - x, w - y);
      if (d < 0.55) { left.shift(); continue; }
      const p = walk(r, walls, { x: x * SCALE, y: y * SCALE }, (u - x) / d * v, (w - y) / d * v, () => true);
      if (hypot(p.x - x, p.y - y) < v * 0.05) return `停在 ${x.toFixed(1)},${y.toFixed(1)}`;
      x = p.x; y = p.y;
    }
    return left.length ? '走不完' : r.verge(x, y, 2) < 0.9 ? '回到路上' : '不在路上';
  };
  expect(walked(from, way.path.slice(0, way.path.findIndex((p) => p[0] === gate[0] && p[1] === gate[1]) + 1))).toBe('回到路上');
  // 找路要繞開橋的欄杆：這幾個地方以前會撞在橋邊，不聲不響停下來
  for (const at of [[621, 701], [209, 860], [432, 1060], [875, 822]] as Pt[]) expect([at, walked(at, wayfoot(r, at, MILL).path.slice(0, 12))]).toEqual([at, '回到路上']);
  expect(wayHint(r.k.geo, from, { path: [], whole: false, gate })).toContain('往那邊找找看');
  expect(wayHint(r.k.geo, MILL, { path: [MILL], whole: true })).toBeNull();
});

test('全圖上的小圖不疊在城鎮上，也不互相疊；同樣的名單每次排得一樣', () => {
  const homes: Pt[] = [[MILL[0] - 6, MILL[1]], [MILL[0] + 7, MILL[1] + 3], [MILL[0], MILL[1] + 12], [MILL[0] + 3, MILL[1] + 13], [300, 300]], k = 2 / 3, moved = spread(homes, [{ at: MILL, r: 13 }], k);
  expect(spread(homes, [{ at: MILL, r: 13 }], k)).toEqual(moved);
  const badges = homes.map(([x, y], i): Pt => [x * k + moved[i]![0], y * k + moved[i]![1]]);
  for (const [i, [x, y]] of badges.entries()) { expect(hypot(x - MILL[0] * k, y - MILL[1] * k)).toBeGreaterThanOrEqual(30); for (const [u, v] of badges.slice(i + 1)) expect(hypot(x - u, y - v)).toBeGreaterThanOrEqual(34); }
  expect(moved[4]).toEqual([0, -28]);
});
