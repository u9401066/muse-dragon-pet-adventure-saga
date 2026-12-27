/** 一場戰鬥怎麼收尾：五種戰鬥離開、重來、輸、贏以後去哪裡，哪些要記、哪些要保留。畫面上的走法用 scripts/play/battle.cjs */
import { expect, test } from 'bun:test';
import { LAYERS } from '../src/engine/hearts.ts';
import { apply, type GameAction } from '../src/save/actions.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { content, foes, heartOf } from '../src/ui/content.ts';
import { rivalAt, xpAt } from '../src/engine/growth.ts';
import { against, billOf, gradesFor, nextOf, prizeOf, rival, startOf, type Close, type Fight } from '../src/ui/flow.ts';

const foe = foes[0]!.id, RING = 'clinging-ring';
const plain: Fight = { foe, object: 'wyvern', next: null, script: null };
const story: Fight = { foe, object: null, next: 'b10', script: 'q3-lost-ring' };
const curse: Fight = { foe: 'ink-wraith', object: null, next: null, script: null, curse: RING };
const heart = (layer: number): Fight => ({ foe: heartOf('fire').layers[layer]!.foe, object: null, next: null, script: null, heart: { breath: 'fire', layer, won: 0 } });
const run = (save: SaveData, actions: readonly GameAction[]) => actions.reduce((s, a) => { const r = apply(s, a, new Date(), content); expect(r.refused).toBeNull(); return r.save; }, save);
const go = (f: Fight, saved = true) => Object.fromEntries((['won', 'lost', 'left', 'again', 'retry', 'rest'] as Close[]).map((how) => [how, nextOf(f, how, saved)]));

test('地圖上的失名者：離開留在原地，輸了去營火，休息才回鎮上', () => {
  expect(go(plain)).toEqual({ won: { to: 'map' }, lost: { to: 'camp' }, left: { to: 'map' }, again: { to: 'fight' }, retry: { to: 'fight' }, rest: { to: 'town' } });
});
test('劇情戰：贏了翻到下一格，營火邊重來從開戰前讀起，離開不會把故事往前推', () => {
  const before = { to: 'story', script: 'q3-lost-ring', at: undefined } as const;
  expect(go(story)).toEqual({ won: { ...before, at: 'b10' }, lost: { to: 'camp' }, left: { to: 'map' }, again: { to: 'fight' }, retry: before, rest: { to: 'town' } });
  // 這一段的第一格就開打，還沒有記過停在哪裡：回到地圖上再找一次
  expect(nextOf(story, 'retry', false)).toEqual({ to: 'map' });
  expect(nextOf(story, 'won', false)).toEqual({ ...before, at: 'b10' });
});
test('解咒回行囊，試煉回門前；不會被帶回鎮上', () => {
  const bag = { to: 'bag' } as const, door = { to: 'hearts', at: 'fire', won: false } as const;
  expect(go(curse)).toEqual({ won: bag, lost: { to: 'camp' }, left: bag, again: { to: 'fight' }, retry: { to: 'fight' }, rest: bag });
  expect(go(heart(0))).toEqual({ won: door, lost: { to: 'camp' }, left: door, again: { to: 'fight' }, retry: { to: 'fight' }, rest: door });
  // 最底下那一層過了，才拿到心石
  expect(nextOf(heart(LAYERS - 1), 'won', false)).toEqual({ ...door, won: true });
  expect(nextOf(heart(LAYERS - 1), 'left', false)).toEqual(door);
});
test('輸了記一次，餘燼用掉；沒帶餘燼就不多記', () => {
  for (const f of [plain, story, curse, heart(0)]) {
    const save = defaultSave(); save.progress.ember = true;
    const after = run(save, billOf(f, false, { ember: true, restored: [], back: .5 }));
    expect(after.progress.ember).toBe(false);
    expect(after.progress.losses).toEqual({ [against(f)]: { times: 1, kept: .5 / 3 } });
    expect(billOf(f, false, { ember: false, restored: [], back: 0 }).map((a) => a.type)).toEqual(['lose']);
  }
});
test('夥伴陪練輸了不記；解咒與試煉借用同一個樣子，還是要記', () => {
  expect(billOf(plain, false, { ember: false, restored: [foe], back: 0 })).toEqual([]);
  expect(billOf(curse, false, { ember: false, restored: ['ink-wraith'], back: 0 })).toEqual([{ type: 'lose', foe: `curse:${RING}`, back: 0 }]);
});
test('輸過的對手下一次好打一點，贏了照舊；故事裡再遇到的老對手輸了也算，試煉與解咒不受影響', () => {
  const save = defaultSave(); save.dragon.stage = 'young'; save.dragon.xp = xpAt(40); save.progress.restored = [foe];
  const lose = (s: SaveData, f: Fight) => run(s, billOf(f, false, { ember: false, restored: s.progress.restored, back: 0 })), base = foes[0]!;
  const first = rival(story, save), again = lose(save, story), once = rival(story, again), more = rival(story, lose(again, story));
  expect([once.hp - base.hp, more.hp - base.hp]).toEqual([(first.hp - base.hp) / 2, (first.hp - base.hp) / 4].map(Math.round));
  expect(first.power).toBeGreaterThan(once.power); expect(once.power).toBeGreaterThanOrEqual(more.power);
  expect(rival(story, run(again, [prizeOf(story)]))).toEqual(first);
  // 找他練習，和故事裡遇到的一樣
  expect(rival(plain, save)).toEqual(first); expect(lose(save, plain)).toEqual(save);
  for (const f of [curse, heart(0)]) expect(rival(f, lose(save, f))).toEqual(rival(f, defaultSave()));
});
test('小龍練得比那一年級該有的還高，對手只跟著長一半：真的開打時也照年級算', () => {
  // 三年級讀完大約 24 級。練到 34 級，對手只長到 29 級的樣子；國一的 34 級還沒超過，照長
  const at = (level: number, grade: 3 | 7) => { const s = defaultSave('測試', grade); s.player.grade = grade; s.dragon.stage = 'young'; s.dragon.xp = xpAt(level); return rival(story, s); }, base = foes[0]!;
  const grown = (level: number) => { const g = rivalAt(level, 'young'); return [Math.round(base.hp + g.hp), Math.round(base.power * g.power)]; };
  const three = at(34, 3), seven = at(34, 7);
  expect([[three.hp, three.power], [seven.hp, seven.power]]).toEqual([grown(29), grown(34)]);
  expect(three.hp).toBeLessThan(seven.hp);
});
test('贏了只用掉餘燼，戰果各自記到該記的地方', () => {
  for (const f of [plain, story, curse, heart(0)]) expect(billOf(f, true, { ember: true, restored: [], back: 1 })).toEqual([{ type: 'kindle' }]);
  expect(prizeOf(plain)).toEqual({ type: 'win', foe });
  expect(prizeOf(curse)).toEqual({ type: 'lift', item: RING });
  expect(prizeOf(heart(1))).toEqual({ type: 'layer', breath: 'fire' });
  // 只念回一部分的劇情戰不算找回名字
  const part = run(defaultSave(), [prizeOf({ ...story, tune: { part: '還差一半。' } as Fight['tune'] })]);
  expect(part.progress.restored).toEqual([]);
  expect(run(defaultSave(), [prizeOf(story)]).progress.restored).toEqual([foe]);
});

test('開場的條件：國一的大戰分三句念，輸過就少一句；餘燼、上次念回的字和幫手都帶上場', () => {
  const save = defaultSave(), big = { ...story, foe: foes.find((f) => f.inscription.length > 8)!.id }, open = (s: SaveData) => startOf(big, rival(big, s), s, '湯瑪');
  save.player.grade = 7;
  expect(open(save)).toEqual({ ember: false, kept: 0, times: 0, ally: '湯瑪', verses: 3 });
  save.progress.ember = true; save.progress.losses = { [against(big)]: { times: 1, kept: .2 } };
  expect(open(save)).toEqual({ ember: true, kept: .2, times: 1, ally: '湯瑪', verses: 2 });
  save.progress.restored = [big.foe]; expect(open(save).ally).toBeNull();
});
test('第一場一定先載三年級的題庫，贏過以後只載做得到的；同一個年級不重複', () => {
  const save = defaultSave();
  expect(gradesFor({ level: 5 }, [4, 5], save)).toEqual([5, 4, 3]); expect(gradesFor({ level: 3 }, [3], save)).toEqual([3]);
  save.progress.restored = [foe]; expect(gradesFor({ level: 5 }, [4, 5], save)).toEqual([5, 4]);
});
