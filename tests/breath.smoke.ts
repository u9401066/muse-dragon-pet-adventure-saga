/** Smoke／edge：五種氣息、外觀解鎖與久別獎勵（docs/elements.md） */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { awakened, BREATH, breathOf, BREATHS, idlest, LOOKS, looksFor, vigor } from '../src/engine/breath.ts';
import { apply, type Content } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';

const T0 = new Date('2026-12-24T04:00:00Z'), day = (n: number) => new Date(T0.getTime() + n * 86400_000);
const kinds = { ox: 'stone', crab: 'sea', kite: 'paper' } as const;
const content: Content = {
  question: () => ({ subject: 'math', difficulty: 1, answer: 0 }),
  foe: (id) => (id in kinds ? { level: 3, kind: kinds[id as keyof typeof kinds] } : undefined),
  ending: () => undefined, item: () => undefined, shop: () => undefined, chest: () => undefined,
  haggle: () => ({ id: 'h', band: 'low', says: 'Hi', prompt: '？', choices: ['a', 'b', 'c'], answer: 2, explanation: '。' }),
};
const good = (s: SaveData, ...bs: (typeof BREATHS)[number][]) => { for (const b of bs) s.progress.subjects[BREATH[b].subject] = { answered: 30, correct: 18, mastery: 40, unitsDone: [] }; return s; };

describe('smoke：五種氣息', () => {
  test('每種失名者對到不同的氣息；旺度落在 0–5', () => {
    expect((['stone', 'paper', 'sea', 'wild', 'relic'] as const).map(breathOf)).toEqual([...BREATHS]);
    expect([0, 19.9, 20, 99, 100].map(vigor)).toEqual([0, 0, 1, 4, 5]);
  });
  test('五種單一、十種雙氣息、三種稀有，各不重複', () => {
    const by = (n: number) => LOOKS.filter((l) => typeof l.needs !== 'number' && l.needs.length === n).map((l) => [...(l.needs as string[])].sort().join());
    expect([new Set(by(1)).size, new Set(by(2)).size, new Set(LOOKS.map((l) => l.id)).size]).toEqual([5, 10, 19]);
  });
  test('外觀看階段與已喚起的氣息', () => {
    const s = good(defaultSave('測試', 3, T0), 'fire', 'ice');
    expect(looksFor(s).map((l) => l.id)).toEqual(['silver']);
    s.dragon.stage = 'juvenile';
    expect(looksFor(s).map((l) => l.id)).toEqual(['silver', 'frost', 'flame']);
    s.dragon.stage = 'young';
    expect(looksFor(s).map((l) => l.id)).toContain('frostflame');
    expect(apply(s, { type: 'look', look: 'frostflame' }, T0, content).save.dragon.look).toBe('frostflame');
    expect(apply(s, { type: 'look', look: 'magma' }, T0, content).refused).toBe('unknown');
  });
});

describe('edge：五種氣息', () => {
  test('喚起過的氣息不會因為後來答錯而收回', () => {
    let s = good(defaultSave('測試', 3, T0), 'fire');
    for (let i = 0; i < 20; i++) s = apply(s, { type: 'answer', id: `q${i}`, choice: i ? 1 : 0 }, T0, content).save;
    expect(s.progress.subjects.math.correct / s.progress.subjects.math.answered).toBeLessThan(0.6);
    expect(awakened(s)).toEqual(['fire']);
  });
  test('久別獎勵：一天一次，只給最久沒用的氣息', () => {
    expect(idlest({})).toEqual([]);
    const first = apply(defaultSave('測試', 3, T0), { type: 'win', foe: 'ox' }, T0, content);
    expect(first.gains.berries).toBe(2);
    const other = apply(first.save, { type: 'win', foe: 'crab' }, T0, content);
    expect(other.gains.berries).toBe(3);
    expect(apply(other.save, { type: 'win', foe: 'kite' }, T0, content).gains.berries).toBe(2);
    expect(apply(other.save, { type: 'win', foe: 'ox' }, day(1), content).gains.berries).toBe(1);
    expect(apply(other.save, { type: 'win', foe: 'kite' }, day(1), content).gains.berries).toBe(3);
  });
  test('沒有新欄位的舊存檔照常載入', () => {
    const old = JSON.parse(readFileSync('dev-saves/legacy/v2-midgame.json', 'utf-8')), now = parseSave(old);
    expect(now.dragon).toMatchObject({ name: old.dragon.name, look: 'silver', breaths: [] });
    expect(now).toMatchObject({ progress: { breathed: {} }, daily: { rested: false } });
  });
});
