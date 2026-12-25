/** Smoke／edge：心石試煉、用心石進化與換樣子（docs/heart-stones.md） */
import { describe, expect, test } from 'bun:test';
import { BREATH, BREATHS, LOOKS, type Breath } from '../src/engine/breath.ts';
import { doorOf, formOf, formsOf, guardOf, HEART_MAX, LAYERS, levelsOf, trialOf } from '../src/engine/hearts.ts';
import { xpAt } from '../src/engine/growth.ts';
import { apply, taipeiDate, type Content, type GameAction } from '../src/save/actions.ts';
import { settleBatch } from '../src/save/server.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import '../src/ui/packs-all.ts';
import { heartFoe, heartQuestions } from '../src/ui/content.ts';

const T0 = new Date('2026-12-25T04:00:00Z'), day = (n: number) => new Date(T0.getTime() + n * 86400_000);
const content: Content = { question: () => undefined, foe: () => undefined, ending: () => undefined, item: () => undefined, shop: () => undefined, chest: () => undefined, haggle: () => { throw new Error('沒有'); } };
const awake = (...bs: Breath[]): SaveData => { const s = defaultSave('測試', 3, T0); for (const b of bs) s.progress.subjects[BREATH[b].subject] = { answered: 30, correct: 18, mastery: 40, unitsDone: [] }; return s; };
const run = (s: SaveData, now: Date, ...as: GameAction[]) => as.reduce((x, a) => { const r = apply(x, a, now, content); expect(r.refused).toBeNull(); return r.save; }, s);
const down = (breath: Breath): GameAction[] => Array.from({ length: LAYERS }, () => ({ type: 'layer', breath }));

describe('smoke：心石', () => {
  test('三層走完得到一顆；當天門睡著，隔天可以再拿', () => {
    let s = awake('fire');
    expect(doorOf(s, 'fire', taipeiDate(T0))).toBe('open');
    s = run(s, T0, ...down('fire').slice(0, 2));
    expect([trialOf(s, 'fire').layer, s.dragon.hearts]).toEqual([2, {}]);
    const last = apply(s, { type: 'layer', breath: 'fire' }, T0, content);
    expect([last.gains.heart, last.save.dragon.hearts.fire]).toEqual(['fire', 1]);
    expect(apply(last.save, { type: 'layer', breath: 'fire' }, T0, content).refused).toBe('not-ready');
    expect(run(last.save, day(1), ...down('fire')).dragon.hearts.fire).toBe(2);
  });
  test('一路長到古龍：每次都用掉心石，樣子跟著心石走', () => {
    let s = awake(...BREATHS);
    s.dragon.xp = xpAt(80); s.progress.lighthouses = 5; s.dragon.needs.bond = 100;
    s.dragon.hearts = { fire: 3, wood: 2, ice: 3, wind: 2, earth: 1 };
    const seen: string[] = [];
    for (const hearts of [['fire'], ['ice', 'fire'], ['ice', 'wood', 'wind'], [...BREATHS]] as Breath[][]) { s = run(s, T0, { type: 'evolve', hearts }); seen.push(`${s.dragon.stage}:${s.dragon.look}`); }
    expect(seen).toEqual(['juvenile:flame', 'young:frostflame', 'adult:starry', 'ancient:myriad']);
    expect(s.dragon.hearts).toEqual({});
  });
  test('長大以後再用心石換樣子，換過的隨時換回來', () => {
    let s = awake('ice'); s.dragon.stage = 'juvenile'; s.dragon.hearts = { ice: 1 };
    s = run(s, T0, { type: 'reshape', look: 'frost', hearts: ['ice'] }, { type: 'look', look: 'silver' }, { type: 'look', look: 'frost' });
    expect([formsOf(s).map((l) => l.id), s.dragon.hearts]).toEqual([['silver', 'frost'], {}]);
  });
  test('每種組合都對得到唯一的樣子', () => {
    for (const l of LOOKS) if (typeof l.needs !== 'number') expect(formOf(l.needs)).toBe(l);
    expect([3, 4, 5].map((n) => formOf(BREATHS.slice(0, n))?.id)).toEqual(['starry', 'aurora', 'myriad']);
  });
  test('越往下越難；兩個年級、五道門、每一層都有足夠的題目', () => {
    for (const won of [0, 1, 9]) for (let l = 1; l < LAYERS; l++) {
      expect(guardOf(l, won).hp).toBeGreaterThan(guardOf(l - 1, won).hp);
      expect(Math.min(...levelsOf(l, won))).toBeGreaterThan(Math.min(...levelsOf(l - 1, won)));
    }
    for (const g of [3, 5]) for (const b of BREATHS) for (const won of [0, 1]) for (let l = 0; l < LAYERS; l++) {
      const qs = heartQuestions(b, l, won, g, {});
      expect(qs.length).toBeGreaterThan(20);
      expect(qs.every((q) => levelsOf(l, won).includes(q.difficulty))).toBe(true);
      expect(heartFoe(b, l, won).inscription.length).toBeGreaterThan(5);
    }
  });
});

describe('edge：心石', () => {
  test('氣息還沒記住，門不開；帶滿了要先用掉', () => {
    const s = defaultSave('測試', 3, T0);
    expect([doorOf(s, 'fire', '2026-12-25'), apply(s, { type: 'layer', breath: 'fire' }, T0, content).refused]).toEqual(['shut', 'not-ready']);
    const full = awake('fire'); full.dragon.hearts = { fire: HEART_MAX };
    expect(doorOf(full, 'fire', '2026-12-25')).toBe('full');
  });
  test('數量不對、重複、沒有的心石都不能進化，也不會被扣', () => {
    const s = awake('fire', 'ice'); s.dragon.stage = 'juvenile'; s.dragon.xp = xpAt(25); s.progress.lighthouses = 1; s.dragon.hearts = { fire: 2, ice: 1 };
    for (const hearts of [['fire'], ['fire', 'fire'], ['fire', 'wood'], []] as Breath[][]) { const r = apply(s, { type: 'evolve', hearts }, T0, content); expect([r.refused, r.save.dragon.hearts]).toEqual(['not-ready', { fire: 2, ice: 1 }]); }
    expect(apply(s, { type: 'reshape', look: 'magma', hearts: ['fire', 'earth'] }, T0, content).refused).toBe('unknown');
    expect(apply(s, { type: 'reshape', look: 'frost', hearts: ['fire'] }, T0, content).refused).toBe('unknown');
  });
  test('輸了留在原來那一層，念回的字也留著', () => {
    const s = run(awake('fire'), T0, { type: 'layer', breath: 'fire' }, { type: 'lose', foe: 'heart:fire', back: 0.6 });
    expect(trialOf(s, 'fire').layer).toBe(1);
    expect(s.progress.losses['heart:fire']?.kept).toBeCloseTo(0.2);
    expect(run(s, T0, { type: 'layer', breath: 'fire' }).progress.losses['heart:fire']).toBeUndefined();
    expect(apply(s, { type: 'lose', foe: 'heart:沒有', back: 0 }, T0, content).refused).toBe('unknown');
  });
  test('伺服器用同一套規則重算，擋下不合理的心石', () => {
    const batch = (actions: unknown[]) => ({ id: 'b1', actions });
    expect(settleBatch(awake('fire'), batch(down('fire')), T0, content).save.dragon.hearts.fire).toBe(1);
    expect(() => settleBatch(awake('fire'), batch([{ type: 'evolve', hearts: ['gold'] }]), T0, content)).toThrow();
  });
});
