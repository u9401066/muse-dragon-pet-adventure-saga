/** 路重鋪以後，舊存檔只搬一次，搬完站得住、走得到；沒有資料就一格也不動 */
import { afterEach, expect, test } from 'bun:test';
import '../src/ui/packs-all.ts';
import moves from '../src/content/maps/kingdom-moves.json';
import { wayfoot } from '../src/engine/foot.ts';
import { insideRim } from '../src/engine/landform/school-road.ts';
import { paceOf, type Pt } from '../src/engine/realm.ts';
import { free, netOf, resettle, type Relaying } from '../src/engine/resettle.ts';
import { apply } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { settleBatch } from '../src/save/server.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { content } from '../src/ui/content.ts';
import { TownPaths } from '../src/engine/walls.ts';
import { stroll } from '../scripts/lay-roads-check.ts';
import { net, realm, realmFor, standing } from '../src/ui/realm.ts';

const now = new Date('2026-12-28T10:00:00+08:00'), town: Pt = [realm().k.center.at[0]!, realm().k.center.at[1]!];
const line = (id: string) => realm().whole.roads.lines[realm().whole.roadIds.indexOf(id)]!;
const far = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const at = (p: Pt): [number, number] => [p[0], p[1]];
/** 假的重鋪：茶棚橫路整條送到一頭，百塘田間路換到燭市舊道上 */
const step: Relaying = { from: '', net: 'test-1', stretches: [{ was: line('tea'), to: line('tea')[0]! }, { was: line('pond'), now: line('wax') }] };
const book = (pos: SaveData['player']['mapPos']) => { const s = defaultSave('旅人', 3); s.player.mapPos = pos; return s; };
const settled = (save: SaveData, foot: ReturnType<typeof standing>) => apply(save, { type: 'move', zone: 'kingdom', at: foot.at, net: foot.net }, now, content).save;
afterEach(() => { realmFor(defaultSave('旅人', 3).progress); });

test('沒有重鋪資料：不搬，存檔也不多一個字', () => {
  const save = book({ zone: 'kingdom', at: at(line('tea')[60]!) }), r = realmFor(save.progress);
  expect(net).toBe(netOf(moves as unknown as Relaying[]));
  expect(resettle([], r, save.player.mapPos!)).toBeNull();
  expect(standing(save, save.player.mapPos!.at, [])).toEqual({ at: r.settle(...save.player.mapPos!.at) });
  const kept = apply(save, { type: 'move', zone: 'kingdom', at: [600, 812] }, now, content).save;
  expect(JSON.stringify(kept.player.mapPos)).toBe('{"zone":"kingdom","at":[600,812]}');
});

test('拿掉的那段送到指定的地方，改線的照走了幾成換過去', () => {
  const r = realmFor(defaultSave('旅人', 3).progress), gone = resettle([step], r, { at: line('tea')[60]! })!;
  expect(far(gone.at, line('tea')[0]!)).toBeLessThan(1);
  for (const f of [0.3, 0.5, 0.8]) {
    const moved = resettle([step], r, { at: line('pond')[Math.round((line('pond').length - 1) * f)]! })!, want = line('wax')[Math.round((line('wax').length - 1) * f)]!;
    expect(r.roads.near(...moved.at, 1)).toBeTruthy(); expect(far(moved.at, want)).toBeLessThan(4);
  }
});

test('只搬一次：搬完馬上記住，再翻開不會再動；伺服器和舊存檔都認得', () => {
  const save = book({ zone: 'kingdom', at: at(line('tea')[60]!) }), first = standing(save, save.player.mapPos!.at, [step]);
  expect(first.net).toBe('test-1');
  const kept = parseSave(JSON.parse(JSON.stringify(settled(save, first))));
  expect(kept.player.mapPos).toEqual({ zone: 'kingdom', at: first.at, net: 'test-1' });
  expect(standing(kept, kept.player.mapPos!.at, [step])).toEqual({ at: realm().settle(...first.at) });
  // 搬過以後走回舊線的位置，也不再送走
  const back = parseSave({ ...kept, player: { ...kept.player, mapPos: { zone: 'kingdom', at: at(line('tea')[60]!), net: 'test-1' } } });
  expect(standing(back, back.player.mapPos!.at, [step]).net).toBeUndefined();
  const { save: far0 } = settleBatch(save, { id: 'r1', actions: [{ type: 'move', zone: 'kingdom', at: first.at, net: 'test-1' }] }, now, content);
  expect(far0.player.mapPos).toEqual(kept.player.mapPos);
});

test('又重鋪一次：從上次的地方接著搬；隔很久才回來的，一次補齊；比較新的代號不動', () => {
  const r = realmFor(defaultSave('旅人', 3).progress), tea = line('tea')[0]!, grain = line('grain')[90]!;
  const next: Relaying = { from: 'test-1', net: 'test-2', stretches: [{ was: line('wax'), to: grain }] }, mid = line('pond')[80]!;
  expect(far(resettle([step, next], r, { at: mid })!.at, grain)).toBeLessThan(1);
  // 已經照第一次重鋪走的人，站在百塘田間路上就是站在那裡
  expect(far(resettle([step, next], r, { at: mid, net: 'test-1' })!.at, mid)).toBeLessThan(1);
  expect(resettle([step, next], r, { at: tea, net: 'test-2' })).toBeNull();
  expect(resettle([step, next], r, { at: tea, net: 'test-9' })).toBeNull();
});

test('人在城鎮裡：存的是小地圖的像素，不拿來換算；站在城門口的也不送走', () => {
  const save = book({ zone: 'millstone', at: at(line('tea')[60]!) });
  expect(standing(save, line('tea')[60]!, [step]).net).toBeUndefined();
  const gate = realm().stops.find((s) => s.name === '石磨鎮') ?? realm().stops[0]!, away: Relaying = { from: '', net: 'test-1', stretches: [{ was: line('silver-ridge'), to: town }] };
  expect(far(resettle([away], realmFor(save.progress), { at: gate.at })!.at, gate.at)).toBeLessThan(3);
});

test('不管停在哪裡、送到哪裡，搬完都站得住，也走得到長明城', () => {
  const r = realmFor(defaultSave('旅人', 3).progress), wild: Pt[] = [];
  // 海上、河裡、岩壁上都試：隔 170 單位抽一點，當作送錯的目的地。落到同一處的只驗一次
  for (let y = 240; y < 1500; y += 170) for (let x = 120; x < 1100; x += 170) wild.push([x, y]);
  const seen = new Set<string>();
  expect(new Set(wild.map((q) => r.ground(...q))).size).toBeGreaterThan(3);
  for (const to of wild) {
    const { at: spot } = resettle([{ from: '', net: 'test-1', stretches: [{ was: line('tea'), to }] }], r, { at: line('tea')[60]! })!;
    if (seen.has(spot.join())) continue;
    seen.add(spot.join());
    expect(paceOf(r.ground(...spot))).toBeGreaterThan(0);
    expect(free(r, spot)).toBe(true);
  }
});

test('在原野上好好站著的，離拿掉的路再遠也不送走', () => {
  const r = realmFor(defaultSave('旅人', 3).progress);
  // 北邊的深山和沒有路的草原：帶路帶不到，但是自己走得出來
  for (const p of [[287, 353], [476, 200], [989, 785]] as Pt[]) { expect(paceOf(r.ground(...p))).toBeGreaterThan(0); expect(far(resettle([step], r, { at: p })!.at, p)).toBeLessThan(0.1); }
});

test('兩個代號接得起來就一次換到最新；最早的存檔不必繞一圈', () => {
  const r = realmFor(defaultSave('旅人', 3).progress), grain = line('grain')[90]!, mid = line('pond')[80]!, first: Relaying = { from: '', net: 'test-2', stretches: [{ was: line('pond'), to: grain }] };
  const again: Relaying = { from: 'test-1', net: 'test-2', stretches: [] };
  expect(far(resettle([again, first], r, { at: mid })!.at, grain)).toBeLessThan(1);
  expect(far(resettle([again, first], r, { at: mid, net: 'test-1' })!.at, mid)).toBeLessThan(1);
});

test('校場的路還沒開：谷裡沒有路，帶路從谷口走出去再接大路，也走得回來', () => {
  const all = realm().whole, lane = all.roadIds[all.roads.lines.findIndex((l) => l.some(insideRim))]!, r = realmFor(defaultSave('旅人', 3).progress, { [lane]: { story: 'm3-five-roads', when: 'after', volume: 7 } });
  const school = r.stops.find((s) => insideRim(s.at))!.at, port = r.stops.find((s) => s.name === '三燈港')!.at;
  expect(r.part(school)).toBe(-1); expect(r.route(school, town)).toEqual([]);
  for (const [a, b] of [[school, town], [port, school]] as const) { const way = wayfoot(r, a, b); expect(way.whole).toBe(true); expect(stroll(r, new TownPaths(r), a, way.path)).toBeNull(); }
});

test('舊路收掉、新路還沒打開時，停在上面的人也不會被困住', () => {
  const p = defaultSave('旅人', 3).progress, list = Object.fromEntries(['tea', 'pond', 'windcut'].map((id) => [id, { story: 'm3-five-roads', when: 'after' as const, volume: 3 }])), r = realmFor(p, list);
  for (const id of ['tea', 'pond', 'windcut']) for (let i = 0; i < line(id).length; i += 40) {
    const { at: spot } = resettle([{ from: '', net: 'test-1', stretches: [{ was: line('grain'), to: town }] }], r, { at: line(id)[i]! })!;
    expect(paceOf(r.ground(...spot))).toBeGreaterThan(0);
    expect(free(r, spot)).toBe(true);
  }
});
