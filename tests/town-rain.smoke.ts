/** Smoke：故事裡下雨，城鎮裡也在下（docs/sky.md「城鎮」）。故事表裡發生在城鎮的，一筆一筆走到那一刻去看 */
import { afterAll, expect, test } from 'bun:test';
import { sun } from '../assets/map/daylight/sun.ts';
import { skyAt } from '../assets/map/daylight/weather.ts';
import { stopsOf } from '../scripts/pace.ts';
import { storyWeather } from '../scripts/story-weather.ts';
import type { StoryWeather, Zone } from '../src/content/schema.ts';
import { closedTo, stateOf } from '../src/engine/quest.ts';
import type { Pt } from '../src/engine/realm.ts';
import { pinsOf, weatherAt, type Pin } from '../src/engine/weather.ts';
import type { SaveData } from '../src/save/types.ts';
import type { Desk } from '../src/ui/audio.ts';
import { TerrainAudio } from '../src/ui/audio-terrain.ts';
import { quests, towns, zones } from '../src/ui/content.ts';
import { gateOf, stopOf } from '../src/ui/flow.ts';
import { TownSky } from '../src/ui/world/town-sky.ts';

const { term, now, story } = sun;
afterAll(() => { Object.assign(sun, { term, now, story }); });

type P = SaveData['progress'];
const line = (over: object) => ({ beat: 0, at: null, ending: null, turns: [], ...over });
const table = storyWeather(), kindOf = new Map(table.map((r) => [r.id, r.kind]));
/** 一筆天氣落在哪幾座城；城區和塔跟著同一個點 */
const townsOf = (r: Pick<StoryWeather, 'where'>): Zone[] => zones.filter((z) => r.where.some((w) => w.place && w.at.join() === stopOf(z).at.join()));
/** 走得進城的地方：城門口，和城的四周 */
const doors = (z: Zone): Pt[] => { const [x, y] = stopOf(z).at; return [gateOf(z), [x, y], [x - 3.6, y], [x + 3.6, y], [x, y - 3.6]]; };
const RAIN = { none: [0, 0], light: [.3, .5], some: [.7, .8], heavy: [.9, 1] } as const;

/** 只有畫筆和鏡頭的場景。雨絲畫了幾次、清了幾次都數得到 */
function stage(at: Pt, still = false) {
  const seen = { drawn: 0, shown: false, wide: 0 }, view = { x: 100, y: 200, width: 390, height: 780 };
  const g: Record<string, unknown> = new Proxy({}, { get: (_, key) => (...a: unknown[]) => { if (key === 'fillRect') seen.wide = a[2] as number; if (key === 'strokePath') { seen.drawn++; seen.shown = true; } if (key === 'clear') seen.shown = false; return g; } });
  const scene = { add: { graphics: () => g }, cameras: { main: { worldView: view } }, events: { on() {}, once() {}, off() {} } };
  return { seen, view, sky: new TownSky(scene as never, at, still, new TerrainAudio(() => null)) };
}
/** 四季的中午到傍晚，本來會有陣雨的時候 */
function* hours() { for (const term of ['first', 'winter', 'summer'] as const) for (const now of [7, 13.4, 14.6]) yield { term, now }; }
/** 這一刻走進這座城，畫面對不對。說不出毛病就是空的 */
function wrong(r: Pick<StoryWeather, 'rain' | 'snow' | 'still' | 'fog' | 'wind' | 'lying' | 'water' | 'fogHours'>, z: Zone): string {
  for (const at of doors(z)) for (const { term, now } of hours()) {
    sun.term = term; sun.now = now;
    const { seen, sky } = stage(at), { now: w } = sky.update(1000, false), say = (what: string) => `${z.name} ${at} ${term} ${now} 點：${what}（${w.why}）`;
    if (r.rain) { const [low, high] = RAIN[r.rain]; if (w.rain < low || w.rain > high) return say(`要 ${r.rain}，雨是 ${w.rain}`); }
    if (seen.shown !== w.rain > .01) return say('雨絲和天氣不一樣');
    if (r.still !== undefined && w.still !== r.still) return say('停住不對');
    if (r.snow !== undefined && w.snow > 0 !== r.snow) return say('雪不對');
    if (r.fog && !r.fogHours && w.fog > .05 !== (r.fog !== 'none')) return say('霧不對');
    if (r.wind && w.wind.force > .9 !== (r.wind === 'strong')) return say('風不對');
    if (r.water && w.water !== r.water) return say('水不對');
    if (r.lying && w.ground !== 'snow') return say('地上沒有雪');
  }
  return '';
}

/** 照主線走：每一幕還沒讀、每一段讀了第一句、每一段讀完、整幕讀完 */
function* walk(): Generator<{ at: string; p: P }> {
  const p = { flags: ['volume-7'], story: {}, seen: [], wrongBook: [] } as unknown as P;
  for (const { leaf: { id } } of stopsOf().filter((s) => s.kind === 'main')) {
    const beats = (quests.find((q) => q.questId === id) ?? towns.find((z) => z.story === id))!.beats.length;
    for (let beat = 0; beat < beats; beat++) for (const at of [null, 'x']) {
      if (beat || at) p.story[id] = line({ beat, at });
      yield { at: `${id} 第 ${beat + 1} 段${at ? '讀了第一句' : '還沒讀'}`, p };
    }
    delete p.story[id];
    p.story[id] = line({ beat: beats, ending: 'a' });
    yield { at: `${id} 讀完`, p };
  }
}
const inTown = table.filter((r) => townsOf(r).length);

test('主線：發生在城鎮的每一筆，走到那一刻，城裡的天氣和雨絲都照故事；換到下一段就換掉', () => {
  const lit = new Set<string>(), bad: string[] = [], cuts: string[] = [];
  let before: string[] = [];
  for (const { at, p } of walk()) {
    const pins = sun.story = pinsOf(p, quests, zones), now = pins.map((x) => x.id);
    if (now.join() !== before.join()) {
      for (const pin of pins) for (const z of townsOf(pin)) { if (kindOf.get(pin.id) !== 'main') continue; lit.add(pin.id); const what = wrong(pin, z); if (what) bad.push(`${at}：${pin.id}：${what}`); }
      // 下雨的那一筆結束了，同一座城接著是別的天氣，或是放晴
      for (const id of before.filter((x) => !now.includes(x))) {
        const old = table.find((r) => r.id === id)!;
        if (old.kind !== 'main' || !townsOf(old).length || !old.rain || old.rain === 'none') continue;
        if (weatherAt({ hour: 9, day: 0, term: 'summer', mode: 'auto' }, ...gateOf(townsOf(old)[0]!), pins).rain === 0) cuts.push(id);
      }
    }
    before = now;
  }
  sun.story = [];
  expect(bad).toEqual([]);
  const main = inTown.filter((r) => r.kind === 'main');
  expect(main.filter((r) => !lit.has(r.id)).map((r) => r.id)).toEqual([]);
  // 〈雨停了〉的幾幕，讀完下雨的那一段馬上停
  for (const id of ['g3-mill-two-days-rain', 'g3-harbor-storm', 'g3-inn-small-rain', 'g3-chime-storm', 'g5-library-nine-days-rain']) expect(cuts).toContain(id);
  console.log(`故事表 ${table.length} 筆，在城鎮的 ${inTown.length} 筆（主線 ${main.length}、支線 ${inTown.filter((r) => r.kind === 'side').length}、路邊 ${inTown.filter((r) => r.kind === 'road').length}、每天 ${inTown.filter((r) => r.kind === 'daily').length}）`);
}, 40_000);

/** 走到支線那一筆開始的地方。它要先做完的支線也一起做完 */
function taking(r: StoryWeather, p: P): P {
  const story = { ...p.story }, put = (id: string, s: object) => { delete story[id]; story[id] = line(s); };
  const need = (id: string) => { for (const f of quests.find((q) => q.questId === id)?.needs ?? []) if (f.startsWith('done:')) { const n = f.split(':')[1]!; if (!story[n]?.ending && quests.some((q) => q.questId === n && q.thread !== 'main')) { need(n); put(n, { beat: 9, ending: f.split(':')[2] ?? 'a' }); } } };
  const [kind, id, n] = r.from![0]![0]!.split(':') as [string, string, string];
  need(id); put(id, kind === 'done' ? { ending: 'a' } : { beat: Number(n), at: kind === 'open' ? 'x' : null });
  return { ...p, story };
}
test('有些城鎮本來就會有陣雨：故事說雨停了，就要寫到那一幕讀完，不可以又下起來', () => {
  const showery = new Set(towns.filter((z) => { for (let day = 0; day < 60; day++) for (let hour = 12; hour < 17; hour += .1) if (weatherAt({ hour, day, term: 'summer', mode: 'auto' }, ...gateOf(z), []).rain > .05) return true; return false; }));
  expect(showery.size).toBeGreaterThan(3); expect(showery.size).toBeLessThan(towns.length);
  const open = inTown.filter((r) => r.rain && r.rain !== 'none' && townsOf(r).some((z) => showery.has(z))).flatMap((r) => r.until!.flat().filter((k) => !k.startsWith('done:'))
    .filter((k) => !table.some((next) => next !== r && next.rain && next.from?.flat().includes(k) && next.where.some((w) => w.at.join() === r.where[0]!.at.join()))).map((k) => `${r.id} 到 ${k} 就沒有寫了`));
  expect(open).toEqual([]);
});

const KEYS = ['rain', 'snow', 'fog', 'wind', 'water', 'still', 'lying'] as const;

test('支線：沒有主線在說的時候照支線；主線在同一座城說了別的，照主線', () => {
  const side = inTown.filter((r) => r.kind === 'side'), told = new Set<string>(), tried = new Set<string>(), clash = new Map<string, Set<string>>(), bad: string[] = [];
  for (const { at, p } of walk()) {
    const main = pinsOf(p, quests, zones).filter((x) => kindOf.get(x.id) === 'main');
    for (const r of side) {
      const [z] = townsOf(r) as [Zone], q = quests.find((x) => x.questId === r.from![0]![0]!.split(':')[1])!;
      const over = main.filter((x) => x.where.some((w) => Math.hypot(w.at[0] - stopOf(z).at[0], w.at[1] - stopOf(z).at[1]) < w.r)), key = `${r.id}/${over.map((x) => x.id)}`;
      if (tried.has(key) || closedTo(z, p)) continue;
      const mine = taking(r, p), before = { ...mine, story: { ...mine.story } };
      delete before.story[q.questId];
      if (stateOf(q, before) !== 'open') continue;
      tried.add(key);
      sun.story = pinsOf(mine, quests, zones);
      // 真的看到的：支線先鋪底，主線說了什麼就蓋過去
      const real: Partial<Pin> = Object.assign({}, r, ...over.map((x) => Object.fromEntries(KEYS.filter((k) => x[k] !== undefined).map((k) => [k, x[k]]))));
      const what = wrong(real, z);
      if (what) bad.push(`${at}：${r.id}：${what}`);
      told.add(r.id);
      const lost = KEYS.filter((k) => r[k] !== undefined && real[k] !== r[k]);
      if (lost.length) { const text = `${over.map((x) => x.id)}（${lost.map((k) => `${k} ${r[k]}→${real[k]}`).join('、')}）`; clash.set(r.id, (clash.get(r.id) ?? new Set()).add(text)); }
    }
  }
  sun.story = [];
  expect(bad).toEqual([]);
  expect(side.filter((r) => !told.has(r.id)).map((r) => r.id)).toEqual([]);
  console.log(`支線 ${side.length} 筆，其中 ${clash.size} 筆會和主線撞在一起，都照主線：\n${[...clash].map(([id, by]) => `  ${id} ← ${[...by].join('；')}`).join('\n')}`);
}, 40_000);

test('沒有故事的時候，城裡和大地圖同一點、同一刻一模一樣：城門口在下，走進去也在下', () => {
  sun.term = 'summer'; sun.story = [];
  let wet = 0;
  for (const z of towns) for (const at of doors(z)) for (let hour = 12; hour < 18; hour += .1) {
    sun.now = hour;
    const { seen, sky } = stage(at), { now } = sky.update(1000, false);
    expect(now).toEqual(skyAt(sun, ...at)); expect(seen.shown).toBe(now.rain > .01);
    if (seen.shown) wet++;
  }
  expect(wet).toBeGreaterThan(20);
});

test('讀故事時雨停在原地，轉向了照新的範圍補畫；故事說雨停了，不必等走動就擦掉。減少動態沒有雨絲。停住的時候時間不走，讀完接著走', () => {
  const at = stopOf(zones.find((z) => z.id === 'three-lamps-harbor')!).at as Pt, { seen, view, sky } = stage(at);
  sun.weather = 'rain'; sky.update(1000, false); sky.update(1016, false); expect(seen).toEqual({ drawn: 2, shown: true, wide: 390 });
  sky.update(1032, true); expect(seen.drawn).toBe(2);
  // 讀到一半手機轉向：照新的範圍補畫一次，不會有一塊沒有雨
  view.width = 480; view.height = 390; sky.update(1036, true); sky.update(1040, true); expect(seen).toEqual({ drawn: 3, shown: true, wide: 480 });
  sun.weather = 'dry'; sky.update(1048, true); expect(seen.shown).toBe(false);
  sun.weather = 'rain'; sky.update(1064, true); expect(seen.shown).toBe(true);
  const quiet = stage(at, true); expect(quiet.sky.update(1000, false).now.rain).toBe(.75); expect(quiet.seen.drawn).toBe(0);
  sun.weather = 'dry'; const t = sky.update(2000, false).time;
  sun.weather = 'still'; expect([2500, 3000].map((n) => sky.update(n, false).time)).toEqual([t, t]); expect(seen.shown).toBe(false);
  sun.weather = 'dry'; expect(sky.update(3016, false).time).toBe(t + 16);
  delete sun.weather;
});

test('城裡的雨聲：下雨才有一層聲音，雨停、停住、讀故事都收掉', () => {
  const node = { connect() {}, disconnect() {} }, levels: number[] = [], param = (keep: boolean) => ({ setTargetAtTime: (n: number) => { if (keep) levels.push(n); } });
  const ctx = { state: 'running', currentTime: 0, createBuffer: (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) }), createGain: () => ({ ...node, gain: param(true) }), createBiquadFilter: () => ({ ...node, frequency: param(false) }),
    createBufferSource: () => ({ ...node, playbackRate: {}, start() {}, onended() {}, stop() { this.onended(); } }) };
  const d = { ctx, live: new Set(), cache: new Map() } as unknown as Desk, audio = new TerrainAudio(() => d);
  const hear = (time: number, held: boolean, rain: number) => { audio.shower(time, held, rain); return d.live.size; };
  expect([hear(0, false, 0), hear(300, false, .4), hear(600, false, .95), hear(900, true, .95), hear(1200, false, .95), hear(1500, false, 0)]).toEqual([0, 1, 1, 0, 1, 0]);
  expect(Math.max(...levels)).toBeLessThan(.03);
});
