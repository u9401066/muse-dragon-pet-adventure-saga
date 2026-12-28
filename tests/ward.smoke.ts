/** Smoke：城區（三燈港的魚市大街、坡上街，長明城的南門市集、東門街、城根）接得上原來的城，也不影響主線（docs/small-map.md） */
import { expect, test } from 'bun:test';
import { shipsAt } from '../assets/map/harbor070/plan.ts';
import { visited } from '../src/engine/chart.ts';
import { arrival, atGate, gatesOf, isBlocked, reachable, routeTo, TILE } from '../src/engine/map.ts';
import { closedTo, unmet } from '../src/engine/quest.ts';
import { defaultSave } from '../src/save/types.ts';
import '../src/ui/packs-all.ts';
import { aimsOf, boardOf, doorTo, townOf, viewOf } from '../src/ui/aims.ts';
import { sagaOf } from '../src/ui/events.ts';
import { hostOf, journey, quests, towns, zoneById, zones } from '../src/ui/content.ts';
import { stopOf } from '../src/ui/flow.ts';

const wards = zones.filter((z) => z.ward), port = zoneById('three-lamps-harbor'), city = zoneById('everlight');
const of = (host: typeof city) => wards.filter((z) => z.ward === host.id), hosts = [port, city];
const fresh = () => defaultSave('測試', 3, new Date('2026-12-27T04:00:00Z'));
const done = { beat: 9, at: null, ending: 'done', turns: [] };

test('三燈港有兩個城區，長明城有三個，主線的路線裡只有城', () => {
  expect(of(port).map((z) => z.name).sort()).toEqual(['坡上街', '魚市大街']);
  expect(of(city).map((z) => z.name).sort()).toEqual(['南門市集', '城根', '東門街'].sort());
  expect(wards).toHaveLength(5);
  for (const grade of [3, 4, 5, 6, 7]) expect(journey(grade).filter((z) => z.ward)).toEqual([]);
  expect(towns.length).toBe(zones.length - wards.length);
  for (const host of hosts) for (const w of of(host)) { expect([w.beats.length, w.story, hostOf(w)?.id]).toEqual([0, host.story, host.id]); expect(stopOf(w)).toEqual(stopOf(host)); }
});

test('序章剛開始、還沒遇見希爾薇：城區和長明城用同一章，不能因此當作早就認識她', () => {
  const p = fresh().progress;
  p.story[city.story] = { beat: 0, at: city.beats[0]!.at, ending: null, turns: [] } as never;
  expect(unmet(city, p, zones)).toBe(true);
  p.story[port.story] = done as never;
  expect(unmet(city, p, zones)).toBe(false);
});

test('從城走進城區，再走回來，站的地方都走得動，也不會一到就又碰到出口', () => {
  for (const host of hosts) for (const w of of(host)) for (const [from, to] of [[host, w], [w, host]] as const) {
    const at = arrival(to, from.id)!;
    expect(at).not.toBeNull();
    expect(isBlocked(to, Math.floor(at[0] / TILE), Math.floor(at[1] / TILE))).toBe(false);
    for (const g of gatesOf(to, null)) expect([to.name, g.id, atGate(g, ...at)]).toEqual([to.name, g.id, false]);
  }
});

test('穿過城區，從另一頭就走到大地圖；城根靠著舊城牆，只能走回大街；城裡原來的出口還是直接出去', () => {
  for (const host of hosts) for (const w of of(host)) {
    const at = arrival(w, host.id)!, far = w.exits!.filter((e) => !e.to);
    expect([w.id, far.length]).toEqual([w.id, w.id === 'everlight-oldwall' ? 0 : 1]);
    for (const e of far) {
      expect(routeTo(w, ...at, [e.at]).length).toBeGreaterThan(0);
      expect(reachable(w).has(e.at.join(','))).toBe(true);
    }
  }
  expect(hosts.map((h) => h.exits!.filter((e) => !e.to).map((e) => e.dir))).toEqual([['west'], ['south']]);
});

test('長明城的城區等序章走完才開；三燈港的跟著老碼頭', () => {
  const p = fresh().progress;
  p.story[city.story] = { beat: 1, at: null, ending: null, turns: [] };
  expect(of(city).map((w) => closedTo(w, p))).toEqual([true, true, true]);
  for (const w of of(city)) p.story[w.after!] = { ...done };
  expect(of(city).map((w) => closedTo(w, p))).toEqual([false, false, false]);
  p.story[port.story] = { beat: 1, at: null, ending: null, turns: [] };
  expect(of(port).map((w) => closedTo(w, p))).toEqual([false, false]);
});

test('序章走到一半，手札裡的長明城還在走，不會因為城區接在序章後面就算走完', () => {
  const save = fresh(), here = () => sagaOf(save).stops.find((s) => s.id === city.id)!.state;
  save.progress.story[city.story] = { beat: 1, at: null, ending: null, turns: [] };
  expect(here()).toBe('now');
});

test('去過城裡不算去過城區；跟著城區的委託時，上方和路標都指那個出口，不走去主線', () => {
  let stories = 0;
  for (const host of hosts) {
    const save = fresh(), p = save.progress;
    p.story['ch-g0-last-line'] = { ...done };
    p.story[host.story] = { ...done };
    p.explored[host.id] = [[0, 0]];
    for (const w of of(host)) {
      expect([visited(host, p), visited(w, p)]).toEqual([true, false]);
      const mine = structuredClone(save), q = quests.find((e) => e.zone === w.id)!;
      for (const n of q.needs ?? []) if (n.startsWith('done:')) mine.progress.story[n.slice(5)] = { ...done };
      mine.progress.story[q.questId] = { beat: 1, at: null, ending: null, turns: [] };
      mine.progress.tracked = q.questId;
      const aims = aimsOf(mine, host);
      // 0.8.0 改了先後：以前城裡還有主線時，「帶路」先走去主線，孩子明明挑了這件委託，卻被帶去別的地方。現在先到那扇門，不管城裡的主線做完了沒有
      expect([aims.heading?.id, aims.guide, aims.about?.side]).toEqual([w.id, `exit-${viewOf(host, mine.progress).exits!.findIndex((e) => e.to === w.id)}`, true]);
      expect(aims.onward).toContain(`〈${q.title}〉在${w.name}`);
      // 手札的按鈕也帶到同一扇門（Panels.tsx 的 onLead）；真的在別座城才要先離開
      expect(`exit-${doorTo(host, w, mine.progress)}`).toBe(aims.guide!);
      expect(doorTo(host, zoneById('millstone'), mine.progress)).toBe(-1);
      // 主線的標記還留在街上；沒有特別跟著委託時，帶路照舊先指主線
      const main = aimsOf({ ...mine, progress: { ...mine.progress, tracked: null } }, host), act = main.pins.find((e) => e.kind === 'main');
      if (act) { expect(aims.pins.some((e) => e.id === act.id)).toBe(true); expect([main.about?.side, main.following]).toEqual([false, undefined]); stories++; }
    }
    expect(() => boardOf(save, host.id)).not.toThrow();
  }
  // 至少有一座城真的還有主線在等，上面比的才不是空的
  expect(stories).toBeGreaterThan(0);
});

test('三燈港的兩個城區：每做完一件事就換一階，起霧那件事做完就不再說霧好濃', () => {
  for (const w of of(port)) {
    const p = fresh().progress, seen = [townOf(w, p)!.stage];
    for (const id of [w.story, ...quests.filter((q) => q.zone === w.id).map((q) => q.questId)]) { p.story[id] = { ...done }; seen.push(townOf(w, p)!.stage); }
    expect([w.id, seen]).toEqual([w.id, [0, 1, 2, 3]]);
  }
});

test('船白天出海，傍晚回來', () => {
  const aboard = zoneById('lamp-harbor-quay').objects.filter((o) => o.sprite.startsWith('ship-')).length, [noon, dusk] = [12, 18].map((h) => shipsAt('lamp-harbor-quay', h, aboard));
  expect([noon, dusk]).toEqual([7, 14]);
});
