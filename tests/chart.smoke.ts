import { expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beenAway, charted, landmarks, lastRead, lastWords, rideTo, spotOn, trace, visited } from '../src/engine/chart.ts';
import { approach, atGate, isBlocked, reachable, routeTo, gatesOf, standTiles, TILE } from '../src/engine/map.ts';
import { retell } from '../src/engine/retell.ts';
import { apply } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { defaultSave } from '../src/save/types.ts';
import '../src/ui/packs-all.ts';
import { content, places, quests, scriptOf, zones } from '../src/ui/content.ts';
import { realm } from '../src/ui/realm.ts';
import { Recap } from '../src/ui/Recap.tsx';
import { lastTale, recapDue } from '../src/ui/welcome.ts';

const now = new Date('2026-12-25T04:00:00Z');
/** 走遍全鎮的足跡 */
const everywhere = (z: (typeof zones)[number]) => { let seen: [number, number][] = []; for (const k of reachable(z)) { const [c, r] = k.split(',').map(Number) as [number, number]; seen = trace(seen, (c + 0.5) * TILE, (r + 0.5) * TILE) ?? seen; } return seen; };

test('足跡只在走遠時多記一點，走遍全鎮也不超過伺服器的上限', () => {
  const one = trace([], 100, 100)!;
  expect(one).toEqual([[2, 2]]);
  expect(trace(one, 130, 110)).toBeNull();
  expect(trace(one, 100 + TILE * 2, 100)).toHaveLength(2);
  for (const z of zones) {
    const seen = everywhere(z);
    expect(seen.length, z.name).toBeLessThan(400);
    // 走得到的地方全部看得見，不會留下擦不開的空白
    for (const k of reachable(z)) { const [c, r] = k.split(',').map(Number) as [number, number]; expect(charted(seen, c, r), `${z.name} ${k}`).toBe(true); }
  }
});

test('地圖只列出走過的地方；走遍之後，每個人、每棟房子與出口都點得到也走得到', () => {
  for (const z of zones) {
    expect(landmarks(z, [])).toEqual([]);
    const all = landmarks(z, everywhere(z)), names = all.map((l) => l.id);
    for (const o of z.objects.filter((e) => e.kind === 'npc')) expect(names, `${z.name} ${o.name}`).toContain(o.id);
    expect(all.filter((l) => l.kind === 'exit')).toHaveLength(z.exits?.length ?? 0);
    const from: [number, number] = [(z.spawn[0] + 0.5) * TILE, (z.spawn[1] + 0.5) * TILE], gates = gatesOf(z, null);
    for (const l of all) {
      const o = z.objects.find((e) => e.id === l.id), gate = gates.find((g) => g.id === (o?.door?.to ?? l.id));
      const way = gate && approach(z, gate), goals = way ? [way.tile] : standTiles(o!).filter(([c, r]) => !isBlocked(z, c, r));
      if (way) expect(atGate(gate, ...(gate.edge ? way.end : [(way.tile[0] + 0.5) * TILE, (way.tile[1] + 0.5) * TILE] as const)), `${z.name} 碰不到 ${l.name}`).toBe(true);
      expect(routeTo(z, ...from, goals).length, `${z.name} 走不到 ${l.name}`).toBeGreaterThan(0);
    }
  }
});

test('在屋裡的目標標在門口', () => {
  const z = zones.find((e) => e.rooms?.some((r) => r.objects.length))!, room = z.rooms!.find((r) => r.objects.length)!, door = z.objects.find((o) => o.door?.to === room.id)!.door!;
  expect(spotOn(z, room.objects[0]!.id)).toEqual([door.at[0] + 0.5, door.at[1] + 0.5]);
  expect(spotOn(z, '沒有這個東西')).toBeNull();
});

test('驛馬只去走過的地方，而且要在大道上才叫得到', () => {
  const { progress } = defaultSave('測試', 3, now), a = zones.find((z) => z.id === 'millstone')!, shut = zones.find((z) => z.closed)!;
  expect(rideTo(a, null, true, progress)).toBe('unknown');
  progress.explored[a.id] = [[1, 1]];
  expect(rideTo(a, null, true, progress)).toBe('ok');
  expect(rideTo(a, null, false, progress)).toBe('wild');
  expect(rideTo(a, a.id, true, progress)).toBe('here');
  expect(rideTo(shut, null, true, progress)).toBe('closed');
  // 更新前的存檔沒有足跡，看故事有沒有開始
  progress.explored = {}; progress.story[a.story] = { beat: 1, at: null, ending: null, turns: [] };
  expect(visited(a, progress)).toBe(true);
  for (const p of places) expect(realm().byRoad(...p.at), p.name).toBe(true);
});

test('舊存檔補上新欄位；遇敵預設打開，之前那個預設關閉的欄位不算數', () => {
  const old = JSON.parse(JSON.stringify(defaultSave('測試', 3, now)));
  delete old.progress.explored; delete old.progress.marks; delete old.settings.text; delete old.settings.encounters; old.settings.roads = false;
  const save = parseSave(old);
  expect(save.settings).toMatchObject({ encounters: true, text: 'medium' });
  expect(save.progress).toMatchObject({ explored: {}, marks: {} });
  expect(apply(save, { type: 'encounters', on: false }, now, content).save.settings.encounters).toBe(false);
});

test('足跡與書籤存得進去，讀完就拿掉', () => {
  let save = defaultSave('測試', 3, now);
  save = apply(save, { type: 'move', zone: 'millstone', at: [10, 10], explored: [[1, 2]] }, now, content).save;
  save = apply(save, { type: 'move', zone: 'kingdom', at: [10, 10] }, now, content).save;
  expect(save.progress.explored).toEqual({ millstone: [[1, 2]] });
  save = apply(save, { type: 'bookmark', key: 'r5-001', mark: { q: 2, y: 7 } }, now, content).save;
  expect(parseSave(JSON.parse(JSON.stringify(save))).progress.marks).toEqual({ 'r5-001': { q: 2, y: 7 } });
  expect(apply(save, { type: 'bookmark', key: 'r5-001', mark: null }, now, content).save.progress.marks).toEqual({});
});

test('上次說到：先說讀到一半的，再說最近寫完的；每份劇本都說得出最後一句', () => {
  const save = defaultSave('測試', 5, now), p = save.progress, scripts = [...zones.map((z) => z.story), ...quests.map((q) => q.questId)].map(scriptOf), [x, y] = [scripts[1]!, scripts.at(-1)!];
  expect(lastRead(quests, p)).toBeUndefined();
  p.story[x.id] = { beat: 0, at: x.beats[0]!.at, ending: null, turns: [] };
  p.story[y.id] = { beat: 1, at: null, ending: 'done', turns: [] };
  expect(lastRead(quests, p)).toBe(x.id);
  p.story[x.id]!.at = null; p.story[x.id]!.beat = 1;
  expect(lastRead(quests, p)).toBe(y.id);
  // 從新版退回來的存檔，帶著這一版沒有的故事：跳過它，前情提要照樣畫得出來
  p.story['q9-not-in-this-book'] = { beat: 1, at: 'a01', ending: null, turns: [] };
  save.sync.updatedAt = '2026-12-24T01:00:00Z';
  expect([lastTale(p), recapDue(save, now)]).toEqual([y.id, true]);
  expect(renderToStaticMarkup(createElement(Recap, { save, here: null, place: '路上', next: '四處走走', onClose: () => {} }))).toContain(y.title);
  delete p.story['q9-not-in-this-book'];
  for (const s of scripts) {
    const words = lastWords(retell(s, { beat: 1, at: null, ending: null, turns: [] }));
    if (words) expect(words.text.length, s.id).toBeLessThan(130);
  }
  expect(beenAway('2026-12-24T21:59:00Z', now)).toBe(true);
  expect(beenAway('2026-12-25T00:00:00Z', now)).toBe(false);
});

test('影子頻率跟著存檔，舊版關閉不會被打開，伺服器驗證可選值', async () => {
  const { settleBatch } = await import('../src/save/server.ts');
  const old = defaultSave('測',3), now = new Date('2026-12-27T01:23:00Z');
  delete old.settings.encounterRate;
  old.settings.encounters = false;
  const from = parseSave(old);
  expect(from.settings).toMatchObject({encounters:false, encounterRate:'rare'});
  const batch = (rate:string) => ({id:'試走', actions:[{type:'encounters',on:true,rate}]});
  const saved = settleBatch(from,batch('often'),now,content).save;
  expect(parseSave(saved).settings).toMatchObject({encounters:true, encounterRate:'often'});
  expect(() => settleBatch(from,batch('invalid'),now,content)).toThrow();
});
