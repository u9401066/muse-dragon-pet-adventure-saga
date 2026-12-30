/** Smoke：霧、雪、大風和積雪，畫面照天氣畫（docs/sky.md「畫面」） */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { daylight, sun } from '../assets/map/daylight/sun.ts';
import { Leaflight } from '../src/ui/world/fx/leaflight.ts';
import { lyingOn, skyAt } from '../assets/map/daylight/weather.ts';
import { storyWeather } from '../scripts/story-weather.ts';
import type { StoryWeather } from '../src/content/schema.ts';
import type { Pt } from '../src/engine/realm.ts';
import { pinsOf, weatherAt, type Pin } from '../src/engine/weather.ts';
import type { SaveData } from '../src/save/types.ts';
import { defaultSave } from '../src/save/types.ts';
import { lookOf } from '../src/ui/aims.ts';
import { quests, zones } from '../src/ui/content.ts';
import { gateOf } from '../src/ui/flow.ts';
import { skyWords } from '../src/ui/SkyDial.tsx';
import { framing } from '../assets/maps/station-fit/frame.ts';
import { edgesOf } from '../assets/map/millstone/scenery.ts';
import { ceiling } from '../src/ui/world/country.ts';
import { Motes } from '../src/ui/world/fx/motes.ts';
import { gustOf, Skies } from '../src/ui/world/skies.ts';
import { LAYER, look, stage, town } from './sky-stage.ts';

const { term, now, story } = sun;
beforeAll(async () => { new Skies(stage().scene, false, LAYER.town); await import('../src/ui/world/fx/weather.ts'); await Bun.sleep(20); });
afterAll(() => { Object.assign(sun, { term, now, story }); delete sun.weather; });

type P = SaveData['progress'];
const table = storyWeather(), row = (id: string) => table.find((r) => r.id === id)!;
/** 剛好走到這一筆開始的地方 */
function reach(r: StoryWeather): P {
  const p = { ...structuredClone(defaultSave().progress), flags: [] as string[] };
  for (const token of r.from?.[0] ?? []) {
    const [kind, id, n] = token.split(':') as [string, string, string?];
    if (kind === 'flag') p.flags.push(id); else p.story[id] = { beat: Number(n ?? 0), at: kind === 'open' ? 'x' : null, ending: kind === 'done' ? 'a' : null, turns: [] } as never;
  }
  return p;
}
const pinOf = (r: StoryWeather): Pin => { const { from: _, until: __, kind: ___, ...p } = r; return p; };
const hoursOf = (r: StoryWeather) => (r.fogHours ? [(r.fogHours[0] + r.fogHours[1]) / 2] : [7, 13.4, 22]);
/** 這一點、這一刻畫了什麼。城裡和大地圖各畫一次，要一樣 */
function drawn(at: Pt) {
  const inside = town(at), out = stage(), w = skyAt(sun, ...at), skies = new Skies(out.scene, false, LAYER.kingdom);
  for (const t of [1000, 1016, 1700, 2400]) { inside.sky.update(t, false); skies.update(w, t, 700, false, look(out.view)); }
  const [a, b] = [inside, out].map((s) => ({ rain: s.seen.shown, fog: s.fog().length > 0, snow: s.snow().length > 0, gale: s.gale().length > 0 }));
  expect(a, `${at}`).toEqual(b!);
  return { ...a!, w };
}

test('故事表寫霧、雪、大風的每一筆，在那個地方、那一刻都畫得出來；寫沒有的就沒有', () => {
  const told = table.filter((r) => (r.fog && r.fog !== 'none') || r.snow || r.wind);
  expect(told.length).toBeGreaterThan(30);
  const bad: string[] = [];
  for (const r of told) {
    expect(pinsOf(reach(r), quests, zones).some((p) => p.id === r.id), r.id).toBe(true);
    sun.story = [pinOf(r)];
    for (const { at } of r.where) for (const hour of hoursOf(r)) {
      sun.now = hour; sun.term = 'winter';
      const { rain, fog, snow, gale, w } = drawn(at), say = (what: string) => bad.push(`${r.id} ${hour} 點：${what}`);
      if (r.fog && fog !== (r.fog !== 'none')) say('霧');
      if (r.snow !== undefined && snow !== r.snow) say('雪');
      if (r.wind && gale !== (r.wind === 'strong')) say('風');
      if (r.rain && rain !== (r.rain !== 'none')) say('雨');
      if (fog !== w.fog > .01 || snow !== w.snow > .01 || gale !== gustOf(w) > 0) say('畫的和天氣不一樣');
    }
  }
  expect(bad).toEqual([]);
  console.log(`霧、雪、大風共 ${told.length} 筆`);
});

test('時間停住的地方，雨、雪、霧、風全部沒有；離開那裡才又有', () => {
  sun.story = [pinOf(row('g7-greyford-still'))]; sun.now = 14; sun.term = 'winter';
  const { at } = row('g7-greyford-still').where[0]!;
  for (const extra of ['g3-harbor-storm', 'g4-road-snow', 'g3-harbor-fog'].map(row)) {
    const here = { ...pinOf(extra), where: [{ at, r: 30 }] } as Pin;
    sun.story = [here, pinOf(row('g7-greyford-still'))];
    expect(drawn(at)).toMatchObject({ rain: false, fog: false, snow: false, gale: false });
    sun.story = [here];
    const { rain, fog, snow, gale } = drawn(at); expect(rain || fog || snow || gale, extra.id).toBe(true);
  }
  sun.story = [];
});

test('讀故事時雪停在半空，轉向了照新的範圍補；減少動態時雨、雪、霧都在，但不動，也沒有橫飄的葉子', () => {
  const harbor = gateOf(zones.find((z) => z.id === 'three-lamps-harbor')!), spots = (s: ReturnType<typeof town>) => JSON.stringify([...s.bobs, ...s.things].map((o) => [o.x, o.y, o.alpha]));
  sun.weather = 'snow';
  const s = town(harbor); s.sky.update(1000, false); s.sky.update(1016, false);
  const a = spots(s); s.sky.update(1032, false); expect(spots(s)).not.toBe(a);
  const b = spots(s); s.sky.update(1048, true); s.sky.update(1064, true); expect(spots(s)).toBe(b);
  Object.assign(s.view, { width: 780, height: 390 }); s.sky.update(1080, true);
  const xs = s.bobs.map((o) => o.x), ys = s.bobs.map((o) => o.y);
  expect(Math.max(...xs)).toBeGreaterThan(700); expect(Math.max(...ys)).toBeLessThanOrEqual(200 + 390 + 20);
  for (const kind of ['rain', 'snow', 'fog', 'wind'] as const) {
    sun.weather = kind;
    const q = town(harbor, true); q.sky.update(1000, false);
    const first = spots(q), n = q.seen.drawn; for (const t of [1016, 1500, 4000]) q.sky.update(t, false);
    expect([kind, spots(q), q.seen.drawn]).toEqual([kind, first, n]);
    expect([kind, q.seen.shown, q.snow().length > 0, q.fog().length > 0, q.gale().length > 0]).toEqual([kind, kind === 'rain', kind === 'snow', kind === 'fog', false]);
  }
  delete sun.weather;
});

/** 兩格之間每一片在畫面上走了多遠；繞到另一邊的不算 */
function hops(before: number[][], after: number[][], w: number, h: number) {
  const near = (d: number, by: number) => Math.min(Math.abs(d), Math.abs(by - Math.abs(d)));
  return after.flatMap((p, i) => (p[2]! > .02 && before[i]![2]! > .02 ? [Math.hypot(near(p[0]! - before[i]![0]!, w), near(p[1]! - before[i]![1]!, h))] : []));
}
test('大地圖走近城門，鏡頭慢慢拉遠，雪、葉子、雨絲都不會一格一格亂跳', () => {
  const W = 390, H = 844, at = { x: 575 * 48, y: 632 * 48 }, gate = { at, ...at, width: 200, height: 220 }, base = framing(at.x, at.y + 900, W, H).zoom;
  for (const kind of ['snow', 'wind', 'rain'] as const) {
    const s = stage(), cam = (s.scene as unknown as { cameras: { main: { zoom: number; width: number; height: number } } }).cameras.main, skies = new Skies(s.scene, false, LAYER.kingdom);
    cam.width = W; cam.height = H; sun.weather = kind;
    let before: number[][] | null = null, far = 0, zoomed = 0;
    for (let f = 0; f < 420; f++) {
      const y = at.y + 500 - f * 1.1, { zoom } = framing(at.x, y, W, H, gate);
      if (f && Math.abs(zoom - cam.zoom) > 1e-5) zoomed++;
      cam.zoom = zoom; Object.assign(s.view, { width: W / zoom, height: H / zoom, x: at.x - W / zoom / 2, y: y - H / zoom / 2 });
      // 遊戲開了半小時才走過來
      skies.update(skyAt(sun, 575, y / 48), 1.8e6 + f * 16.7, 16.7, false, { ...look(s.view), zoom: base });
      const spots = kind === 'rain' ? s.lines().map(([a, b]) => [a * base, b * base, 1]) : [...s.bobs, ...s.things.filter((o) => /snow$|gale/.test(o.key) && o.frame)].map((o) => [(o.x - s.view.x) * zoom, (o.y - s.view.y) * zoom, o.visible ? o.alpha : 0]);
      if (before && f > 60) {
        const room = kind === 'snow' ? [70, 50] : kind === 'wind' ? [260, 80] : [32 * base, 32 * base], k = kind === 'rain' ? 1 : zoom;
        far = Math.max(far, ...hops(before, spots, W + room[0]! * k, H + room[1]! * k));
      }
      before = spots;
    }
    expect(zoomed, kind).toBeGreaterThan(200); expect([kind, far < 14, far]).toEqual([kind, true, far]);
  }
  delete sun.weather;
});

test('平常的飛絮也一樣：鏡頭拉遠時不會跳，下雨、下雪時不畫', () => {
  const W = 390, H = 844, at = { x: 575 * 48, y: 632 * 48 }, gate = { at, ...at, width: 200, height: 220 }, motes = new Motes(), air = [0xffebbf, 90, 9, 1.6] as const;
  let now: number[][] = [], before: number[][] | null = null, far = 0, last = 0, zoomed = 0;
  const pen = { fillStyle: () => pen, fillCircle: (x: number, y: number) => { now.push([x, y]); return pen; } } as never;
  for (let f = 0; f < 420; f++) {
    const y = at.y + 500 - f * 1.1, { zoom } = framing(at.x, y, W, H, gate), view = { x: at.x - W / zoom / 2, y: y - H / zoom / 2, width: W / zoom, height: H / zoom };
    now = []; motes.draw(pen, view, 1800 + f * .0167, air, true);
    const spots = now.map(([a, b]) => [(a! - view.x) * zoom, (b! - view.y) * zoom, 1]);
    if (before && Math.abs(zoom - last) > 1e-5) { zoomed++; far = Math.max(far, ...hops(before, spots, W + 20 * zoom, H + 20 * zoom)); }
    before = spots; last = zoom;
  }
  expect(now.length).toBe(26); expect(zoomed).toBeGreaterThan(200); expect([far < 8, far]).toEqual([true, far]);
  now = []; motes.draw(pen, { x: 0, y: 0, width: W, height: H }, 1810, air, false); expect(now.length).toBe(0);
});

test('大風雨開了半小時，風向慢慢變，雨絲照樣沿著畫出來的斜度走', () => {
  const s = stage(), skies = new Skies(s.scene, false, LAYER.kingdom), w = 390 + 60, h = 780 + 32, slopes: number[] = [];
  let before: [number, number, number, number][] = [];
  for (let f = 0; f < 4000; f++) {
    const dx = .55 + .4 * Math.sin(f / 700);
    skies.update({ rain: .95, snow: 0, fog: 0, cloud: 1, ground: 'wet', wind: { dx, dy: 0, force: .95 }, still: false, why: '' }, 1.8e6 + f * 16.7, 16.7, false, look(s.view));
    const now = s.lines();
    if (f > 3000 && f % 50 === 1) now.forEach(([a, b, c, d], i) => { const p = before[i]!, dy = b - p[1]; let x = a - p[0]; x -= Math.round(x / w) * w; if (dy > 0 && dy < h / 2) slopes.push(Math.abs(x / dy - (c - a) / (d - b))); });
    before = now;
  }
  expect(slopes.length).toBeGreaterThan(500); expect(Math.max(...slopes)).toBeLessThan(.02);
});

test('走進來時已經起霧、下雪，馬上就是那麼濃；讀到一半才開始的，從沒有慢慢聚', () => {
  const w = { rain: 0, snow: 0, fog: 0, cloud: 0, ground: 'dry' as const, wind: { dx: 1, dy: 0, force: .2 }, still: false, why: '' };
  for (const [late, fogs, flakes] of [[false, .85, 60], [true, .1, 20]] as const) {
    const s = stage(), skies = new Skies(s.scene, false, LAYER.town);
    if (late) for (let t = 0; t < 320; t += 16) skies.update(w, t, 16, false, look(s.view));
    skies.update({ ...w, fog: .85, snow: .7 }, 400, 16, false, look(s.view));
    const fog = s.fog()[0]?.alpha ?? 0, snow = s.bobs.filter((o) => o.alpha > .02).length;
    expect([late, late ? fog < fogs : fog === fogs, late ? snow < flakes : snow > flakes]).toEqual([late, true, true]);
  }
});

test('減少動態時失名者照樣會走，霧跟著牠讓開；都沒動就沿用上一張', () => {
  sun.weather = 'fog';
  const s = stage(), skies = new Skies(s.scene, true, LAYER.kingdom), at = { x: s.view.x + 50, y: s.view.y + 100 };
  const step = (t: number) => skies.update(skyAt(sun, 575, 632), t, 16, false, { ...look(s.view), spots: () => [[at.x, at.y, 70, .84]] });
  step(0); step(16); step(32); expect(s.redone.fogs).toBe(1);
  for (let i = 1; i <= 10; i++) { at.x += 8; step(32 + i * 16); }
  expect(s.redone.fogs).toBe(11);
  delete sun.weather;
});

test('沒有故事時，再陡的山坡、哪個鐘點都不算大風', () => {
  let most = 0;
  for (const hour of [1, 7, 10, 12.4, 13, 14, 18, 22]) for (let x = 4; x < 1300; x += 9) for (let y = 4; y < 1500; y += 9) most = Math.max(most, gustOf(weatherAt({ hour, day: 3, term: 'first', mode: 'auto' }, x, y, [])));
  expect(most).toBe(0);
});

test('誰在誰上面：人物和白蝕、霧、失名者的光圈、雨雪、夜色、名牌和標記；屋裡沒有天氣，只說「外面」', async () => {
  const read = (f: string) => Bun.file(new URL(`../src/ui/world/${f}`, import.meta.url)).text(), [kingdom, zone] = [await read('KingdomScene.ts'), await read('ZoneScene.ts')];
  const { fog, over, fall } = LAYER.kingdom, blank = Number(/blank\.image\.setDepth\((\d+)\)/.exec(kingdom)![1]);
  expect([blank, fog, over, fall, 89995]).toEqual([blank, fog, over, fall, 89995].sort((a, b) => a - b));
  // 城裡的人和房子照腳底的位置排，最高的一座鎮也不到四千；名牌、箭頭都在九萬一以上
  expect(Math.max(...zones.map((z) => z.rows.length * 48))).toBeLessThan(LAYER.town.fog);
  expect([90000, LAYER.town.fog, LAYER.town.over, LAYER.town.fall, 90002]).toEqual([90000, LAYER.town.fog, LAYER.town.over, LAYER.town.fall, 90002].sort((a, b) => a - b));
  expect(zone).toMatch(/this\.sky = room \? null : new TownSky/);
  const at = gateOf(zones.find((z) => z.id === 'three-lamps-harbor')!), noon = new Date(2026, 11, 26, 9, 0);
  for (const [kind, out, room] of [['fog', '這裡正在起霧', '外面正在起霧'], ['snow', '這裡正在下雪', '外面正在下雪'], ['wind', '這裡正在颳大風', '外面正在颳大風'], ['rain', '這裡正在下雨', '外面正在下雨']] as const) {
    sun.weather = kind; const w = skyAt(sun, ...at);
    expect([skyWords(12, noon, w), skyWords(12, noon, w, true)].map((s, i) => s.includes([out, room][i]!))).toEqual([true, true]);
  }
  delete sun.weather;
});

test('故事說積了雪的鎮，走進去是雪地；融了就不是。大地圖問得到有多少', () => {
  const lying = table.filter((r) => r.lying), wild = lying.flatMap((r) => zones.filter((z) => !z.ground && r.where.some((w) => Math.hypot(w.at[0] - gateOf(z)[0], w.at[1] - gateOf(z)[1]) < w.r)).map((z) => [r, z] as const));
  expect(new Set(wild.map(([, z]) => z.id)).size).toBeGreaterThan(3);
  sun.term = undefined;
  for (const [r, z] of wild) {
    const p = reach(r); expect([r.id, z.id, lookOf(z, p).map.ground]).toEqual([r.id, z.id, 'snow']);
    expect(lookOf(z, defaultSave().progress).map.ground).toBeUndefined();
    expect(edgesOf({ ...z, ground: 'snow' })).toEqual(edgesOf(z).includes('reed') ? ['reed'] : edgesOf(z).filter((id) => id !== 'lily'));
    expect(lyingOn({ ...sun, story: [pinOf(r)] } as never, ...r.where[0]!.at)).toBe(1);
  }
  expect(lyingOn({ ...sun, story: [] } as never, 575, 632)).toBe(0);
});

test('地名停在任務牌、座標和小天空下面；左右走、換一塊碰到，都不會忽然跳', () => {
  // 320 寬的手機：任務牌的底邊 72，左上座標和已存檔，右上小天空，還有畫面下面的按鈕
  const top = 72, info = { left: 10, right: 212, top: 78, bottom: 112 }, dial = { left: 218, right: 310, top: 78, bottom: 140 }, button = { left: 0, right: 320, top: 500, bottom: 560 };
  for (const half of [22, 32, 60]) {
    let before = NaN;
    for (let x = -80; x < 400; x++) {
      const y = ceiling(x - half, x + half, top, [info, dial, button]);
      if (x + half > info.left + 4 && x - half < info.right - 4) expect([half, x, y >= info.bottom]).toEqual([half, x, true]);
      if (x + half > dial.left + 4 && x - half < dial.right - 4) expect([half, x, y >= dial.bottom]).toEqual([half, x, true]);
      expect(y).toBeLessThanOrEqual(dial.bottom);
      if (x > -80) expect([half, x, Math.abs(y - before) < 5]).toEqual([half, x, true]);
      before = y;
    }
  }
  expect(ceiling(100, 160, top, [button])).toBe(top);
});

test('雲影、陽光和夜裡的燈，透明度不會剛好是零：Phaser 會把那一點整個丟掉，草地上就是一格一格的色塊', async () => {
  const read = (f: string) => Bun.file(new URL(`../src/ui/world/fx/${f}.ts`, import.meta.url)).text();
  expect(await read('clouds')).toMatch(/max\([^;]+, 0\.012\)/);
  expect(await read('night')).toMatch(/max\([^;]+min\(glow, 0\.012\)\)/);
});

test('沒有 WebGL 或雲海還沒畫出來時，說雲海是 0，黃昏的天色才不會跟著調淡', () => {
  const s = stage(), skies = new Skies(s.scene, false, LAYER.kingdom), shore = { k: 1, unit: 48, at: () => 0, feet: () => [] };
  expect(skies.sea).toBe(0);
  skies.update({ rain: 0, snow: 0, fog: .9, cloud: 0, ground: 'dry', wind: { dx: 1, dy: 0, force: .2 }, still: false, why: '' }, 16, 16, false, { ...look(s.view), shore });
  expect([skies.sea, s.fog().length]).toEqual([0, 1]);
});

test('林下的光和落葉跟著樹位，夜晚、下雨與卸磚都收起來',()=>{
  const flecks=new Leaflight(), dots:number[]=[];
  const pen={fillStyle(){return this;},fillTriangle(){dots.push(1);},fillEllipse(){dots.push(2);}} as never;
  const tree={x:120,y:180,displayHeight:120,displayWidth:170,alpha:1,visible:true,active:true,
    getData:()=>.2,texture:{key:'land-banyan-24-312'}};
  const sky={rain:0,snow:0,cloud:0,fog:0,wind:{force:.3,dx:1,dy:0}};
  let samples=0;
  const feet=()=>{samples++;return [tree] as never;};
  flecks.draw(pen,0,daylight(12),sky,true,feet);
  expect(dots.filter(n=>n===1)).toHaveLength(3);
  dots.length=0;
  tree.active=false;
  flecks.draw(pen,.1,daylight(12),sky,true,feet);
  expect(samples).toBe(1);
  tree.active=true;
  flecks.draw(pen,1,daylight(23),sky,true,feet);
  flecks.draw(pen,2,daylight(12),{...sky,rain:.1},true,feet);
  flecks.draw(pen,3,daylight(12),{...sky,snow:.1},true,feet);
  expect(dots).toHaveLength(0);
  flecks.draw(pen,4,daylight(12),sky,true,()=>[]);
  expect(dots).toHaveLength(0);
});
