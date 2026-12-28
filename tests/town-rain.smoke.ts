/** Smoke：故事裡下雨，城鎮裡也在下（docs/sky.md「城鎮」）。故事表裡發生在城鎮的，一筆一筆走到那一刻去看 */
import { afterAll, expect, test } from 'bun:test';
import { Sun, sun, TURN } from '../assets/map/daylight/sun.ts';
import { skyAt, sourceOn } from '../assets/map/daylight/weather.ts';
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
import { gateOf, stopOf, type Overlay } from '../src/ui/flow.ts';
import { leadOf } from '../src/ui/useWeather.ts';
import { town } from './sky-stage.ts';

const { term, now, story } = sun;
afterAll(() => { Object.assign(sun, { term, now, story }); });

type P = SaveData['progress'];
const line = (over: object) => ({ beat: 0, at: null, ending: null, turns: [], ...over });
const table = storyWeather(), kindOf = new Map(table.map((r) => [r.id, r.kind]));
/** 一筆天氣落在哪幾座城；城區和塔跟著同一個點 */
const cities = new Map<string, Zone[]>(), questOf = new Map(quests.map((q) => [q.questId, q]));
for (const z of zones) { const at = stopOf(z).at.join(); cities.set(at, [...(cities.get(at) ?? []), z]); }
const townsOf = (r: Pick<StoryWeather, 'where'>): Zone[] => { const at = new Set(r.where.filter((w) => w.place).flatMap((w) => cities.get(w.at.join()) ?? [])); return at.size > 1 ? zones.filter((z) => at.has(z)) : [...at]; };
/** 走得進城的地方：城門口，和城的四周 */
const doors = (z: Zone): Pt[] => { const [x, y] = stopOf(z).at; return [gateOf(z), [x, y], [x - 3.6, y], [x + 3.6, y], [x, y - 3.6]]; };
const RAIN = { none: [0, 0], light: [.3, .5], some: [.7, .8], heavy: [.9, 1] } as const;

/** 四季的中午到傍晚，本來會有陣雨的時候 */
function* hours() { for (const term of ['first', 'winter', 'summer'] as const) for (const now of [7, 13.4, 14.6]) yield { term, now }; }
/** 這一刻走進這座城，畫面對不對。說不出毛病就是空的 */
function wrong(r: Pick<StoryWeather, 'rain' | 'snow' | 'still' | 'fog' | 'wind' | 'lying' | 'water' | 'fogHours'>, z: Zone): string {
  for (const at of doors(z)) for (const { term, now } of hours()) {
    sun.term = term; sun.now = now;
    const { seen, sky } = town(at), { now: w } = sky.update(1000, false), say = (what: string) => `${z.name} ${at} ${term} ${now} 點：${what}（${w.why}）`;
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
    // 正在讀的就是這一幕
    const pins = sun.story = pinsOf(p, quests, zones, undefined, at.split(' ')[0]!), now = pins.map((x) => x.id);
    if (now.join() !== before.join()) {
      for (const pin of pins) for (const z of townsOf(pin)) { if (kindOf.get(pin.id) !== 'main') continue; lit.add(pin.id); const what = wrong(pin, z); if (what) bad.push(`${at}：${pin.id}：${what}`); }
      // 下雨的那一筆結束了，同一座城接著是別的天氣，或是放晴
      for (const id of before.filter((x) => !now.includes(x))) {
        const old = table.find((r) => r.id === id);
        if (old?.kind !== 'main' || !townsOf(old).length || !old.rain || old.rain === 'none') continue;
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
  const need = (id: string) => { for (const f of questOf.get(id)?.needs ?? []) if (f.startsWith('done:')) { const n = f.split(':')[1]!; if (!story[n]?.ending && quests.some((q) => q.questId === n && q.thread !== 'main')) { need(n); put(n, { beat: 9, ending: f.split(':')[2] ?? 'a' }); } } };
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

test('支線：正在讀那一段、或走在路上跟著它的時候照支線，主線在同一座城說了別的也一樣；沒跟著就照主線；停住永遠優先', () => {
  const side = inTown.filter((r) => r.kind === 'side'), told = new Set<string>(), tried = new Set<string>(), clash = new Map<string, Set<string>>(), bad: string[] = [];
  // 每一筆在哪座城、是哪一條支線，先查一次；下面每走一步都要問
  const known = side.map((r) => { const [z] = townsOf(r) as [Zone]; return { r, z, city: stopOf(z).at, q: questOf.get(r.from![0]![0]!.split(':')[1]!)! }; });
  let halted = 0;
  for (const { at, p } of walk()) {
    const main = pinsOf(p, quests, zones).filter((x) => kindOf.get(x.id) === 'main');
    for (const { r, z, city, q } of known) {
      const over = main.filter((x) => x.where.some((w) => Math.hypot(w.at[0] - city[0], w.at[1] - city[1]) < w.r)), key = `${r.id}/${over.map((x) => x.id)}`;
      if (tried.has(key) || closedTo(z, p)) continue;
      const mine = taking(r, p), before = { ...mine, story: { ...mine.story } };
      delete before.story[q.questId];
      if (stateOf(q, before) !== 'open') continue;
      tried.add(key);
      const still = over.some((x) => x.still), under: Partial<Pin> = Object.assign({}, r, ...over.map((x) => Object.fromEntries(KEYS.filter((k) => x[k] !== undefined).map((k) => [k, x[k]]))));
      // 讀的是它：照它。沒有跟著它，在路上走：主線說了什麼就蓋過去
      for (const [lead, real] of [[q.questId, r], [null, under]] as const) {
        sun.story = pinsOf(mine, quests, zones, undefined, lead);
        const what = wrong((still ? { still: true } : { ...real, still: false }) as Parameters<typeof wrong>[0], z);
        if (what) bad.push(`${at}：${lead ? '正在讀' : '沒跟著'} ${r.id}：${what}`);
      }
      told.add(r.id); if (still) halted++;
      const lost = KEYS.filter((k) => r[k] !== undefined && under[k] !== r[k]);
      if (lost.length) { const text = `${over.map((x) => x.id)}（${lost.map((k) => `${k} ${under[k]}→${r[k]}`).join('、')}）`; clash.set(r.id, (clash.get(r.id) ?? new Set()).add(text)); }
    }
  }
  sun.story = [];
  expect(bad).toEqual([]);
  expect(side.filter((r) => !told.has(r.id)).map((r) => r.id)).toEqual([]);
  // 從前正在讀也沒有雨的四條
  const wet = side.filter((r) => r.rain && r.rain !== 'none' && [...clash.get(r.id) ?? []].some((t) => t.includes('rain none→'))).map((r) => r.id);
  console.log(`支線 ${side.length} 筆，其中 ${clash.size} 筆和主線說的不一樣，正在讀時都照支線（${wet.length} 筆是主線放晴、支線下雨：${wet.join('、')}；${halted} 次碰到停住）：\n${[...clash].map(([id, by]) => `  ${id} ← ${[...by].join('；')}`).join('\n')}`);
}, 60_000);

test('該照誰的：讀故事照那一份；戰鬥、面板、重讀先不換；放下以後照跟著的那件事，沒有就照主線', () => {
  const story = (more = {}) => leadOf({ kind: 'story', script: 'a', at: 'x', ...more } as Overlay, 'b');
  expect([story(), story({ again: true }), leadOf({ kind: 'camp' } as Overlay, 'b'), leadOf({ kind: 'bag' }, null), leadOf(null, 'b'), leadOf(null, null)]).toEqual(['a', undefined, undefined, undefined, 'b', null]);
  // 沒有天氣的那一份不會蓋過主線
  const p = { flags: ['volume-7'], story: { 'q3-black-grain': line({ at: 'x' }) } } as unknown as P;
  expect(pinsOf(p, quests, zones, undefined, 'q3-rope-toll').map((x) => x.id)).toEqual(pinsOf(p, quests, zones).map((x) => x.id));
  // 停住的地方，讀哪一條都是停住
  const [greyford] = zones.filter((z) => z.id === 'greyford'), where = [{ name: '灰渡', at: [...stopOf(greyford!).at] as [number, number], r: 10 }];
  const rows: StoryWeather[] = [{ id: '停', kind: 'main', from: [['open:a:0']], where, rain: 'none', still: true }, { id: '雨', kind: 'side', from: [['open:b:0']], where, rain: 'heavy' }];
  const both = pinsOf({ flags: [], story: { a: line({ at: 'x' }), b: line({ at: 'x' }) } } as unknown as P, [], [], rows, 'b');
  expect(both.map((x) => x.id)).toEqual(['停', '雨']);
  expect(weatherAt({ hour: 9, day: 0, mode: 'auto' }, ...where[0]!.at, both)).toMatchObject({ still: true, rain: 0 });
});

test('換天氣：三秒慢慢換，每一格都不跳；換到一半改回來也不跳；雨絲、小天空、大地圖和河水問到同一份；一說停住就停', () => {
  const s = new Sun(), z = zones.find((x) => x.id === 'millstone')!, at = gateOf(z), where = [{ name: '這裡', at: [...stopOf(z).at] as [number, number], r: 40 }];
  const pin = (id: string, more: Partial<Pin>): Pin => ({ id, where, snow: false, fog: 'none', ...more }), sunny = [pin('晴', { rain: 'none' })], pour = [pin('雨', { rain: 'heavy' })];
  Object.assign(s, { term: 'summer', now: 9 });
  let clock = 0;
  const look = () => { const layers = s.mix(clock); return skyAt({ ...s, term: s.term, now: s.now, day: 0, mode: 'auto', story: s.story, layers }, ...at); }, seen: number[] = [];
  const run = (ms: number) => { for (let t = 0; t < ms; t += 16) { clock += 16; seen.push(look().rain); } };
  // 剛打開書：直接是那個樣子
  s.tell(sunny, clock); expect(look().rain).toBe(0);
  s.tell(pour, clock); run(1500); expect(seen.at(-1)).toBeGreaterThan(.3); expect(seen.at(-1)).toBeLessThan(.7);
  s.tell(sunny, clock); run(800); s.tell(pour, clock); run(TURN + 32); expect(seen.at(-1)).toBe(.95); expect(s.mix(clock)).toBeNull();
  // 讀一句存一次，每次都是新的陣列；同一份就不重換
  s.tell([...pour], clock); expect(s.mix(clock)).toBeNull();
  s.tell(sunny, clock); run(TURN + 32); expect(seen.at(-1)).toBe(0);
  expect(Math.max(...seen.map((n, i) => (i ? Math.abs(n - seen[i - 1]!) : 0)))).toBeLessThan(.02);
  s.tell([pin('停', { rain: 'none', still: true })], clock); expect(look().still).toBe(true); expect(look().wind.force).toBe(0);
  // 換到一半，城裡的雨、小天空和河水是同一份
  s.hush(); sun.hush(); sun.term = 'summer'; sun.now = 9;
  sun.tell(sunny, 0); sun.tell(pour, performance.now() - TURN / 2);
  const { seen: drawn, sky } = town(at), now = sky.update(1000, true).now;
  expect(now.rain).toBeGreaterThan(.4); expect(now.rain).toBeLessThan(.7); expect(drawn.shown).toBe(true);
  const path = [stopOf(z).at, [stopOf(z).at[0] + 1, stopOf(z).at[1] + 1]] as unknown as readonly Pt[];
  expect(Math.abs(sourceOn(sun, path, 0).rain - now.rain)).toBeLessThan(.05);
  // 讀故事時雨絲不動，但是會跟著換大小
  const n = drawn.drawn; sun.tell(pour, 0); sun.hush(); sun.tell(pour); sky.update(1016, true); expect(drawn.drawn).toBe(n + 1); sky.update(1032, true); expect(drawn.drawn).toBe(n + 1);
  sun.hush();
});

test('沒有故事的時候，城裡和大地圖同一點、同一刻一模一樣：城門口在下，走進去也在下', () => {
  sun.term = 'summer'; sun.story = [];
  let wet = 0;
  for (const z of towns) for (const at of doors(z)) for (let hour = 12; hour < 18; hour += .1) {
    sun.now = hour;
    const { seen, sky } = town(at), { now } = sky.update(1000, false);
    expect(now).toEqual(skyAt(sun, ...at)); expect(seen.shown).toBe(now.rain > .01);
    if (seen.shown) wet++;
  }
  expect(wet).toBeGreaterThan(20);
});

test('讀故事時雨停在原地，轉向了照新的範圍補畫；故事說雨停了，不必等走動就擦掉。減少動態時雨絲畫一次就不動。停住的時候時間不走，讀完接著走', () => {
  const at = stopOf(zones.find((z) => z.id === 'three-lamps-harbor')!).at as Pt, { seen, view, sky } = town(at);
  sun.weather = 'rain'; sky.update(1000, false); sky.update(1016, false); expect(seen).toEqual({ drawn: 2, shown: true, wide: 390 });
  sky.update(1032, true); expect(seen.drawn).toBe(2);
  // 讀到一半手機轉向：照新的範圍補畫一次，不會有一塊沒有雨
  view.width = 480; view.height = 390; sky.update(1036, true); sky.update(1040, true); expect(seen).toEqual({ drawn: 3, shown: true, wide: 480 });
  sun.weather = 'dry'; sky.update(1048, true); expect(seen.shown).toBe(false);
  sun.weather = 'rain'; sky.update(1064, true); expect(seen.shown).toBe(true);
  const quiet = town(at, true); expect(quiet.sky.update(1000, false).now.rain).toBe(.75); quiet.sky.update(1016, false); quiet.sky.update(1032, false); expect(quiet.seen).toEqual({ drawn: 1, shown: true, wide: 390 });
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
