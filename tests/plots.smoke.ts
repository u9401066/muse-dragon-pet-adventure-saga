/** 種一塊地（docs/plots.md） */
import { describe, expect, test } from 'bun:test';
import { PLOT, RIPE, YIELD, answeredOf, cropItem, growthOf } from '../src/engine/plots.ts';
import { objectsOf } from '../src/engine/map.ts';
import { apply, countOf } from '../src/save/actions.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { viewOf } from '../src/ui/aims.ts';
import { content, crops, homeZone, itemById, plots, quests, traceFiles, zones } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';
import { checkPlaces, loadWorld } from '../scripts/check-quests.ts';
import { touched } from '../scripts/scope.ts';

const now = new Date('2026-12-27T04:00:00Z');
const does = (s: SaveData, a: Parameters<typeof apply>[1]) => apply(s, a, now, content);
const study = (s: SaveData, n: number) => { s.progress.subjects.math.answered += n; return s; };

describe('種一塊地', () => {
  test('種下以後照答過的題數長大，不看日期；收成得三份，地空出來', () => {
    let s = does(study(defaultSave(), 7), { type: 'plant', zone: 'millstone', crop: 'radish' }).save;
    const crop = crops.find((c) => c.id === 'radish')!, stage = (t: SaveData) => growthOf(crop, t.progress.plots.millstone!.from, answeredOf(t.progress));
    expect([stage(s), stage(study(structuredClone(s), 10)), stage(study(structuredClone(s), 25)), stage(study(structuredClone(s), 45))]).toEqual([0, 1, 2, RIPE]);
    expect(does(s, { type: 'harvest', zone: 'millstone' }).refused).toBe('not-ready');
    expect(apply(s, { type: 'tick' }, new Date('2027-12-27T04:00:00Z'), content).save.progress.plots.millstone).toEqual(s.progress.plots.millstone!);
    s = does(study(s, 45), { type: 'harvest', zone: 'millstone' }).save;
    expect([countOf(s, cropItem('radish')), s.progress.plots.millstone, s.progress.grown.radish]).toEqual([YIELD, undefined, 1]);
    const fed = does(s, { type: 'feed', item: cropItem('radish') });
    expect([fed.refused, countOf(fed.save, cropItem('radish'))]).toEqual([null, YIELD - 1]);
    const gave = does(s, { type: 'give', zone: 'millstone', item: cropItem('radish') });
    expect([gave.gains.coins, gave.save.progress.helped.millstone]).toEqual([5, 1]);
  });
  test('不能種別的地方的東西、不能重複種、不能送買來的東西', () => {
    const s = does(defaultSave(), { type: 'plant', zone: 'millstone', crop: 'radish' }).save;
    expect(does(s, { type: 'plant', zone: 'millstone', crop: 'pumpkin' }).refused).toBe('unknown');
    expect(does(s, { type: 'plant', zone: 'three-lamps-harbor', crop: 'radish' }).refused).toBe('unknown');
    expect(does(s, { type: 'give', zone: 'millstone', item: 'star-berry' }).refused).toBe('unknown');
    expect(does(s, { type: 'harvest', zone: 'everlight' }).refused).toBe('unknown');
  });
  test('每一塊地：地方、作物、收禮的人都存在；每一種作物都有地方種，也都是能吃的東西', () => {
    for (const p of plots) {
      const zone = zones.find((z) => z.id === p.zone)!;
      expect(p.crops.filter((c) => !crops.some((e) => e.id === c))).toEqual([]);
      expect(p.give.filter((g) => !objectsOf(zone).some((o) => o.name === g.name)).map((g) => `${p.zone} ${g.name}`)).toEqual([]);
    }
    expect(crops.filter((c) => !plots.some((p) => p.crops.includes(c.id)) || itemById(cropItem(c.id))?.kind !== 'food')).toEqual([]);
    expect(new Set(plots.map((p) => p.zone)).size).toBe(plots.length);
  });
  test('擺在每個地方都不擋路、不擋門，也不和任務或痕跡搶位子', () => {
    const world = loadWorld(), met = defaultSave().progress;
    // 自己家那塊地，遇見小龍以後才看得到
    met.story[homeZone.story] = { beat: homeZone.beats.length, at: null, ending: 'e', turns: [] };
    for (const p of plots) {
      const z = world.zones.find((e) => e.id === p.zone)!, others = [...z.objects, ...quests.filter((q) => q.zone === z.id).flatMap((q) => q.adds ?? []), ...(traceFiles.find((t) => t.zone === z.id)?.traces ?? []).filter((t) => t.at)].filter((o) => !('room' in o && o.room));
      expect([p.zone, others.filter((o) => { const [w, h] = o.size ?? [1, 1], [c, r] = o.at!; return p.at[0] >= c && p.at[0] < c + w && p.at[1] >= r && p.at[1] < r + h; }).map((o) => o.id)]).toEqual([p.zone, []]);
      const mine = viewOf(zones.find((e) => e.id === p.zone)!, met).objects.find((o) => o.id === PLOT);
      expect([p.zone, mine?.at]).toEqual([p.zone, p.at]);
      z.objects.push(mine!);
    }
    // 沒有地的地方由任務總檢查去看，這裡不重走
    expect(checkPlaces(world, (id) => touched(id) && plots.some((p) => p.zone === id)).problems.map((p) => `${p.where}：${p.what}`)).toEqual([]);
  }, 60_000);
});
