import { expect, test } from 'bun:test';
import '../../../src/ui/packs-all.ts';
import { quests, scripts, zones } from '../../../src/ui/content.ts';
import { completedOf, viewOf } from '../../../src/ui/aims.ts';
import { roomZone, TILE } from '../../../src/engine/map.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { zoneSheets } from '../../../src/ui/world/props.ts';
import { sceneryKeys } from '../millstone/scenery.ts';
import { afterKeys, plan, positions, windowOf } from './plan.ts';

test('各地原地交件、進屋與讀回存檔的擺設一致，無須先看過痕跡', () => {
  expect(Object.keys(plan).sort()).toEqual(zones.filter(z => !z.ward).map(z => z.id).sort());
  for (const z of zones) {
    if (z.ward) continue; // 城區的回訪變化都放在痕跡裡
    const list = plan[z.id]!;
    const keys = zoneSheets(sceneryKeys(z.id));
    for (const key of afterKeys(z.id)) expect(keys, z.id).toContain(key);
    const p = defaultSave().progress;
    expect(positions(z, null, completedOf(p))).toEqual([]);
    const settle = (id: string) => {
      const s = scripts.find(c => ('questId' in c ? c.questId : 'taleId' in c ? c.taleId : c.chapterId) === id)!;
      const end = Object.values(s.nodes).find(e => e.type === 'ending');
      if (end?.type !== 'ending') throw new Error(id);
      p.story[id] = { beat: 1, at: null, ending: end.endingId, turns: [] };
    };
    settle(z.story);
    const first = positions(viewOf(z, p), null, completedOf(p));
    expect(first.length, z.id).toBe(1);
    for (const a of list) if (a.after) {
      expect(quests.some(q => q.questId === a.after && q.zone === z.id), a.after).toBe(true);
      settle(a.after);
    }
    const view = viewOf(z, p);
    const old = JSON.parse(JSON.stringify(p)) as typeof p;
    const reread = viewOf(z, old);
    for (const room of [null, ...new Set(list.map(a => a.room).filter(Boolean))]) {
      const map = room ? roomZone(view, room) : view;
      const picks = positions(map, room ?? null, completedOf(p));
      expect(picks, z.id).toEqual(positions(room ? roomZone(reread, room) : reread, room ?? null, completedOf(old)));
      expect(picks.length, z.id).toBe(list.filter(a => a.room === (room ?? undefined)).length);
      for (const pick of picks) {
        const host = map.objects.find(o => o.id === pick.host)!;
        if (host.door) expect(Math.abs((host.door.at[0] + .5) * TILE - pick.x), z.id).toBeGreaterThanOrEqual(pick.width / 2 + 19);
      }
    }
  }
});

test('正式任務掛件先放，屋內桌子已有派或筆記時不再放杯子', () => {
  const z = zones.find(z => z.id === 'three-lamps-harbor')!;
  const p = defaultSave().progress;
  p.story[z.story] = { beat: 1, at: null, ending: 'lamp-at-door', turns: [] };
  const inside = () => positions(roomZone(viewOf(z, p), 'inn-hall'), 'inn-hall', completedOf(p));
  expect(inside().length).toBe(1);
  p.story['m3-ship-that-waits'] = { beat: 1, at: null, ending: 'end', turns: [] };
  expect(inside()).toEqual([]);
});

test('塔前廣場的盔甲跟著布蘭的故事出現在石窗，別的任務不會觸發', () => {
  const z = zones.find(z => z.id === 'tower-square')!, p = defaultSave().progress;
  p.story['q7-eleven-bowls'] = { beat: 1, at: null, ending: 'end', turns: [] };
  expect(windowOf(viewOf(z, p))).toBeUndefined();
  p.story['q7-bran-armor'] = { beat: 1, at: null, ending: 'cloth-in-hand', turns: [] };
  const w = windowOf(viewOf(z, p));
  expect(w).toMatchObject({key: 'trace-glove-flower', x: 596, y: 174, width: 35});
  expect(windowOf(viewOf(z, JSON.parse(JSON.stringify(p))))).toEqual(w);
});

import { traceFiles } from '../../../src/ui/content.ts';
import { activeTraces, leaveTraces } from '../../../src/engine/trace.ts';
import { appearance } from '../continuity/set.ts';
import { pearDoorOpen } from '../quarters090/sheet.ts';

test('東門染坊靛線空巢和五張嘴同一屋簷，未築巢時留空', () => {
  const z = zones.find(z => z.id === 'everlight-eastgate')!;
  const file = traceFiles.find(t => t.zone === z.id)!;
  const nest = (stage: number) => windowOf(leaveTraces(z, activeTraces(file, defaultSave().progress, stage)));
  expect(nest(1)).toBeUndefined();
  const empty = nest(2)!;
  expect(empty.key).toBe('trace-swallow-dye-1');
  expect(nest(3)).toEqual({ ...empty, key: 'trace-swallow-dye-2' });
  const yard = z.objects.find(o => o.id === 'dye-yard')!;
  expect(empty.x + empty.width / 2).toBeLessThan((yard.at[0] + yard.size![0]) * TILE);
  expect(empty.y).toBeLessThan((yard.at[1] + yard.size![1]) * TILE);
});

test('晚梨村敲門前後沿用原互動格，原地交件同樣重畫門板', () => {
  const z = zones.find(z => z.id === 'late-pear')!;
  const house = z.objects.find(o => o.id === 'opal-house')!;
  expect(pearDoorOpen([])).toBe(false);
  expect(pearDoorOpen([z.story])).toBe(true);
  expect(appearance(house, [], [])).not.toBe(appearance(house, [z.story], []));
  expect(z.objects.find(o => o.id === 'opal-door')?.at).toEqual([6, 14]);
});
