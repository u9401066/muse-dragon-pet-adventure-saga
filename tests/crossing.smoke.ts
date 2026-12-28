/** 換地圖：先備好、再蓋上遮幕、最後才換場。半路改變主意、下載失敗、戰鬥插進來都不留下東西 */
import { inCreek } from '../src/engine/landform/streams.ts';
import type { Realm } from '../src/engine/realm.ts';
import './kit/phaser.ts';
import { afterEach, expect, test } from 'bun:test';
import type Phaser from 'phaser';
import type { Zone } from '../src/content/schema.ts';
import { TownSheets } from '../assets/map/town048/stream.ts';
import { Crossing, unmoved, type Live } from '../src/ui/crossing.ts';
import millstone from '../src/content/maps/millstone.json';
import { FADE, Veil } from '../src/ui/world/veil.ts';
import { giveBack, lend } from './kit/borrow.ts';
import { pass, run, settle, start, stop, through } from './kit/clock.ts';

// 看時間的幾條都先 stop()：備料、遮幕、隔多久再按，由測試自己撥
afterEach(() => { start(); giveBack(); });

const town = millstone as unknown as Zone, other = { ...town, id: 'everlight' }, nap = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/** 假的貼圖庫：只記得有哪些名字 */
function shelf() {
  const keys = new Set<string>();
  return { keys, exists: (k: string) => keys.has(k), remove: (k: string) => keys.delete(k), addImage: (k: string) => { keys.add(k); return null; } };
}
function cloth(quiet = false) {
  const style = { opacity: '0', transition: '' }, seen: string[] = [];
  return { style, seen, veil: new Veil({ style, settle() {} }, () => quiet, () => seen.push('掀開')) };
}

test('遮幕完全蓋住才換場，掀開只掀一次', async () => {
  stop();
  const { style, seen, veil } = cloth(), said: boolean[] = []; void veil.shut().then((down) => said.push(down));
  await pass(FADE - 1); expect(said).toEqual([]);
  await pass(300 - FADE); expect(said).toEqual([true]);
  expect(style).toMatchObject({ opacity: '1' }); expect(style.transition).toContain('opacity');
  veil.lift(); veil.lift();
  expect(style.opacity).toBe('0'); expect(seen).toEqual(['掀開']);
});

test('減少動態時不蓋遮幕，也不多等', async () => {
  stop();
  const { style, veil } = cloth(true), said: boolean[] = []; void veil.shut().then((down) => said.push(down));
  await settle(); expect(said).toEqual([false]);
  expect(style).toEqual({ opacity: '0', transition: '' });
});

test('蓋到一半遇敵，遮幕先掀開，不能再當成蓋住了', async () => {
  stop();
  const { style, veil } = cloth(), job = veil.shut();
  veil.lift();
  expect(await through(job)).toBe(false);
  expect(style.opacity).toBe('0');
});

async function street() {
  const { ZoneScene } = await import('../src/ui/world/ZoneScene.ts'), { Slabs } = await import('../src/ui/world/board.ts'), { finishedFor } = await import('../assets/map/town048/floor.ts');
  const textures = shelf(), scene = new ZoneScene() as unknown as {
    textures: unknown; props: { clear(): void }; early: string; draft: { peek(z: Zone): { done: string; width: number } | null; prepare: (...a: unknown[]) => Promise<void> };
    prepareFloor(z: Zone | undefined, ready: Promise<void>): Promise<void>; finishAhead(z: Zone, free: boolean): Promise<void>; forget(): void; pave(z: Zone): Generator<void, unknown>; finish(s: { done: string }, z: Zone, free: boolean): Generator<void>;
  };
  let sheets = 0, done = 0;
  scene.textures = textures;
  scene.props = { clear: () => { for (const k of [...textures.keys]) if (k.startsWith('地-')) textures.keys.delete(k); } };
  // 只看先後，不真的畫
  scene.pave = function* () { yield; sheets++; return new Slabs([]); };
  scene.finish = function* (s, z, free) { s.done = '畫到一半'; for (let i = 0; i < 40; i++) { const t = performance.now(); while (performance.now() - t < 1); if (free) textures.keys.add(`地-${z.id}-${i}`); done++; yield; } s.done = finishedFor(z); };
  return { scene, textures, finishedFor, get sheets() { return sheets; }, get done() { return done; } };
}

test('地面先收好尾、登記好；又換了目的地，前一座鎮的一張都不留', async () => {
  const s = await street();
  await s.scene.prepareFloor(town, Promise.resolve());
  await s.scene.finishAhead(town, true);
  expect(s.textures.keys.size).toBe(40);
  expect(s.scene.early).toBe(s.finishedFor(town));
  await s.scene.prepareFloor(other, Promise.resolve());
  expect(s.textures.keys.size).toBe(0);
  // 畫到一半又按了別的地方
  const job = s.scene.finishAhead(other, true);
  s.scene.forget();
  await job;
  expect(s.textures.keys.size).toBeLessThan(40);
  expect(s.scene.early).toBe('');
});

test('還站在另一座鎮上時只畫好，不登記；人物換了位置就不算數', async () => {
  const s = await street();
  await s.scene.prepareFloor(town, Promise.resolve());
  await s.scene.finishAhead(town, false);
  expect(s.textures.keys.size).toBe(0);
  expect(s.scene.early).toBe('');
  expect(s.scene.draft.peek(town)!.done).toBe(s.finishedFor(town));
  // 再收尾一次不會疊上兩層
  const { done } = s; await s.scene.finishAhead(town, false); expect(s.done).toBe(done);
  const [first, ...rest] = town.objects;
  expect(s.finishedFor({ ...town, objects: [{ ...first!, at: [first!.at[0] + 1, first!.at[1]] }, ...rest] })).not.toBe(s.finishedFor(town));
});

test('材質沒有下載成功，下一次照樣備得好', async () => {
  const s = await street();
  await expect(s.scene.prepareFloor(town, Promise.reject(new Error('斷線')))).rejects.toThrow('斷線');
  await nap(0);
  await s.scene.finishAhead(town, true);
  expect(s.textures.keys.size).toBe(0);
  await s.scene.prepareFloor(town, Promise.resolve());
  await s.scene.finishAhead(town, true);
  expect(s.textures.keys.size).toBe(40);
});

/** 假的世界：只留換場的規則 */
declare class ZoneSide { approach(d: never, live?: Live, rest?: Promise<unknown>): Promise<void>; kingdom(d: never): void; stay(): void }
async function world(open: 'zone' | 'kingdom' | null, broken = false) {
  stop();
  const { World } = await import('../src/ui/world/index.ts'), log: string[] = [], { veil } = cloth(), textures = shelf();
  let after: (() => void) | undefined;
  const kingdom = { floor: async () => { log.push('畫地面'); await nap(5); if (broken) throw new Error('斷線'); }, ahead: async () => { log.push('排樹'); await nap(5); }, hang: async () => { log.push('搬圖'); }, forget: () => log.push('收掉') };
  const scenes: Record<string, unknown> = { kingdom, zone: { forget: () => log.push('收掉小鎮') } };
  const w = Object.assign(Object.create(World.prototype), {
    dpr: 1, place: open, veil: Object.assign(veil, { lifted: () => log.push('掀開') }), nap: { stir: () => log.push('動') }, battleImages: { cancel() {} }, towns: { plan() {}, afterSwitch: () => () => {} },
    game: {
      textures, loop: { sleep: () => log.push('停住') }, events: { once: (_: string, f: () => void) => { after = f; } },
      scene: { getScene: (k: string) => scenes[k], isActive: (k: string) => k === open, isSleeping: () => false, stop: () => {}, start: (k: string) => log.push('換場 ' + k) },
    },
  }) as InstanceType<typeof ZoneSide>;
  return { w, log, veil, frame: () => after?.() };
}

test('出城：舊畫面先停住，快備好才蓋遮幕，蓋住了才換場，第一格畫好才掀開', async () => {
  const { w, log, frame, veil } = await world('zone'), shut = veil.shut.bind(veil);
  veil.shut = () => { log.push('蓋上'); return shut(); };
  await through(w.approach({} as never));
  expect(log).toEqual(['動', '停住', '畫地面', '排樹', '蓋上', '搬圖']);
  expect(veil.down).toBe(true);
  w.kingdom({} as never);
  expect(log.slice(6)).toEqual(['動', '收掉小鎮', '換場 kingdom']);
  frame();
  expect(log.at(-1)).toBe('掀開');
});

/** 真的換場規則、真的午睡、真的事件；迴圈照 Phaser 的規矩：醒來當場多跑一格，大地圖每 140 毫秒回報一次位置 */
async function coach() {
  stop();
  const { World } = await import('../src/ui/world/index.ts'), { Nap } = await import('../src/ui/world/nap.ts'), { emit, on } = await import('../src/ui/world/link.ts');
  const HERE: [number, number] = [590, 1106.6], active = new Set(['kingdom']), after: (() => void)[] = [], at = { current: HERE };
  let stood = HERE, awake = true, due = false, frames = 0;
  const frame = () => {
    frames++;
    if (active.has('kingdom') && due) emit('travel', { lat: 0, lon: 0, terrain: '大道', at: stood } as never);
    for (const f of after.splice(0)) f();
  };
  const loop = { get running() { return awake; }, resetDelta() {}, sleep: () => { awake = false; due = true; }, wake: () => { awake = true; frame(); } };
  const off = on('travel', (t) => { at.current = t.at; }), { veil } = cloth(), blank = { forget() {} };
  const scenes: Record<string, unknown> = {
    kingdom: { ...blank, floor: async () => {}, ahead: async () => {}, hang: async () => {} },
    zone: { ...blank, prepareFloor: async () => {}, finishAhead: async () => {}, adorn: async () => {}, horizon: async () => {} },
  };
  const w = Object.assign(Object.create(World.prototype), {
    dpr: 1, place: 'kingdom', veil, nap: new Nap(loop, () => active.has('battle')), battleImages: { cancel() {} }, towns: new TownSheets(), lists: new Map(), party: async () => {}, faces: async () => {}, sheets: async () => {},
    game: {
      textures: shelf(), loop, events: { once: (_: string, f: () => void) => after.push(f) },
      scene: {
        getScene: (k: string) => scenes[k], isActive: (k: string) => active.has(k), isSleeping: () => false, stop: (k: string) => active.delete(k), wake: (k: string) => active.add(k),
        start: (k: string, d: { at: [number, number] }) => { active.add(k); if (k === 'kingdom') stood = d.at; },
      },
    },
  }) as { prepare(s: string[], z: Zone, now: object): Promise<void>; approach(d: object): Promise<void>; kingdom(d: object): void; zone(d: object): void; endBattle(): void };
  return { w, at, active, veil, off, frame, asleep: () => !awake, frames: () => frames, fight: () => { active.delete('kingdom'); active.add('battle'); } };
}

test.each([['搭驛馬', false], ['野外落敗回城', true]] as const)('%s：迴圈停著、舊大地圖正好要回報時換場，位置仍是新城外', async (_, fought) => {
  const c = await coach(), GATE: [number, number] = [600, 802.4];
  try {
    if (fought) { c.fight(); c.w.endBattle(); }
    await through(c.w.prepare(['camphor'], other, { map: other }));
    expect(c.asleep()).toBe(true);
    // 和 useTravel.ts 的 ride、useBattle.ts 的 retreat 一樣：先改位置，再換場
    c.at.current = GATE; c.w.zone({ zone: other });
    c.frame(); c.frame();
    expect(c.at.current).toEqual(GATE);
    expect([...c.active]).toEqual(['zone']);
    expect(c.asleep()).toBe(false);
    expect(c.veil.down).toBe(false);
  } finally { c.off(); }
});

test('在大道上用物品回家：從大地圖換到大地圖，也不會寫回原地', async () => {
  const c = await coach(), HOME: [number, number] = [575, 635];
  try {
    await through(c.w.approach({ at: HOME }));
    expect(c.asleep()).toBe(true);
    c.at.current = HOME; c.w.kingdom({ at: HOME });
    expect(c.at.current).toEqual(HOME);
    c.frame();
    expect(c.at.current).toEqual(HOME);
    expect([...c.active]).toEqual(['kingdom']);
  } finally { c.off(); }
});

test('第一次出城：地面先畫；樹石還在下載時，舊畫面接著動，也不先蓋黑', async () => {
  const { w, log, veil } = await world('zone');
  let come = () => {};
  const job = w.approach({} as never, () => true, new Promise<void>((ok) => { come = ok; }));
  await run(30);
  expect(log).toEqual(['動', '停住', '畫地面', '動']);
  expect(veil.down).toBe(false);
  come(); await through(job);
  expect(log.slice(4)).toEqual(['停住', '排樹', '搬圖']);
});

test('備料出錯：馬上掀開，不讓孩子對著黑幕', async () => {
  const { w, log } = await world('zone', true);
  expect(await through(w.approach({} as never)).catch(String)).toContain('斷線');
  expect(log).toEqual(['動', '停住', '畫地面', '動']);
});

test('大地圖還開著就不先登記地磚；改變主意要掀開並收掉', async () => {
  const { w, log } = await world('kingdom');
  await through(w.approach({} as never));
  expect(log).not.toContain('搬圖');
  w.stay();
  expect(log.slice(-4)).toEqual(['掀開', '動', '收掉', '收掉小鎮']);
});

test('先備好的地磚和地標：交給場景就不再記著，沒用到就連貼圖一起收', async () => {
  const { Stock } = await import('../src/ui/world/survey.ts'), stock = new Stock(), textures = shelf();
  const load = () => {
    stock.plan = { hang: (t: typeof textures, key: string) => t.keys.add('soil-' + key) } as never;
    stock.soil.set('1/2', {} as never); stock.soil.set('1/3', {} as never); stock.art.set('land-inn', {} as never);
  };
  load(); textures.keys.add('land-inn');
  for (const _ of stock.hang(textures as never, [])) { /* 一次一張 */ }
  expect([...stock.hung]).toEqual(['soil-1/2', 'soil-1/3']);
  stock.clear(textures as never);
  // 原來就在的不能動
  expect([...textures.keys]).toEqual(['land-inn']);
  load(); for (const _ of stock.hang(textures as never, [])) { /* 一次一張 */ }
  stock.forget(); stock.clear(textures as never);
  expect(textures.keys.size).toBe(3);
});

test('同一張圖兩個名字共用一份貼圖，最後一個收掉才還給顯示卡', async () => {
  const { mount } = await import('../src/ui/world/sheet.ts'), held = new Map<string, { source: Phaser.Textures.TextureSource[] }>();
  let made = 0; const gone: unknown[] = [];
  const textures = {
    exists: (k: string) => held.has(k), get: (k: string) => held.get(k), remove: (k: string) => { held.get(k)!.source[0]!.destroy(); held.delete(k); },
    addImage(k: string, img: { gl?: boolean }) {
      const glTexture = img.gl ? img : { gl: true, id: ++made };
      const source = { image: img, source: img, glTexture, destroy(this: { glTexture: unknown }) { if (this.glTexture) gone.push(this.glTexture); this.glTexture = null; } };
      const texture = { source: [source] } as never; held.set(k, texture); return texture;
    },
  } as unknown as Phaser.Textures.TextureManager, img = {} as HTMLImageElement;
  mount(textures, 'house-1', img); mount(textures, 'house-1-lit', img); mount(textures, 'house-1-old', img);
  expect(made).toBe(1);
  expect(textures.get('house-1-lit').source[0]!.image).toBe(img as never);
  textures.remove('house-1'); textures.remove('house-1-old');
  expect(gone).toEqual([]);
  textures.remove('house-1-lit');
  expect(gone.length).toBe(1);
});

test('正式縮圖到了就不搬墨線圖，缺的那一隻才搬', async () => {
  const { w } = await world('zone'), asked: string[][] = [], secret = w as unknown as { inks(ids: string[]): Promise<void>; faces(s: string[], z: object, c: string[], r: Promise<unknown>): Promise<void>; game: { textures: ReturnType<typeof shelf> } };
  secret.inks = async (ids) => { asked.push(ids); };
  const zone = { id: 'three-lamps-harbor', objects: [{ id: 'a', foe: 'net-crab' }, { id: 'b', foe: 'hollow-armor' }] };
  for (const k of ['map-net-crab-blank', 'map-hollow-armor-restored']) secret.game.textures.keys.add(k);
  await through(secret.faces(['net-crab-blank'], zone, ['b'], Promise.resolve()));
  expect(asked.at(-1)).toEqual([]);
  secret.game.textures.keys.delete('map-net-crab-blank');
  await through(secret.faces(['net-crab-blank'], zone, ['b'], Promise.resolve()));
  expect(asked.at(-1)).toEqual(['net-crab']);
});

/** 真的換場規則、真的貼圖名單、真的「一次一趟」，只有下載和畫圖是假的 */
async function trips(place: 'zone' | 'kingdom') {
  stop();
  const { World } = await import('../src/ui/world/index.ts'), keys = new Set<string>(), after: (() => void)[] = [], log: string[] = [], active = new Set<string>([place]), painted = new Map<string, number>();
  const { veil } = cloth(), towns = new TownSheets();
  const scenes: Record<string, unknown> = {
    kingdom: { floor: () => nap(40), ahead: () => nap(20), hang: async () => {}, forget() {} },
    zone: { forget() {}, again() {}, prepareFloor: (z: Zone, ready: Promise<void>) => { painted.set(z.id, (painted.get(z.id) ?? 0) + 1); return ready; }, finishAhead: () => nap(40), adorn: async () => {}, horizon: async () => {} },
  };
  const w = Object.assign(Object.create(World.prototype), {
    dpr: 1, place, veil, nap: { stir() {} }, battleImages: { cancel() {} }, towns, lists: new Map(), party: async () => {}, faces: async () => {},
    sheets: async (list: string[]) => { await nap(120); for (const k of list) { keys.add(k); towns.added(k); } },
    game: {
      textures: { exists: (k: string) => keys.has(k), remove: (k: string) => keys.delete(k) }, loop: { sleep() {} }, events: { once: (_: string, f: () => void) => after.push(f) },
      scene: { getScene: (k: string) => scenes[k], isActive: (k: string) => active.has(k), isSleeping: () => false, stop: (k: string) => active.delete(k), start: (k: string) => { active.add(k); log.push(k); } },
    },
  }) as { approach(d: object, live: Live): Promise<void>; prepare(s: string[], z: Zone, now: object, live: Live): Promise<void>; kingdom(d: object): void; zone(d: object): void; stay(): void };
  const frame = () => { for (const f of after.splice(0)) f(); }, cross = new Crossing(() => w.stay());
  const jobs: Promise<unknown>[] = [], ready = (job: () => Promise<unknown>, then: () => void) => { jobs.push(job().then(then)); };
  return {
    keys, log, painted, veil,
    leave: () => cross.go('kingdom', ready, (live) => w.approach({}, live), () => { w.kingdom({}); frame(); }),
    enter: (z: Zone) => cross.go(z.id, ready, (live) => w.prepare(['camphor'], z, { map: z }, live), () => { w.zone({ zone: z }); frame(); }),
    /** 進場以後再多畫一格，等全部的工作都停下來 */
    rest: async () => { for (let n = 0; n < jobs.length; n++) await through(jobs[n]!, 5); await run(250); frame(); },
  };
}
const { zoneSheets } = await import('../src/ui/world/props.ts'), needed = zoneSheets(['camphor']);

test.each([0, 40, 90])('按了離開，%i 毫秒以後又按走進：只進新的地區，圖一張都沒少', async (wait) => {
  const t = await trips('zone');
  t.leave(); await run(wait); t.enter(other); await t.rest();
  expect(t.log).toEqual(['zone']);
  expect(needed.length).toBeGreaterThan(5);
  expect(needed.filter((k) => !t.keys.has(k))).toEqual([]);
  expect(t.veil.down).toBe(false);
});

test.each([0, 60, 150])('按了走進，%i 毫秒以後又按離開：只到大地圖，前一趟的遮幕不會再蓋上來', async (wait) => {
  const t = await trips('zone');
  t.enter(other); await run(wait); t.leave(); await t.rest();
  expect(t.log).toEqual(['kingdom']);
  expect(t.veil.down).toBe(false);
});

test.each([30, 150])('同一顆「走進」隔 %i 毫秒再按：沿用同一趟，不重畫地面，也只進場一次', async (wait) => {
  const t = await trips('kingdom');
  t.enter(town); await run(wait); t.enter(town); await t.rest();
  expect(t.log).toEqual(['zone']);
  expect(t.painted.get(town.id)).toBe(1);
  // 進去以後出來，還可以再進去一次
  t.leave(); await t.rest(); t.enter(town); await t.rest();
  expect(t.log).toEqual(['zone', 'kingdom', 'zone']);
  expect(needed.filter((k) => !t.keys.has(k))).toEqual([]);
});

test('作廢的那一趟：後來才斷線也不吵；失敗的那一趟還可以再試一次', async () => {
  stop();
  const dropped: string[] = [], done: string[] = [], failed: string[] = [], trip = new Crossing(() => dropped.push('收掉'));
  const ready = (job: () => Promise<unknown>, then: () => void) => void job().then(then, (e: Error) => failed.push(e.message));
  let live: Live = () => true;
  trip.go('甲', ready, async (l) => { live = l; await nap(20); throw new Error('甲斷線'); }, () => done.push('甲'));
  trip.go('乙', ready, async () => { await nap(5); throw new Error('乙斷線'); }, () => done.push('乙'));
  expect(live()).toBe(false); expect(dropped).toEqual(['收掉']);
  await run(40);
  expect([done, failed]).toEqual([[], ['乙斷線']]);
  trip.go('乙', ready, async () => {}, () => done.push('乙'));
  await settle();
  trip.go('丙', ready, async () => { await nap(5); }, () => done.push('丙'));
  trip.cancel();
  await run(10);
  expect(done).toEqual(['乙']);
});

test('備料的時候遇敵、開了別的面板或換了書，就留在原地', () => {
  const page = { kind: 'panel' }, was = { spot: 'zone', zone: town, book: 1, page };
  expect(unmoved(was, { ...was })).toBe(true);
  expect(unmoved(was, { ...was, page: null })).toBe(true);
  for (const now of [{ page: { kind: 'battle' } }, { zone: other }, { book: 2 }, { spot: 'title' }]) expect(unmoved(was, { ...was, ...now })).toBe(false);
});

test('隊伍的圖抓到一半斷線：下次換地圖會再抓一次', async () => {
  const { World } = await import('../src/ui/world/index.ts');
  let tries = 0;
  const w = Object.assign(Object.create(World.prototype), { basics: null, game: { textures: { exists: () => true } }, sheets: async () => { if (!tries++) throw new Error('斷線'); } }) as { party(): Promise<unknown> };
  expect(await w.party().catch((e: Error) => e.message)).toBe('斷線');
  await w.party(); await w.party();
  expect(tries).toBe(2);
});

test('同一座鎮重新進場，地面和拼好的房子留著；換一座就照舊收掉', async () => {
  const { ZoneScene } = await import('../src/ui/world/ZoneScene.ts');
  const s = Object.assign(new ZoneScene(), { ready: true, d: { zone: town } }) as unknown as { passing: boolean; again(z: Zone): void };
  s.again(other); expect(s.passing).toBe(false);
  s.again({ ...town }); expect(s.passing).toBe(true);
});

/** 畫布只要拿得到就好，這裡不真的畫 */
const paper = () => ({ width: 0, height: 0, getContext: () => null });
/** 借一張假的 document 來勘地 */
async function plot(work: (tools: Pick<typeof import('../src/ui/world/survey.ts'), 'survey' | 'nursery' | 'tallOf'> & { giants: typeof import('../src/ui/world/exploration.ts').giants; r: Realm }) => void) {
  lend('document', { createElement: paper });
  const [{ survey, nursery, tallOf }, { realm }, { giants }] = await Promise.all([import('../src/ui/world/survey.ts'), import('../src/ui/realm.ts'), import('../src/ui/world/exploration.ts')]);
  work({ survey, nursery, tallOf, giants, r: realm().retreat(4) });
}

test('勘地：同一個大區沿用同一份，換了大區就重來；圖後來才到，樹石要重新排', () => plot(({ survey, r }) => {
  const pic = { width: 100, height: 100, naturalWidth: 100, naturalHeight: 100 } as HTMLImageElement;
  const art: Record<string, HTMLImageElement> = {}, first = survey(r, art, 1);
  expect(survey(r, art, 1)).toBe(first);
  const second = survey(r, art, 2);
  expect(second).not.toBe(first);
  // 長明城外的農舍：木料的圖還沒到，先排的那一次沒有；到了以後不能沿用舊的
  const [x, y] = r.k.center.at, keys = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => `${Math.floor(x * 48 / 512) + dx}/${Math.floor(y * 48 / 512) + dy}`));
  const all = () => keys.flatMap((k) => second.sow(k, second.fixtures)).map((g) => g.key);
  expect(all()).not.toContain('logs');
  art.logs = pic;
  expect(all()).toContain('logs');
}));

test('城門口和小站旁擺的東西都在岸上：灰渡的木桶、纜繩不能泡在河裡', () => plot(({ survey, r }) => {
  const before = r.faded; r.retreat(4);
  try {
    const wet = survey(r, {}, 4).fixtures.filter((f) => r.isLand(f.x / 48, f.y / 48) && [-.4, 0, .4].some((d) => { const u = (f.x + d * (f.width ?? 100)) / 48, v = f.y / 48; return inCreek(u, v) || !r.dryGround(u, v); }));
    expect(wet.map((f) => f.key)).toEqual([]);
  } finally { r.retreat(before); }
}));

test('巨木、導引石堆、校場和借景都在勘地裡；樹石不留在顯示卡', () => plot(({ survey, nursery, tallOf, giants, r }) => {
  const plan = survey(r, {}, 3), S = 48;
  expect(plan.fixtures.filter((f) => giants.some(g => f.key === g.key && f.x === g.root[0]*S && f.y === g.root[1]*S)).map(tallOf)).toEqual(giants.map((g) => expect.closeTo(g.size, 5)) as never);
  expect(plan.fixtures.some((f) => f.key.startsWith('forest-cairn-'))).toBe(true);
  const field = plan.fixtures.find((f) => f.key === 'relief-knights')!;
  expect(field.gate).toBeUndefined(); expect(plan.walls.some(([g]) => g.x === field.x && g.y === field.y)).toBe(false);
  // 走到巨木底下，鏡頭往上移，看得見樹冠
  const [a, b] = giants[0]!.root;
  expect(plan.camera(a * S, b * S, 390, 844).dy).toBeGreaterThan(plan.camera(a * S + 900, b * S, 390, 844).dy);
  const textures = shelf();
  expect([...nursery(textures as never, { camphor: {}, 'range-wall': {}, grain: {} } as never, { crossings: [] } as never)]).toEqual([]);
  expect(textures.keys.size).toBe(0);
}));
