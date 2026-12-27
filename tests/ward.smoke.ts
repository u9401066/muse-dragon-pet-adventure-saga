/** Smoke：城區（三燈港的魚市大街、坡上街）接得上原來的城，也不影響主線（docs/small-map.md） */
import { expect, test } from 'bun:test';
import { shipsAt } from '../assets/map/harbor070/plan.ts';
import { visited } from '../src/engine/chart.ts';
import { arrival, atGate, gatesOf, isBlocked, reachable, routeTo, TILE } from '../src/engine/map.ts';
import { defaultSave } from '../src/save/types.ts';
import '../src/ui/packs-all.ts';
import { aimsOf, boardOf } from '../src/ui/aims.ts';
import { hostOf, journey, quests, towns, zoneById, zones } from '../src/ui/content.ts';
import { stopOf } from '../src/ui/flow.ts';

const wards = zones.filter((z) => z.ward), port = zoneById('three-lamps-harbor');

test('三燈港有兩個城區，主線的路線裡只有三燈港', () => {
  expect(wards.map((z) => z.name).sort()).toEqual(['坡上街', '魚市大街']);
  for (const grade of [3, 4, 5, 6, 7]) expect(journey(grade).filter((z) => z.ward)).toEqual([]);
  expect(towns.length).toBe(zones.length - wards.length);
  for (const w of wards) { expect([w.beats.length, w.story, hostOf(w)?.id]).toEqual([0, port.story, port.id]); expect(stopOf(w)).toEqual(stopOf(port)); }
});

test('從城走進城區，再走回來，站的地方都走得動，也不會一到就又碰到出口', () => {
  for (const w of wards) for (const [from, to] of [[port, w], [w, port]] as const) {
    const at = arrival(to, from.id)!;
    expect(at).not.toBeNull();
    expect(isBlocked(to, Math.floor(at[0] / TILE), Math.floor(at[1] / TILE))).toBe(false);
    for (const g of gatesOf(to, null)) expect([to.name, g.id, atGate(g, ...at)]).toEqual([to.name, g.id, false]);
  }
});

test('穿過城區，從另一頭就走到大地圖；老碼頭西邊的出口還是直接出去', () => {
  for (const w of wards) {
    const at = arrival(w, port.id)!, far = w.exits!.filter((e) => !e.to);
    expect(far).toHaveLength(1);
    const way = routeTo(w, ...at, [far[0]!.at]);
    expect(way.length).toBeGreaterThan(0);
    expect(reachable(w).has(far[0]!.at.join(','))).toBe(true);
  }
  expect(port.exits!.filter((e) => !e.to).map((e) => e.dir)).toEqual(['west']);
});

test('去過老碼頭不算去過城區；委託在城區時，路標指得到那個出口', () => {
  const save = defaultSave('測試', 3, new Date('2026-12-27T04:00:00Z')), p = save.progress;
  p.story[port.story] = { beat: 9, at: null, ending: 'lamp-at-door', turns: [] };
  for (const w of wards) {
    expect([visited(port, p), visited(w, p)]).toEqual([true, false]);
    const q = quests.find((e) => e.zone === w.id && e.needs?.every((n) => n === `done:${port.story}`))!;
    const mine = structuredClone(save);
    // 老碼頭自己的主線還沒做完時，帶路先指主線；這裡只看委託
    for (const m of quests) if (m.zone === port.id && m.thread === 'main') mine.progress.story[m.questId] = { beat: 9, at: null, ending: 'done', turns: [] };
    mine.progress.story[q.questId] = { beat: 1, at: null, ending: null, turns: [] };
    mine.progress.tracked = q.questId;
    const aims = aimsOf(mine, port);
    expect([aims.heading?.id, aims.guide]).toEqual([w.id, `exit-${port.exits!.findIndex((e) => e.to === w.id)}`]);
  }
  expect(() => boardOf(save, port.id)).not.toThrow();
});

test('船白天出海，傍晚回來', () => {
  const aboard = zoneById('lamp-harbor-quay').objects.filter((o) => o.sprite.startsWith('ship-')).length, [noon, dusk] = [12, 18].map((h) => shipsAt('lamp-harbor-quay', h, aboard));
  expect([noon, dusk]).toEqual([7, 14]);
});
