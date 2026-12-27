/** Smoke／edge：五種氣息、外觀解鎖與久別獎勵（docs/elements.md） */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { awakened, BREATH, breathOf, BREATHS, attuned, forceOf, idlest, LOOKS, mateOf } from '../src/engine/breath.ts';
import type { Foe } from '../src/content/schema.ts';
import { AIR_XP, airLevel } from '../src/engine/growth.ts';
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
const good = (s: SaveData, ...bs: (typeof BREATHS)[number][]) => { for (const b of bs) s.progress.subjects[BREATH[b].subject] = { answered: 30, correct: 18, mastery: 40, reach: 3, unitsDone: [] }; return s; };

describe('smoke：五種氣息', () => {
  test('每種失名者對到不同的氣息；氣息落在 0–5 級', () => {
    expect((['stone', 'paper', 'sea', 'wild', 'relic'] as const).map(breathOf)).toEqual([...BREATHS]);
    expect([0, 59, 60, 300, 9999].map(airLevel)).toEqual([0, 0, 1, 3, 5]);
  });
  test('五種單一、十種雙氣息、三種稀有，各不重複', () => {
    const by = (n: number) => LOOKS.filter((l) => typeof l.needs !== 'number' && l.needs.length === n).map((l) => [...(l.needs as string[])].sort().join());
    expect([new Set(by(1)).size, new Set(by(2)).size, new Set(LOOKS.map((l) => l.id)).size]).toEqual([5, 10, 19]);
  });
  test('舊存檔：記住氣息就換過的樣子全部保留', () => {
    const old = good(defaultSave('測試', 3, T0), 'fire', 'ice') as unknown as { dragon: Record<string, unknown> };
    old.dragon.stage = 'juvenile'; old.dragon.look = 'frost'; delete old.dragon.forms; delete old.dragon.hearts; delete old.dragon.essence;
    const now = parseSave(old);
    expect([now.dragon.look, now.dragon.forms, now.dragon.hearts]).toEqual(['frost', ['frost', 'flame'], {}]);
    expect(parseSave({ ...now, dragon: { ...now.dragon, forms: [] } }).dragon.forms).toEqual([]);
  });
});

describe('edge：五種氣息', () => {
  test('打贏哪一種失名者，就練到哪一種氣息；第一次最多，當天再練越來越少', () => {
    let s = defaultSave('測試', 3, T0);
    const won = [T0, T0, T0, day(1)].map((at) => { const r = apply(s, { type: 'win', foe: 'ox' }, at, content); s = r.save; return r.gains.air?.xp; });
    expect(won).toEqual([AIR_XP.first, AIR_XP.practice, AIR_XP.again, AIR_XP.practice]);
    expect([s.dragon.essence, awakened(s)]).toEqual([{ fire: 65 }, ['fire']]);
    const road = apply(s, { type: 'win', foe: 'crab', road: true }, T0, content);
    expect([road.gains.air, road.gains.xp, road.save.progress.restored]).toEqual([{ breath: 'ice', xp: AIR_XP.road, level: null }, 0, ['ox']]);
  });
  test('龍巢推薦的夥伴一天換一位，今天練過的不再推薦，領過了就不推薦', () => {
    const s = defaultSave('測試', 3, T0), at = (n: number) => day(n).toISOString().slice(0, 10), mates = ['a', 'b', 'c'].map((id) => ({ id, kind: 'stone' }) as unknown as Foe), other = { id: 'x', kind: 'sea' } as unknown as Foe;
    expect(mateOf(s, mates, at(0))).toBeUndefined(); // 每一種都一樣久
    s.progress.breathed = { wood: at(0), ice: at(0), wind: at(0), earth: at(0) };
    expect(new Set([1, 2, 3].map((n) => mateOf(s, [...mates, other], at(n))!.id))).toEqual(new Set(['a', 'b', 'c']));
    const daily = { ...s.daily, date: at(1), practiced: ['a', 'b'] };
    expect(mateOf({ ...s, daily }, mates, at(1))!.id).toBe('c');
    expect(mateOf({ ...s, daily: { ...daily, practiced: ['a', 'b', 'c'] } }, mates, at(1))).toBeUndefined();
    expect(mateOf({ ...s, daily: { ...daily, rested: true } }, mates, at(1))).toBeUndefined();
    // 昨天領過的，今天重新算
    expect(mateOf({ ...s, daily: { ...daily, rested: true } }, mates, at(2))).toBeDefined();
  });
  test('光是答題不長氣息，但會讓龍息更有力；升級時會說一聲', () => {
    const s = defaultSave('測試', 3, T0), after = apply(s, { type: 'answer', id: 'q', choice: 0 }, T0, content).save;
    expect(after.dragon.essence).toEqual({}); expect(forceOf(after, 'fire')).toBeGreaterThan(0);
    after.dragon.essence = { fire: 50 };
    expect(apply(after, { type: 'win', foe: 'ox' }, T0, content).gains.air?.level).toBe(1);
  });
  test('本命跟著樣子走；星紋以上是練得最深的幾種', () => {
    const s = defaultSave('測試', 3, T0); s.dragon.essence = { wind: 500, fire: 300, earth: 90, ice: 10 };
    const at = (look: string) => { s.dragon.look = look; return attuned(s); };
    expect([at('silver'), at('magma'), at('starry')]).toEqual([[], ['earth', 'fire'], ['wind', 'fire', 'earth']]);
  });
  test('舊存檔換算成氣息經驗：門照樣開著，旺度不會變少', () => {
    const { essence: _, ...dragon } = good(defaultSave('測試', 3, T0), 'fire').dragon, base = good(defaultSave('測試', 3, T0), 'fire');
    const now = parseSave({ ...base, dragon, progress: { ...base.progress, restored: ['net-crab', 'fog-bell'] } });
    expect([now.dragon.essence, awakened(now)]).toEqual([{ fire: 150, ice: 80 }, ['fire', 'ice']]);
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
    expect(now.dragon).toMatchObject({ name: old.dragon.name, look: 'silver', breaths: ['fire', 'wood', 'ice'], essence: { fire: 150, wood: 150, ice: 60 } });
    expect(now).toMatchObject({ progress: { breathed: {} }, daily: { rested: false } });
  });
});
