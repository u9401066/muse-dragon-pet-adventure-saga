/** Smoke：全遊戲共用的天氣（docs/sky.md「天氣」）。故事寫的照故事，沒寫的和原來一樣 */
import { describe, expect, test } from 'bun:test';
import { storyTerm } from '../assets/map/daylight/calendar.ts';
import { Sun } from '../assets/map/daylight/sun.ts';
import { laidOn, skyAt, stopped } from '../assets/map/daylight/weather.ts';
import { Current } from '../assets/map/kingdom048/current.ts';
import { catchment } from '../assets/map/kingdom048/runoff.ts';
import { stopsOf } from '../scripts/pace.ts';
import { storyWeather, weatherFaults } from '../scripts/story-weather.ts';
import type { StoryWeather } from '../src/content/schema.ts';
import { annualRain, habitatElevation } from '../src/engine/landform/ecology.ts';
import { snowCover } from '../src/engine/landform/snow.ts';
import { streams } from '../src/engine/landform/river.ts';
import { channels, feeders } from '../src/engine/landform/streams.ts';
import { sample, SCALE, type Pt } from '../src/engine/realm.ts';
import { holds, lyingAt, pinsOf, snowTerm, weatherAt, type Pin, type Term, type When } from '../src/engine/weather.ts';
import type { SaveData } from '../src/save/types.ts';
import { kingdom, quests, towns, zones } from '../src/ui/content.ts';
import { passed } from '../src/engine/quest.ts';
import { realm } from '../src/ui/realm.ts';
import { skyWords } from '../src/ui/SkyDial.tsx';
import { RiverLayer } from '../src/ui/world/rain.ts';

type Progress = Pick<SaveData['progress'], 'flags' | 'story'>;
const table = storyWeather(), row = (id: string) => table.find((p) => p.id === id)!;
const TERMS: Term[] = ['first', 'winter', 'second', 'summer'], HOURS = [0, 6, 9, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 17, 21];
const when = (hour: number, day = 0, term: Term = 'summer', mode = 'auto'): When => ({ hour, day, term, mode });
const pin = (id: string): Pin => { const { from: _, until: __, kind: ___, ...p } = row(id); return p; };
const rivers = [...realm().rivers.lines.slice(0, streams.length), ...channels.lines, ...feeders.lines];
const line = (over: object) => ({ beat: 0, at: null, ending: null, turns: [], ...over });

/** 改成共用以前的雨（2026-12-28 的 runoff.ts 和 rain.ts）。沒有故事的時候，現在要和它一樣 */
const OLD = { first: [.46, .48, 840], second: [.57, .55, 843], summer: [.8, .76, 846], winter: [.19, 0, 849] } as const;
const clamp = (v: number) => Math.max(0, Math.min(1, v)), smooth = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x); };
function before(path: readonly Pt[], { hour, day, term, mode }: When, down: number) {
  const [x, y] = path[0]!, end = path.at(-1)!, wet = clamp((annualRain(x, y) - 650) / 1000), relief = clamp((habitatElevation(x, y) - habitatElevation(...end)) / 1100);
  const [level, chance, seed] = OLD[term!], dry = { level, rain: 0, flood: 0 }, key = seed + day * 13;
  if (!chance || hour < 12 || hour > 19 || (mode !== 'auto' && mode !== 'real') || sample(x, y, key) >= chance * (.76 + .48 * wet)) return dry;
  const age = hour - (12.35 + 3.25 * sample(x, y, key + 1)), big = .32 + .68 * sample(x, y, key + 2), since = age - .45 - .8 * down;
  const flood = big * (.25 + .75 * relief) * (1 - .5 * down) * smooth(since / .49) * smooth((1.96 - since) / 1.47);
  return { level: clamp(level + .75 * flood), rain: big * smooth(age / .16) * smooth((.78 - age) / .22) * (1 - .7 * down), flood };
}
const clockAt = ({ hour, day, term, mode }: When, story: readonly Pin[] = []) => ({ now: hour, day, term, mode: mode as Sun['mode'], story });

test('故事表對得上劇本：每一幕、每一段、每一句原句都還在；路口也沒有搬走', () => {
  expect(weatherFaults()).toEqual([]);
  const far = table.flatMap((p) => p.where.flatMap(({ place, at }) => {
    if (!place?.includes('#')) return [];
    const own = realm().spots.filter((s) => kingdom.regions[s.region]!.id === place.split('#')[0]), gap = Math.min(...own.map((s) => Math.hypot(s.at[0] - at[0], s.at[1] - at[1])));
    return gap < .5 ? [] : [`${p.id}：${place} 離最近的岔路口 ${gap.toFixed(1)} 單位，路口搬過了`];
  }));
  expect(far).toEqual([]);
});

test('石磨鎮往穀殼橋，雪一路變薄，故事裡的鎮中心和半雪線仍在原地', () => {
  const story = [pin('g3-mill-snow-ground')];
  const road = realm().roads;
  expect(lyingAt(story,575,632)).toBe(1);
  expect(lyingAt(story,575,647.5)).toBeCloseTo(.5,5);
  expect(lyingAt(story,575,661)).toBe(0);
  for (const term of ['second','winter'] as const) {
    let previous = 1;
    for (let y=641; y<=651; y++) {
      const x = road.near(579,y,4)!.at[0];
      const now = snowCover(x,y,habitatElevation(x,y),term,lyingAt(story,x,y));
      expect(now).toBeLessThan(previous);
      expect(previous-now).toBeLessThan(.12);
      previous = now;
    }
    expect(previous).toBeLessThan(.2);
  }
});

describe('沒有故事的時候，和原來的雨一樣', () => {
  test('每一條河、四季、三十天：雨、水位和洪峰一個數字都沒變', () => {
    let wet = 0;
    for (const path of rivers) {
      const read = catchment(path);
      for (const term of TERMS) for (let day = 0; day < 30; day++) for (const hour of HOURS) for (const down of [.05, .8]) {
        const t = when(hour, day, term), want = before(path, t, down), got = read(clockAt(t), down);
        if (want.rain) wet++;
        if (got.rain !== want.rain || got.flood !== want.flood || got.level !== want.level) throw Error(`${path[0]} ${term} 第 ${day} 天 ${hour} 點：${JSON.stringify([want, got])}`);
      }
    }
    expect(wet).toBeGreaterThan(500);
    for (const mode of ['dawn', 'day', 'dusk', 'night']) for (let day = 0; day < 30; day++) expect(weatherAt(when(14, day, 'summer', mode), 327, 530, []).rain).toBe(0);
  });

  test('站在河邊淋到的雨，和從前照畫面上最近那段河算的一樣大', () => {
    const world = realm(), current = new Current();
    let compared = 0, wet = 0;
    for (const [n, path] of rivers.entries()) for (let i = 40; i < path.length - 40; i += 47) for (const off of [0, 3, 6]) {
      const x = path[i]![0] + off, y = path[i]![1], party = { x: x * SCALE, y: y * SCALE };
      if (!world.isLand(x, y) || world.isLake(x, y) || world.fade(x, y) > 0) continue;
      // 橋邊和湖邊本來就不畫水紋，從前在那裡量到的是遠一點的河
      if (world.bridges.some((b) => Math.hypot(b.at[0] - x, b.at[1] - y) < 12)) continue;
      const day = (n * 7 + i) % 40, view = { x: party.x - 520, y: party.y - 520, right: party.x + 520, bottom: party.y + 520 };
      for (const hour of [13.3, 14.2, 15]) {
        const t = when(hour, day), clock = clockAt(t), ink = new Proxy({}, { get: (_, __, me) => () => me }) as never;
        const layer = new RiverLayer(ink, clock, party, true);
        layer.reset();
        let d = 9 * SCALE, rain = 0;
        current.draw(world, view, 0, () => {}, { clock, still: true, paint: (bed, water) => { layer.paint(bed, water); const e = Math.hypot(bed.x - party.x, bed.y - party.y); if (e < d) { d = e; rain = water.rain; } } });
        // 一次最多畫 56 段。畫不完、最近那一段沒畫到的不比
        const near = Math.min(...rivers.map((p) => { let m = 99; for (let j = 1; j < p.length; j++) m = Math.min(m, Math.hypot((p[j]![0] + p[j - 1]![0]) / 2 - x, (p[j]![1] + p[j - 1]![1]) / 2 - y)); return m; }));
        if (Math.abs(d / SCALE - near) > 1e-6) continue;
        compared++;
        const old = rain * Math.min(1, (9 * SCALE - d) / (4 * SCALE));
        if (old) wet++;
        expect(weatherAt(t, x, y, []).rain).toBeCloseTo(old, 9);
      }
    }
    expect(compared).toBeGreaterThan(400); expect(wet).toBeGreaterThan(20);
  });
});

/** 照主線的順序走：每一幕還沒開始、每一段讀了第一句、每一段讀完、整幕讀完 */
function* walk(): Generator<{ at: string; p: Progress }> {
  const p: Progress = { flags: [], story: {} };
  for (const { leaf: { id } } of stopsOf().filter((s) => s.kind === 'main')) {
    const beats = quests.find((q) => q.questId === id)?.beats.length ?? towns.find((z) => z.story === id)?.beats.length ?? zones.find((z) => z.story === id)!.beats.length;
    for (let beat = 0; beat < beats; beat++) for (const at of [null, 'x']) {
      if (beat || at) p.story[id] = line({ beat, at });
      yield { at: `${id} 第 ${beat + 1} 段${at ? '讀了第一句' : '還沒讀'}`, p };
    }
    delete p.story[id];
    p.story[id] = line({ beat: beats, ending: 'a' });
    yield { at: `${id} 讀完`, p };
  }
}
const kindOf = new Map(table.map((r) => [r.id, r.kind]));
const wants = (r: Pick<StoryWeather, 'rain'>) => ({ none: [0, 0], light: [.3, .5], some: [.7, .8], heavy: [.9, 1] } as const)[r.rain!];

test('主線 201 幕走一遍：每一筆都亮過、都會結束，同一個地方不打架，天氣照故事', () => {
  const lit = new Set<string>(), acts = stopsOf().filter((s) => s.kind === 'main').length;
  expect(acts).toBe(201);
  let last: Pin[] = [], steps = 0;
  for (const { at, p } of walk()) {
    const pins = pinsOf(p, quests, zones); last = pins; steps++;
    for (const a of pins) {
      lit.add(a.id);
      if (kindOf.get(a.id) !== 'main') continue;
      for (const b of pins) {
        if (a.id >= b.id || kindOf.get(b.id) !== 'main') continue;
        const touch = a.where.some((q) => b.where.some((r) => Math.hypot(q.at[0] - r.at[0], q.at[1] - r.at[1]) < Math.min(q.r, r.r)));
        const fights = (['rain', 'snow', 'fog', 'wind', 'water'] as const).filter((k) => a[k] !== undefined && b[k] !== undefined && a[k] !== b[k]);
        if (touch && fights.length) throw Error(`${at}：${a.id} 和 ${b.id} 的 ${fights} 不同`);
      }
      const [x, y] = a.where[0]!.at, w = weatherAt(when(12.5 + (steps % 13) / 4, steps % 50, TERMS[steps % 4]), x, y, pins);
      if (a.rain) { const [low, high] = wants(a); if (w.rain < low || w.rain > high) throw Error(`${at}：${a.id} 要 ${a.rain}，雨是 ${w.rain}（${w.why}）`); }
      if (a.lying) expect([at, w.ground]).toEqual([at, 'snow']);
      if (a.water) expect([at, w.water]).toEqual([at, a.water]);
      if (a.still) expect([at, w.still, w.rain, w.wind.force]).toEqual([at, true, 0, 0]);
    }
  }
  expect(table.filter((r) => r.kind === 'main' && !lit.has(r.id)).map((r) => r.id)).toEqual([]);
  expect(last.filter((r) => kindOf.get(r.id) !== 'daily').map((r) => r.id)).toEqual([]);
  // 支線和路邊故事沒有接，就不改天氣
  expect([...lit].filter((id) => ['side', 'road'].includes(kindOf.get(id)!))).toEqual([]);
});

/** 高山：銀脊兩千八百公尺、秋天沒有雪的地方 */
const PEAK: Pt = [497, 357], hillsWhite = (term: Term, pins: readonly Pin[]) => snowCover(...PEAK, 2800, snowTerm(term, pins)) > .5;
const placeOf = (name: string): Pt => { const [x, y] = [kingdom.center, ...kingdom.villages, ...kingdom.regions.flatMap((r) => r.stops), kingdom.finale].find((s) => s.name === name)!.at; return [x!, y!]; };

test('山上的雪跟著故事：第一場雪以後一路白到春天，一年只白一次；下雪的那座城，遠處的高山也是白的', () => {
  const p: Progress = { flags: [], story: {} }, years = new Map<number, string[]>(), wrong: string[] = [];
  for (const { leaf: { id } } of stopsOf().filter((s) => s.kind === 'main')) {
    const own = quests.find((q) => q.questId === id) ?? [...towns, ...zones].find((z) => z.story === id)!;
    if (own.grade > 3 && !p.flags.includes(`volume-${own.grade}`)) p.flags.push(`volume-${own.grade}`);
    for (let beat = 0; beat <= own.beats.length; beat++) for (const at of beat < own.beats.length ? [null, 'x'] : [null]) {
      if (beat || at) { delete p.story[id]; p.story[id] = line({ beat, at, ending: beat === own.beats.length ? 'a' : null }); }
      const term = storyTerm(zones, p), pins = pinsOf(p, quests, zones), white = hillsWhite(term, pins), year = years.get(own.grade) ?? [];
      if (year.at(-1) !== `${term} ${white}`) years.set(own.grade, [...year, `${term} ${white}`]);
      // 故事寫下雪、積雪的那一刻：腳下是雪地，高山也白
      for (const r of pins) if (r.snow || r.lying) {
        if (!white) wrong.push(`${id} 第 ${beat + 1} 段：${r.id} 下雪，高山是綠的`);
        if (r.lying && r.where.some((w) => weatherAt(when(10, 0, term), ...w.at, pins).ground !== 'snow')) wrong.push(`${id} 第 ${beat + 1} 段：${r.id} 腳下不是雪地`);
      }
    }
  }
  expect(wrong).toEqual([]);
  const usual = ['first false', 'first true', 'winter true', 'second false', 'summer false'];
  for (const grade of [3, 4, 5, 6]) expect([grade, years.get(grade)]).toEqual([grade, usual]);
  // 國一：灰渡的雪留到春天才融；最後一幕跳到冬天，再跳過六十九年
  expect(years.get(7)).toEqual(['first false', 'first true', 'winter true', 'second true', 'second false', 'summer false', 'summer true', 'summer false']);
});

test('支線和路邊的雪：秋天讀到，山就先白；春天、夏天才補走，只白那一圈', () => {
  const snowy = table.filter((r) => (r.kind === 'side' || r.kind === 'road') && (r.snow || r.lying));
  expect(snowy.length).toBeGreaterThan(3);
  for (const r of snowy) {
    const [kind, id, n] = r.from![0]![0]!.split(':') as [string, string, string], grade = quests.find((q) => q.questId === id)?.grade ?? 3;
    const at = (flag: string[]): Pin[] => pinsOf({ flags: grade > 3 ? [`volume-${grade}`, ...flag] : flag, story: { [id]: line(kind === 'done' ? { ending: 'a' } : { beat: Number(n), at: kind === 'open' ? 'x' : null }) } }, quests, zones);
    expect([r.id, hillsWhite('first', at([]))]).toEqual([r.id, true]);
    const spring = at([`part-one-read-${grade}`]);
    expect([r.id, hillsWhite('second', spring)]).toEqual([r.id, false]);
    if (r.lying) expect([r.id, weatherAt(when(10, 0, 'second'), ...r.where[0]!.at, spring).ground]).toEqual([r.id, 'snow']);
  }
});

test('冬天的雪地和故事一致：高的五座城是雪地，低的四座不是；沒有故事的春夏秋都不是', () => {
  const ground = (name: string, term: Term) => weatherAt(when(10, 0, term), ...placeOf(name), []).ground;
  for (const name of ['無聲穀窖', '衡塔', '雷痕崖', '星塔', '北倉鎮']) expect([name, ...TERMS.map((t) => ground(name, t) === 'snow')]).toEqual([name, false, true, false, false]);
  for (const name of ['長明城', '石磨鎮', '三燈港', '灰渡']) expect([name, ground(name, 'winter')]).toEqual([name, 'dry']);
  // 讀了別的幾句、積雪沒有變，大地圖就不重畫
  const snow = pin('g3-mill-snow-ground'), clock = (story: Pin[], term: Term = 'winter') => laidOn({ term, story });
  expect(clock([snow])).toBe(clock([{ ...snow }, pin('g3-harbor-storm')])); expect(clock([snow])).not.toBe(clock([]));
});

test('自然的霧和風：山腰下午起霧，盆地清早起霧，春天海邊清早起霧；海風白天往陸地、夜裡往海；故事寫好天氣就沒有霧', () => {
  const most = (at: Pt, hour: number, term: Term, story: readonly Pin[] = []) => Math.max(...Array.from({ length: 30 }, (_, day) => weatherAt(when(hour, day, term), ...at, story).fog));
  const bell = placeOf('風鈴哨塔'), harbor = placeOf('三燈港'), bridge: Pt = realm().stations.find((s) => s.name === '搖橋村')!.at;
  expect(most(bell, 16, 'first')).toBeGreaterThan(.6); expect(most(bell, 10, 'first')).toBe(0);
  expect(most(bridge, 5, 'first')).toBeGreaterThan(.6); expect(most(bridge, 5, 'summer')).toBe(0); expect(most(bridge, 13, 'first')).toBe(0);
  expect(most(harbor, 5, 'second')).toBeGreaterThan(.3); expect([most(harbor, 5, 'first'), most(harbor, 14, 'second')]).toEqual([0, 0]);
  // 常下霧的不是雨最少的北倉，也不是山口上的雲海小屋
  for (const at of [placeOf('北倉鎮'), realm().stations.find((s) => s.name === '雲海小屋')!.at]) expect(TERMS.map((t) => most(at, 5, t))).toEqual([0, 0, 0, 0]);
  const [day, night] = [13, 1].map((h) => weatherAt(when(h, 0, 'first'), ...harbor, []).wind);
  expect(day!.dy).toBeLessThan(-.8); expect(night!.dy).toBeGreaterThan(.4);
  // 海風再大，也不會吹得紙做的失名者躲起來（.7），更不會變成畫面上的大風（.88）
  let blown = 0;
  for (let x = 4; x < 1200; x += 12) for (let y = 4; y < 1680; y += 12) { const h = (x + y) % 24; const w = weatherAt(when(h, 0, 'first'), x, y, []).wind.force; if (w > .7 && Math.abs(habitatElevation(x + 6, y) - habitatElevation(x - 6, y)) + Math.abs(habitatElevation(x, y + 6) - habitatElevation(x, y - 6)) < 300) blown++; }
  expect(blown).toBe(0);
  // 表裡的好天氣，霧寫了沒有、有沒有漏寫，都一樣
  const clear = table.filter((r) => r.rain === 'none' && !r.snow && (r.fog ?? 'none') === 'none' && !r.still);
  expect(clear.length).toBeGreaterThan(20);
  for (const r of clear) for (const w of r.where) for (const term of TERMS) for (const hour of [5, 16]) for (const story of [pin(r.id), { ...pin(r.id), fog: undefined }]) expect([r.id, term, hour, most(w.at, hour, term, [story as Pin])]).toEqual([r.id, term, hour, 0]);
});

test('支線和路邊故事接了才有，讀完就沒有；主線在同一個地方說的優先', () => {
  for (const r of table.filter((x) => x.kind === 'side' || x.kind === 'road')) {
    const story: Progress['story'] = {}, p = { flags: [], story };
    const [kind, id, n] = r.from![0]![0]!.split(':') as [string, string, string];
    expect([r.id, pinsOf(p, quests, zones).some((x) => x.id === r.id)]).toEqual([r.id, false]);
    story[id] = line(kind === 'done' ? { ending: 'a' } : { beat: Number(n), at: kind === 'open' ? 'x' : null });
    expect([r.id, holds(r.from![0]![0]!, p), pinsOf(p, quests, zones).at(-1)?.id]).toEqual([r.id, true, r.id]);
    for (const k of r.until!.flat()) story[k.split(':')[1]!] = line({ ending: 'a' });
    expect([r.id, pinsOf(p, quests, zones).some((x) => x.id === r.id)]).toEqual([r.id, false]);
  }
  // 主線的大晴天蓋過支線的雨；先接支線或後接支線都一樣
  const main = table.find((r) => r.kind === 'main' && r.rain === 'none' && r.from![0]![0]!.startsWith('done:'))!, side = { ...row('g3-castle-leaky-roof'), where: main.where };
  const [id] = side.from![0]!.map((k) => k.split(':')[1]!), done = main.from![0]![0]!.split(':')[1]!;
  for (const order of [[id!, done], [done, id!]]) {
    const story = Object.fromEntries(order.map((k) => [k, k === done ? line({ ending: 'a' }) : line({ at: 'x' })]));
    const pins = pinsOf({ flags: [], story }, quests, zones, [side, main]);
    expect(pins.map((x) => x.id)).toEqual([side.id, main.id]);
    expect(weatherAt(when(14), ...main.where[0]!.at, pins).rain).toBe(0);
  }
});

test('舊存檔補看後來才補的一幕，和「再走一次」，都不改天氣', () => {
  // 走完全部主線，只少了 A 幕：A 是補看。等 A 讀完才放晴的那場雨，不可以一直下
  let all: Progress = { flags: [], story: {} };
  for (const s of walk()) all = s.p;
  all = { ...all, flags: [3, 4, 5, 6, 7].flatMap((g) => ['one', 'two', 'three'].map((k) => `part-${k}-read-${g}`)) };
  let checked = 0;
  for (const r of table.filter((x) => x.kind === 'main')) for (const token of [...r.from!, ...r.until!].flat()) {
    const id = token.split(':')[1]!;
    if (token.startsWith('flag:')) continue;
    const missing = { flags: [...all.flags], story: Object.fromEntries(Object.entries(all.story).filter(([k]) => k !== id)) };
    // 遊戲還把它當成下一幕的（m4-five-slips），天氣就照它；只有算補看的才不管
    if (!passed(id, quests, zones, missing)) { expect(['m4-five-slips', 'q4-oar-goes-west']).toContain(id); continue; }
    checked++;
    for (const own of [undefined, line({ beat: 1, at: 'x' })]) {
      const story = own ? { ...missing.story, [id]: own } : missing.story;
      expect([r.id, id, pinsOf({ ...missing, story }, quests, zones).some((x) => x.id === r.id)]).toEqual([r.id, id, false]);
    }
  }
  expect(checked).toBeGreaterThan(100);
  const again = { ...all, story: Object.fromEntries(Object.entries(all.story).map(([k, s]) => [k, { ...s, again: { beat: 0, at: 'x', turns: [], flags: [] } }])) };
  expect(pinsOf(again, quests, zones).map((x) => x.id)).toEqual(pinsOf(all, quests, zones).map((x) => x.id));
});

test('孩子走在乾河床的時候，任何一天、任何鐘點，上游都不下雨、水都不漲', () => {
  const low = table.filter((r) => r.water === 'low'), grey = rivers[1]!;
  expect(low.length).toBe(9);
  const wet = (story: readonly Pin[]) => {
    let rain = 0, flood = 0;
    for (const term of TERMS) for (let day = 0; day < 40; day++) for (const hour of HOURS) {
      const t = when(hour, day, term), w = catchment(grey)(clockAt(t, story), .4);
      rain = Math.max(rain, w.rain, weatherAt(t, ...grey[0]!, story).rain, weatherAt(t, ...grey[60]!, story).rain); flood = Math.max(flood, w.flood);
    }
    return { rain, flood };
  };
  // 平常這條河會下雨、會漲
  const usual = wet([]);
  expect(usual.rain).toBeGreaterThan(.3); expect(usual.flood).toBeGreaterThan(.1);
  for (const r of low) {
    expect([r.id, wet([pin(r.id)])]).toEqual([r.id, { rain: 0, flood: 0 }]);
    const [x, y] = r.where[0]!.at, w = weatherAt(when(14), x, y, [pin(r.id)]);
    expect([r.id, w.rain > 0, w.water]).toEqual([r.id, r.rain !== 'none', 'low']);
  }
  // 匯進來的溪也不能下
  for (const arm of rivers.filter((p) => p !== grey && grey.slice(0, 480).some(([u, v]) => Math.hypot(u - p.at(-1)![0], v - p.at(-1)![1]) < 1.5) && Math.hypot(p.at(-1)![0] - 869, p.at(-1)![1] - 923) > 30))
    for (let day = 0; day < 40; day++) for (const hour of HOURS) expect(catchment(arm)(clockAt(when(hour, day), [pin('g5-bridge-dry-bed')]), .3)).toMatchObject({ rain: 0, flood: 0 });
  // 真的來水的只有一筆
  expect(table.filter((r) => r.water === 'bed').map((r) => r.id)).toEqual(['g5-bridge-water-comes']);
});

test('灰渡停住：雨、風、浪都沒有；界石外面照常。水面照畫，浪花只在外面動', () => {
  const story = [pin('g7-greyford-still')], [x, y] = row('g7-greyford-still').where[0]!.at, t = when(14, 3);
  for (let a = 0; a < 12; a++) {
    const u = x + 13.9 * Math.cos(a), v = y + 13.9 * Math.sin(a), far: Pt = [x + 17.1 * Math.cos(a), y + 17.1 * Math.sin(a)];
    expect(weatherAt(t, u, v, story)).toMatchObject({ still: true, rain: 0, snow: 0, fog: 0, wind: { force: 0 } });
    expect(weatherAt(t, ...far, story)).toEqual(weatherAt(t, ...far, []));
  }
  const world = realm().retreat(4), edge = feeders.lines[2]!.find(([u, v]) => Math.hypot(u - x, v - y) < 17 && Math.hypot(u - x, v - y) > 12 && world.fade(u, v) === 0)!;
  const [cx, cy] = [edge[0] * SCALE, edge[1] * SCALE], view = { x: cx - 400, y: cy - 400, right: cx + 400, bottom: cy + 400 }, clock = clockAt(t, story);
  let inside = 0, outside = 0, painted = 0, old = 0;
  for (let s = 0; s < 4; s += .5) {
    new Current().draw(world, view, s, (_, a, b) => { if (stopped(clock, a / SCALE, b / SCALE) && Math.hypot(a / SCALE - x, b / SCALE - y) < 12.5) inside++; else outside++; }, { clock, paint: (bed) => { if (stopped(clock, bed.x / SCALE, bed.y / SCALE)) painted++; } });
    new Current().draw(world, view, s, () => old++, { clock: clockAt(t), paint: () => {} });
  }
  realm().retreat(0);
  expect(inside).toBe(0); expect(painted).toBeGreaterThan(0); expect(outside).toBeLessThan(old);
});

test('只有故事寫得出來的：三燈港冬天的雨、一座山兩邊不一樣；範圍邊緣慢慢變，走遠就回到平常', () => {
  const storm = row('g3-harbor-storm'), [x, y] = storm.where[0]!.at;
  expect(weatherAt(when(9, 0, 'winter'), x, y, []).rain).toBe(0);
  expect(weatherAt(when(9, 0, 'winter'), x, y, [pin(storm.id)]).rain).toBeGreaterThan(.9);
  let last = 1;
  for (let d = 0; d <= storm.where[0]!.r + 3; d += .5) { const { rain } = weatherAt(when(9, 0, 'winter'), x - d, y, [pin(storm.id)]); expect(rain).toBeLessThanOrEqual(last); expect(last - rain).toBeLessThan(.2); last = rain; }
  expect(last).toBe(0);
  const slopes = pin('g3-two-slopes-rain'), [a, b] = slopes.where[0]!.at;
  expect([a - 3, a + 3].map((u) => weatherAt(when(9), u, b, [slopes]).rain)).toEqual([0, .75]);
  // 每天的霧看鐘點；霧先算好，還沒畫
  const fog = pin('g3-cloud-sea-daily');
  expect([9, 16, 20].map((h) => weatherAt(when(h), ...fog.where[0]!.at, [fog]).fog > .5)).toEqual([false, true, false]);
});

test('同一時間、同一地方，誰來問、先問後問，都是同一個答案', () => {
  const story = ['g3-mill-sun', 'g3-harbor-storm', 'g5-bridge-dry-bed', 'g7-greyford-still'].map(pin), sun = new Sun();
  sun.term = 'summer'; sun.now = 14.2; sun.story = story;
  const t = when(14.2, sun.day), spots = Array.from({ length: 300 }, (_, i): Pt => [100 + sample(i, 1, 5) * 1000, 300 + sample(i, 2, 5) * 1200]);
  const first = spots.map((s) => JSON.stringify(weatherAt(t, ...s, story)));
  const back = [...spots.keys()].reverse().map((i) => { weatherAt(when(3, 9, 'winter'), ...spots[(i * 7) % 300]!, []); return [i, JSON.stringify(skyAt(sun, ...spots[i]!))] as const; });
  for (const [i, text] of back) expect(text).toBe(first[i]!);
  for (const s of spots) { const w = weatherAt(t, ...s, story); for (const v of [w.rain, w.snow, w.fog, w.cloud, w.wind.force]) expect(v >= 0 && v <= 1).toBe(true); }
  // 除錯開關蓋過故事
  sun.weather = 'rain'; expect(skyAt(sun, 575, 632).rain).toBe(.75);
  sun.weather = 'still'; expect([skyAt(sun, 575, 632).still, stopped(sun, 1, 1)]).toEqual([true, true]);
});

test('小天空說的是同一份天氣：下雨說下雨，停住說停住，晴天不說；人在屋裡，說的是外面', () => {
  const at = new Date(2026, 11, 26, 20, 41), say = (story: Pin[], [x, y]: readonly [number, number]) => skyWords(12, at, weatherAt(when(12), x, y, story));
  expect(say([pin('g3-harbor-storm')], row('g3-harbor-storm').where[0]!.at)).toContain('這裡正在颳風下雨。');
  expect(say([pin('g7-greyford-still')], [1000, 1010])).toContain('這裡的風和水都停住了。');
  expect(say([pin('g3-mill-sun')], [575, 632])).toBe(skyWords(12, at));
  const inside = (id: string) => skyWords(12, at, weatherAt(when(12), ...row(id).where[0]!.at, [pin(id)]), true);
  expect(inside('g3-harbor-storm')).toContain('外面正在颳風下雨。'); expect(inside('g7-greyford-still')).toContain('外面的風和水都停住了。');
});

test('便宜：最熱鬧的時候，一格畫面問到的全部加起來不到半毫秒', () => {
  let story: Pin[] = [], cost = Infinity;
  for (const { p } of walk()) { const pins = pinsOf(p, quests, zones); if (pins.length > story.length) story = pins; }
  // 一格：隊伍、小天空各一次，12 段河，8 隻動物，再加 120 格水面問停住了沒有
  const clock = clockAt(when(7), story), read = rivers.slice(0, 12).map((p) => catchment(p));
  for (let n = 0; n < 40; n++) {
    const from = performance.now();
    for (let f = 0; f < 50; f++) {
      for (let i = 0; i < 10; i++) skyAt(clock, 560 + i * 3 + f * .1, 640);
      for (const r of read) r(clock, .3);
      for (let i = 0; i < 120; i++) stopped(clock, 560 + i, 640);
    }
    cost = Math.min(cost, (performance.now() - from) / 50);
  }
  console.log(`一格 ${(cost * 1000).toFixed(0)} 微秒，同時 ${story.length} 筆故事天氣`);
  expect(cost).toBeLessThan(.5);
});
