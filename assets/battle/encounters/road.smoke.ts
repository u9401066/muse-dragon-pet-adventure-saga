/** 用正式怪物與題庫驗證從長明城外走出來的第一場。 */
import { expect, test } from 'bun:test';
import { defaultSave, type Grade } from '../../../src/save/types.ts';
import { foes, places, questionsFor } from '../../../src/ui/content.ts';
import '../../../src/ui/packs-all.ts';
import { RoadWatch } from './road.ts';

function journey(grade: Grade = 3) {
  const save = defaultSave('旅人', grade), watch = new RoadWatch();
  watch.arrive([600, 838]);
  const step = (n: number, ground = '=', roll = 0, now = 0, stops = places) =>
    watch.advance([600 - 10 * n, 838], ground, stops, save, foes, now, () => roll);
  for (let n = 1; n <= 6; n++) expect(step(n)).toBeUndefined();
  return { save, step };
}

for (const grade of [3, 4, 5, 6, 7] as const) test(`${grade} 年級每種地形都有適齡對手與選擇題`, () => {
  for (const [ground, rate] of Object.entries({ '=': .04, '.': .06, b: .05, t: .08 })) {
    const { save, step } = journey(grade), before = structuredClone(save);
    expect(step(7, ground, rate + .0001)).toBeUndefined();
    const e = step(8, ground, rate - .0001)!;
    expect(e).toBeDefined();
    expect(e.foe.level).toBe(grade < 5 ? 3 : 5);
    expect(e.foe.hp).toBeLessThanOrEqual(54);
    expect(e.maxDifficulty).toBe(2);
    expect(questionsFor(e.foe, save.progress.seen).some(q =>
      q.type === 'choice' && q.status === 'published' && q.difficulty <= e.maxDifficulty)).toBe(true);
    expect(save).toEqual(before);
  }
});

test('保護城鎮，停步、傳送不觸發，每次相遇後需要時間和步程兩者都足夠', () => {
  const { step } = journey();
  expect(step(6)).toBeUndefined();
  expect(step(7, '=', 0, 0, [{ ...places[0]!, at: [530, 792] }])).toBeUndefined();
  expect(step(12)).toBeUndefined();
  expect(step(13)).toBeDefined();
  expect(step(14, '=', 0, 21_000)).toBeUndefined();
  const { step: again } = journey();
  expect(again(7)).toBeDefined();
  for (let n = 8; n <= 23; n++) expect(again(n, '=', 0, 19_999, [])).toBeUndefined();
  expect(again(24, '=', 0, 20_000, [])).toBeDefined();
});

test('未孵化及低年級不遇敵，已復名的對手也不可超過年級', () => {
  expect(journey(2).step(7)).toBeUndefined();
  const { step, save } = journey();
  save.dragon.stage = 'egg';
  expect(step(7)).toBeUndefined();
  save.dragon.stage = 'hatchling';
  save.progress.restored.push('prow-siren');
  expect(step(8, 'b')?.foe.id).toBe('parchment-wyvern');
  const high = journey(5);
  high.save.progress.restored.push('prow-siren', 'loose-page', 'grain-measure');
  const sea = high.step(7, 'b')!;
  expect(sea.foe.id).toBe('prow-siren');
  expect(sea.maxDifficulty).toBe(3);
});

test('陸路每輪四種氣息，先碰平常練得少的，不會因為某種怪多就偏向那一科', () => {
  const { save, step } = journey(5);
  save.progress.restored = foes.map(f => f.id);
  for (const p of Object.values(save.progress.subjects)) p.answered = 25;
  save.progress.subjects.social.answered = 1;
  const before = structuredClone(save);
  expect(step(7, '=', 0, 0, [])?.foe.kind).toBe('relic');
  const road = new RoadWatch();
  road.arrive([0, 0]);
  const kinds = [];
  for (let i = 1; i <= 190; i++) {
    const hit = road.advance([10 * i, 0], '=', [], save, foes, 2000 * i, () => 0);
    if (hit) kinds.push(hit.foe.kind);
  }
  expect(kinds).toHaveLength(12);
  for (let i = 0; i < 12; i += 4) expect(kinds.slice(i, i + 4).sort()).toEqual(['paper', 'relic', 'stone', 'wild']);
  expect(save).toEqual(before);
});
