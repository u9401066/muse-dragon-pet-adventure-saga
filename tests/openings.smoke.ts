/** 路跟著故事打開：真的資料對得到故事和路；用假資料關一條路，每個地方都要一起看不到、走不到 */
import { afterEach, expect, test } from 'bun:test';
import '../src/ui/packs-all.ts';
import { spans } from '../src/engine/bridges.ts';
import { approaches } from '../src/engine/creeks.ts';
import { seaStops } from '../src/engine/ferry.ts';
import { wayfoot } from '../src/engine/foot.ts';
import { isOpen, shutAfter, type Openings } from '../src/engine/openings.ts';
import type { Pt } from '../src/engine/realm.ts';
import { volumeFlag } from '../src/engine/quest.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { lookedAt, marksIn, net, openings, realm, realmFor, lateRoads, roadPages, roadsAt, roadsOpened, taleAt, travelMarks } from '../src/ui/realm.ts';
import { placeIndex } from '../src/ui/place-index.ts';
import { countryOf } from '../src/ui/roaming.ts';
import { townsOn } from '../src/ui/useWalk.ts';
import { scriptOf } from '../src/ui/content.ts';
import { gaps } from '../scripts/road-gaps.ts';

const STORY = 'm3-five-roads', fresh = () => defaultSave('旅人', 3).progress;
const read = (p: SaveData['progress'], id: string, ending: string | null) => { p.story[id] = { beat: 1, at: null, ending, turns: [] }; return p; };
/** 四條橫路、低語林大道、海岸大道都要等故事 */
const late = (when: 'during' | 'after', ...roads: string[]): Openings => Object.fromEntries(roads.map((id) => [id, { story: STORY, when, volume: 3 }]));
const far = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** 走得到長明城的最短路 */
const long = (path: readonly Pt[]) => path.reduce((n, p, i) => n + (i ? far(path[i - 1]!, p) : 0), 0);
afterEach(() => { realmFor(fresh()); });

test('名單上的故事和路都找得到；一條都沒列時，就是原來那一份王國', () => {
  const all = realm().whole;
  expect(new Set(all.roadIds).size).toBe(all.roads.lines.length);
  for (const [id, o] of Object.entries(openings)) { expect([...all.roadIds, ...all.old.map((q) => q.id)]).toContain(id); expect(scriptOf(o.story).nodes).toBeTruthy(); }
  // 有路要等故事，站在上面的舊存檔就得搬
  if (Object.keys(openings).length) expect(net).not.toBe('');
  expect(realmFor(fresh(), {})).toBe(all);
  expect(all.closed).toBe('');
  expect(lateRoads(all, {})).toEqual([]);
});

test('讀到就開、讀完才開，或已經在後面的卷', () => {
  const p = fresh(), [during, after] = (['during', 'after'] as const).map((when) => ({ story: STORY, when, volume: 3 }));
  expect([isOpen(during!, p), isOpen(after!, p)]).toEqual([false, false]);
  read(p, STORY, null); expect([isOpen(during!, p), isOpen(after!, p)]).toEqual([true, false]);
  read(p, STORY, 'end'); expect(isOpen(after!, p)).toBe(true);
  const jumped = fresh(); jumped.flags.push(volumeFlag(3)); expect(isOpen(after!, jumped)).toBe(false);
  jumped.flags.push(volumeFlag(5)); expect(isOpen(after!, jumped)).toBe(true);
  const list: Openings = { a: { story: STORY, when: 'after', volume: 3 }, b: { story: STORY, when: 'after', volume: 6 } };
  expect([...shutAfter(list, 5)]).toEqual(['b']); expect(shutAfter(list, 7).size).toBe(0);
});

test('沒打開的路：路面、小站、故事、橋、見聞、住處和沿路走都沒有它；讀到故事就全部回來', () => {
  const all = realm().whole, i = all.roadIds.indexOf('whisperwood'), line = all.roads.lines[i]!, list = late('during', 'whisperwood', 'pond');
  const p = fresh(); p.flags.push(...roadPages.map((w) => lookedAt(w.id)), ...marksIn(fresh()).map((m) => m.id));
  const story = all.spots.filter((s) => s.region === 1), dorf = all.stations.find((s) => s.name === '青竹渡')!, page = roadPages.find((w) => w.id === 'nature-fish-owl')!;
  const read0 = () => {
    const r = realm(), c = countryOf();
    return {
      road: r.verge(...line[300]!) < 0, spots: r.spots.filter((s) => s.region === 1).length, station: r.stations.some((s) => s.id === dorf.id), town: townsOn(r).some((t) => t.name === dorf.name),
      bridges: r.bridges.length, spans: spans(r).length, page: travelMarks(r, [], () => '').some((m) => m.id === page.id),
      lairs: c.roads.some((l) => l.id === `road${i}`), index: placeIndex(p, []).some((x) => x.id === 'page:' + page.id), walked: !!roadsAt(line[300]!, {}),
    };
  };
  expect(taleAt(story[0]!)).toBeTruthy();
  realmFor(p, {}); const before = read0();
  const shut = realmFor(p, list);
  expect(shut).not.toBe(all); expect(shut.closed).toBe('whisperwood,pond');
  // 序號不變：後面的路還是同一條
  for (const [n, l] of shut.roads.lines.entries()) expect(l).toEqual(list[all.roadIds[n]!] ? [] : all.roads.lines[n]!);
  expect(read0()).toMatchObject({ road: false, spots: 0, station: false, town: false, page: false, lairs: false, index: false, walked: false });
  expect(before).toMatchObject({ road: true, station: true, town: true, page: true, lairs: true, index: true, walked: true });
  expect(shut.bridges.length).toBeLessThan(before.bridges); expect(spans(shut).length).toBeLessThan(before.spans);
  // 別條路照走，城鎮都在
  expect(shut.stops.map((s) => s.name)).toEqual(all.stops.map((s) => s.name));
  expect(countryOf().roads.some((l) => l.id === 'road0')).toBe(true);
  // 開到一半的畫面要重畫；開了以後是原來那一份，全圖另外描上這兩條
  expect(roadsOpened(p, shut)).toBe(true);
  expect(realmFor(read(p, STORY, null), list)).toBe(all);
  expect(roadsOpened(p, all)).toBe(false);
  expect(read0()).toEqual(before);
  expect(lateRoads(all, list)).toEqual([line, all.roads.lines[all.roadIds.indexOf('pond')]!]); expect(lateRoads(shut, list)).toEqual([]);
});

test('沿路走不會借用沒打開的路，也不會因此走不到', () => {
  const all = realm().whole, i = all.roadIds.indexOf('tea'), line = all.roads.lines[i]!, a = line[0]!, b = line.at(-1)!;
  const open = wayfoot(all, a, b), shut = realmFor(fresh(), late('after', 'tea')), round = wayfoot(shut, a, b);
  expect(open.whole).toBe(true); expect(round.whole).toBe(true);
  expect(long(round.path)).toBeGreaterThan(long(open.path) * 1.2);
  // 中段的觀察牌要離開大道才看得到，路線不能經過
  const middle = line[Math.floor(line.length / 2)]!;
  expect(open.path.some((q) => far(q, middle) < 2)).toBe(true);
  expect(round.path.some((q) => far(q, middle) < 2)).toBe(false);
  expect(shut.route(a, b).length).toBeGreaterThan(0);
});

test('岩壁讓路只看打開的路；水面、溪岸和河灘不跟著路開關改變', () => {
  const all = realm().whole, shut = realmFor(fresh(), late('after', ...all.roadIds));
  // 現在的岩壁離路都超過 2.4，沒有一格正在讓路，所以查讓路用的那個數：沒打開的路旁量不到路
  for (const q of all.roads.lines.flat()) { expect(all.verge(...q, 2.5)).toBeLessThan(0); expect(shut.verge(...q, 2.5)).toBeGreaterThan(2.4); }
  expect(approaches(shut).map((q) => q.bed)).toEqual(approaches(all).map((q) => q.bed));
  expect(shut.stations.length + shut.spots.length + shut.bridges.length + seaStops(shut).length).toBe(0);
  expect(countryOf().roads).toEqual([]);
});

test('航線沒開就沒有碼頭', () => {
  const all = realm().whole; expect(seaStops(all).length).toBeGreaterThan(0);
  expect(seaStops(realmFor(fresh(), late('after', 'three-lamps')))).toEqual([]);
});

test('白霧各本各退各的，不會因為換一本就混在一起', () => {
  const all = realm().whole.retreat(0), list = late('after', 'pond'), shut = realmFor(fresh(), list), step = shut.mistStep, names = shut.stops.map((s) => s.name);
  all.retreat(4);
  expect(shut.mistStep).toBe(step); expect(shut.stops.map((s) => s.name)).toEqual(names);
  expect(realmFor(fresh(), {}).mistStep).toBe(step);
});

test('里程檢查可以只算那一卷開了的路', () => { expect(gaps(3)).toEqual(gaps()); });
