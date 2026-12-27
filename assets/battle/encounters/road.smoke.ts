/** 用正式怪物與題庫驗證從長明城外走出來的第一場。 */
import { STROLL, SCALE } from '../../../src/engine/realm.ts';
import { expect, test } from 'bun:test';
import { defaultSave, type Grade } from '../../../src/save/types.ts';
import { foes, places, questionsFor } from '../../../src/ui/content.ts';
import '../../../src/ui/packs-all.ts';
import { realm } from '../../../src/ui/realm.ts';
import { RoadWatch, sheltered } from './road.ts';

function journey(grade: Grade = 3) {
  const save = defaultSave('旅人', grade), watch = new RoadWatch();
  // 這支檢查照「適中」的腳程寫；預設的「偶爾」在下面另外查
  save.settings.encounterRate = 'normal';
  watch.arrive([0, 0]);
  const step = (n: number, ground = '=', roll = 0, now = 0, stops = places) =>
    watch.advance([n, 0], ground, stops, save, foes, now, () => roll);
  for (let n = 1; n <= 36; n++) expect(step(n)).toBeUndefined();
  return { save, step };
}

for (const grade of [3, 4, 5, 6, 7] as const) test(`${grade} 年級每種地形都有適齡對手與選擇題`, () => {
  for (const ground of ['=', '.', 'b', 't']) {
    const { save, step } = journey(grade), before = structuredClone(save);
    expect(step(37, ground, .9999)).toBeUndefined();
    const e = step(38, ground, 0)!;
    expect(e).toBeDefined();
    expect(e.foe.level).toBe(grade < 5 ? 3 : 5);
    expect(e.foe.hp).toBeLessThanOrEqual(54);
    expect(e.maxDifficulty).toBe(2);
    expect(questionsFor(e.foe, save.progress.seen).some(q =>
      q.type === 'choice' && q.status === 'published' && q.difficulty <= e.maxDifficulty)).toBe(true);
    expect(save).toEqual(before);
  }
});

test('保護城鎮，停下再久也不補抽，瞬移不算腳程', () => {
  const { step } = journey();
  expect(step(36)).toBeUndefined();
  expect(step(37, '=', 0, 0, [{ ...places[0]!, at: [37, 10] }])).toBeUndefined();
  expect(step(41)).toBeUndefined();
  expect(step(42)).toBeDefined();
  for (let i = 0; i < 30; i++) expect(step(42, '=', 0, 120000)).toBeUndefined();
  for (let n = 43; n <= 78; n++) expect(step(n, '=', 0, 121000, [])).toBeUndefined();
  expect(step(79, '=', 0, 122000, [])).toBeDefined();
});

test('選擇影子頻率會改變保護腳程，沒選過的走「偶爾」', () => {
  expect(defaultSave('旅人', 3).settings).toMatchObject({ encounters: true, encounterRate: 'rare' });
  for (const [rate, first] of [[undefined, 68], ['rare', 68], ['normal', 37], ['often', 25]] as const) {
    const save = defaultSave('旅人', 3), w = new RoadWatch();
    Object.assign(save.settings, {encounterRate:rate});
    w.arrive([0,0]);
    for(let i=1;i<first;i++) expect(w.advance([i,0],'=',[],save,foes,i*600,()=>0)).toBeUndefined();
    expect(w.advance([first,0],'=',[],save,foes,first*600,()=>0)).toBeDefined();
  }
});

test('站前、島心、岔路與故事點安全，兩站中間仍可遇見影子', () => {
  const r = realm(), stops = [...places, ...r.stations];
  for (const s of stops) expect(sheltered(s.at, stops)).toBe(true);
  for (const s of r.stations) if (s.isle) expect(sheltered(s.isle, stops)).toBe(true);
  for (const s of r.spots) for (const q of [s.at, s.mouth]) expect(sheltered(q, stops)).toBe(true);
  const pair = [{at: [0, 0], isle: null}, {at: [40, 0], isle: null}] as const;
  expect(sheltered([7, 0], pair)).toBe(true);
  expect(sheltered([20, 0], pair)).toBe(false);
  const { save, step } = journey();
  save.settings.encounters = false;
  expect(step(37)).toBeUndefined();
  save.settings.encounters = true;
  expect(step(38)).toBeDefined();
});

test('未孵化及低年級不遇敵，已復名的對手也不可超過年級', () => {
  expect(journey(2).step(37)).toBeUndefined();
  const { step, save } = journey();
  save.dragon.stage = 'egg';
  expect(step(37)).toBeUndefined();
  save.dragon.stage = 'hatchling';
  save.progress.restored.push('prow-siren');
  expect(step(38, 'b')?.foe.id).toBe('parchment-wyvern');
  const high = journey(5);
  high.save.progress.restored.push('prow-siren', 'loose-page', 'grain-measure');
  const sea = high.step(37, 'b')!;
  expect(sea.foe.id).toBe('prow-siren');
  expect(sea.maxDifficulty).toBe(3);
});

test('陸路每輪四種氣息，先碰平常練得少的，不會因為某種怪多就偏向那一科', () => {
  const { save, step } = journey(5);
  save.progress.restored = foes.map(f => f.id);
  for (const p of Object.values(save.progress.subjects)) p.answered = 25;
  save.progress.subjects.social.answered = 1;
  const before = structuredClone(save);
  expect(step(37, '=', 0, 0, [])?.foe.kind).toBe('relic');
  const road = new RoadWatch();
  road.arrive([0, 0]);
  const kinds = [];
  for (let i = 1; i <= 1200; i++) {
    const hit = road.advance([i, 0], '=', [], save, foes, 500 * i, () => 0);
    if (hit) kinds.push(hit.foe.kind);
  }
  expect(kinds).toHaveLength(32);
  for (let i = 0; i < 32; i += 4) expect(kinds.slice(i, i + 4).sort()).toEqual(['paper', 'relic', 'stone', 'wild']);
  expect(save).toEqual(before);
});

test('五境沿路走，離開保護區後確實有遇敵機會，不會整條路互相覆蓋', () => {
  const map = realm(), stops = [...places, ...map.stations], save = defaultSave('旅人', 3);
  for (const region of map.k.regions) {
    const watch = new RoadWatch(), start = region.stops[0]!.at, end = region.stops[3]!.at;
    const path = map.route(start, end).filter((_, i) => i % 2 === 0);
    path.push(end);
    watch.arrive(start);
    let [x, y] = start, frame = 0, hits = 0;
    for (const [px, py] of path) {
      while (Math.hypot(px - x, py - y) >= .55) {
        if (++frame > 24000) throw Error(region.id);
        const ds = STROLL / 20 / SCALE / Math.hypot(px - x, py - y);
        const next = map.step(x, y, (px - x) * ds, (py - y) * ds);
        x = next.x; y = next.y;
        if (frame % 3) continue;
        if (watch.advance([x, y], map.ground(x, y), stops, save, foes, frame * 50, () => 0)) {
          expect(sheltered([x, y], stops)).toBe(false);
          hits++;
        }
      }
    }
    expect(hits, region.id).toBeGreaterThan(0);
    expect(hits, region.id).toBeLessThanOrEqual(Math.floor(frame * .05 / 20) + 1);
  }
});
