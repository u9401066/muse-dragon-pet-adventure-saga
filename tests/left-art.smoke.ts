/**
 * 做完的事留在地圖上的東西、任務臨時加的人和物、站著不動的失名者：一件一件交給畫面真正擺東西的那一段（ZoneScene 的 place 和 lay），看它拿到的圖在不在。
 * 圖庫裡只有走進那座鎮以前真的會備好的（spritesOf → zoneSheets），沒有登記、名字打錯、忘了備料都會被擋。
 * 以前只檢查登記表，沒有問畫面怎麼找，稻草騎士和塔前的窗都變成綠框黑底的方塊（0.7.5、0.7.6）。
 */
import './kit/phaser.ts';
import { expect, test } from 'bun:test';
import { gentleBody } from '../assets/gentle/display.ts';
import type { Trace, Zone, ZoneObject } from '../src/content/schema.ts';
import { objectsOf } from '../src/engine/map.ts';
import { dress } from '../src/engine/quest.ts';
import { leaveTraces } from '../src/engine/trace.ts';
import { defaultSave } from '../src/save/types.ts';
import { FOES, foeSkin } from '../src/ui/battle-art.ts';
import { foes, quests, traceFiles, zones } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';
import { markObject, roadTraces } from '../src/ui/realm.ts';
import { spritesOf } from '../src/ui/sprites.ts';
import { inkOf } from '../src/ui/world/foe-map.ts';
import { bodyOf, partySheets, Props, zoneSheets } from '../src/ui/world/props.ts';
import { wayside } from '../src/ui/world/survey.ts';

const { ZoneScene } = await import('../src/ui/world/ZoneScene.ts');
interface Pic { texture: { key: string }; [more: string]: unknown }
/** 一張假的立牌：記得現在是哪張圖，其他叫什麼都回自己 */
function picture(scene: object, x: number, y: number, key: string): Pic {
  const own: Record<string, unknown> = { scene, x, y, depth: y, active: true, texture: { key }, width: 200, height: 200, displayWidth: 100, displayHeight: 100, scaleX: .5, scaleY: .5, originX: .5, originY: 1 };
  const pic: Pic = new Proxy(own, { get: (o, name) => name in o ? o[name as string] : name === 'setTexture' ? (k: string) => { o.texture = { key: k }; return pic; } : () => pic }) as Pic;
  return pic;
}
/** 腳下的影子，程式自己畫，不算那件東西 */
const SHADE = ['threshold-shade', 'foot-shade'];
/** 走進這座鎮以前備好的圖，加上一個只會擺東西的場景 */
function stage(zone: Zone) {
  const sprites = spritesOf(zone), lost = [...sprites.flatMap((s) => { const m = /^(.+)-(blank|restored)$/.exec(s); return m ? [[m[1]!, m[2] as 'blank' | 'restored'] as const] : []; }), ...objectsOf(zone).flatMap((o) => o.foe ? [[o.foe, 'blank'] as const] : [])];
  const shelf = new Set([...SHADE, ...partySheets(), ...zoneSheets(sprites), ...lost.flatMap(([id, pose]) => { const skin = foeSkin(id, zone.id); return FOES[skin]?.[pose] ? [`map-${skin}-${pose}`] : inkOf(`${id}-${pose}`) ? [`${id}-${pose}`] : []; })]);
  const { ground: _, ...bare } = zone; // 屋頂積雪是另外畫上去的，不影響找圖
  const textures = { exists: (k: string) => shelf.has(k), get: () => ({ getSourceImage: () => ({ width: 200, height: 200 }) }) }, put: Pic[] = [], scene = new ZoneScene();
  const props = Object.assign(new Props(textures as never), { make: (key: string) => { shelf.add(key); return key; } });
  const add = new Proxy({}, { get: (_, kind) => (x: number, y: number, key: string) => { const pic = picture(scene, x, y, kind === 'image' ? key : ''); if (kind === 'image') put.push(pic); return pic; } });
  Object.assign(scene, { textures, props, add, time: { now: 0 }, map: bare, d: { zone: bare, room: null, still: true, completed: [], opened: [], fresh: [], calmed: [], foes, childGrade: 3, dpr: 1, restored: false } });
  const use = scene as unknown as { place(o: ZoneObject, lights: object): void; lay(o: ZoneObject): void };
  /** 擺一件，回傳用到的圖；圖庫裡沒有的、或借寶箱妖替身的（找不到失名者才會這樣）標出來 */
  const look = (act: () => void): string[] => { put.length = 0; act(); return put.map((p) => p.texture.key).filter((k) => !SHADE.includes(k)).map((k) => !shelf.has(k) || (k === gentleBody('') && !sprites.includes(k)) ? `缺圖 ${k}` : k); };
  return { place: (o: ZoneObject) => look(() => use.place(o, { windows: [], fires: [], chimneys: [] })), lay: (o: ZoneObject) => look(() => use.lay(o)) };
}
const everything = (z: Zone): ZoneObject[] => [...z.objects, ...(z.rooms ?? []).flatMap((r) => r.objects)];
/** 這些痕跡的那幾件任務都做完了的樣子：任務加的人和物還在，痕跡會疊在上面或換掉它 */
const finished = (z: Zone, line: readonly Trace[]): Zone => {
  const p = defaultSave().progress, from = quests.filter((q) => line.some((t) => t.from === `done:${q.questId}` || q.adds?.some((a) => a.id === t.on || a.id === t.replaces)));
  for (const q of from) { p.story[q.questId] = { beat: q.beats.length, at: null, ending: line.find((t) => t.from === `done:${q.questId}`)?.ending ?? 'end', turns: [] }; p.flags.push(...(q.adds ?? []).flatMap((a) => a.flag ?? [])); }
  return dress(z, from, p);
};
const blank = (seen: readonly string[]): boolean => !seen.length || seen.some((k) => k.startsWith('缺圖'));

test('故事留下的每一件東西，走進那座鎮都看得到：自己站一格的、換了樣子的、疊在別的東西上的', () => {
  const bad: string[] = []; let laid = 0, stood = 0;
  for (const file of traceFiles) {
    const zone = zones.find((z) => z.id === file.zone)!, scene = stage(zone);
    for (const t of file.traces) {
      if (!t.sprite) continue;
      // 換掉、或疊在另一件留下的東西上時，前面那一件要先在場
      const chain = (one: Trace): Trace[] => [...file.traces.filter((b) => b !== one && (b.id === one.replaces || b.id === one.on)).flatMap(chain), one];
      const line = chain(t), now = everything(leaveTraces(finished(zone, line), line)), over = now.find((o) => o.left?.some((l) => l.id === t.id)), one = over ?? now.find((o) => o.id === (t.replaces ?? t.id));
      const seen = !one ? ['缺圖 沒有擺出來'] : over ? scene.lay(one) : scene.place(one);
      if (over) laid++; else stood++;
      if (blank(seen)) bad.push(`${file.zone} ${t.id}（${t.sprite}）：${seen.join('、') || '沒有畫'}`);
    }
  }
  expect(bad).toEqual([]);
  expect(laid).toBeGreaterThan(600); expect(stood).toBeGreaterThan(300);
});
test('地圖上原來就有的，和任務臨時加的人和物：每一個都有圖', () => {
  const bad: string[] = [];
  for (const zone of zones) {
    const scene = stage(zone);
    for (const o of [...everything(zone), ...quests.filter((q) => q.zone === zone.id).flatMap((q) => q.adds ?? [])]) { const seen = scene.place(o); if (blank(seen)) bad.push(`${zone.id} ${o.id}（${o.sprite}）：${seen.join('、') || '沒有畫'}`); }
  }
  expect(bad).toEqual([]);
});
test('大道旁留下的東西：照大地圖自己找圖的規則，每一件都有', () => {
  const marks = roadTraces.map((t: Trace | (typeof roadTraces)[number]) => ({ id: t.id, at: [0, 0] as [number, number], sprite: bodyOf(markObject(t)) }));
  expect(marks.filter((m) => wayside([m] as never).length !== 1).map((m) => `${m.id}：${m.sprite}`)).toEqual([]);
  expect(marks.length).toBeGreaterThan(20);
});

test('只有幾座鎮有的房子和船，別的鎮不載：長明城曾經白佔 8 MB 貼圖', () => {
  const kept = (id: string) => zoneSheets(spritesOf(zones.find((z) => z.id === id)!)), few = ['inn', 'mill', 'granary', 'bin', 'boat-hull', 'fishrack'];
  expect(kept('everlight').filter((k) => few.includes(k))).toEqual([]);
  expect(kept('millstone')).toEqual(expect.arrayContaining(['mill', 'granary']));
  expect(kept('three-lamps-harbor')).toEqual(expect.arrayContaining(['inn', 'boat-hull', 'fishrack']));
});
