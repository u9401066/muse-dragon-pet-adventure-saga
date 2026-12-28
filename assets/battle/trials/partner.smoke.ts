import { expect, test } from 'bun:test';
import { answer, canUse, cast, newDuel, NEW_TEAM, timeout } from '../../../src/engine/duel.ts';
import { partner, partnerTurn } from './partner.ts';

const foe = { kind: 'stone' as const, period: 4, power: 20 };
const d = { ...newDuel(300), answered: 2, stars: 3 };
const charge = { ...d, turn: 2 };
const heavy = { ...d, turn: 3 };

test('一擊會倒下時先保護，能復名就不必挨打，也不重疊護盾', () => {
  const risk = { ...d, hp: 20 };
  expect(partner(risk, foe)).toEqual({ skill: 'guard' });
  expect(partner({ ...risk, foeHp: 18 }, foe)).toEqual({ skill: 'breath', air: 'fire' });
  expect(partner({ ...risk, shield: true }, foe)).toEqual({ skill: 'breath', air: 'fire' });
  expect(partner({ ...risk, team: { ...NEW_TEAM, arts: ['earth-1'] } }, foe)).toEqual({ skill: 'breath', air: 'earth' });
  const team = { ...NEW_TEAM, arts: ['wood-1'] };
  expect(partner({ ...risk, team, hp: 6 }, foe)).toEqual({ skill: 'breath', air: 'wood' });
  expect(partner({ ...risk, team, hp: 5 }, foe)).toEqual({ skill: 'guard' });
  expect(partner({ ...heavy, stars: 5, team: { ...NEW_TEAM, attuned: ['earth'] } }, foe)).toEqual({ skill: 'combo' });
});

test('立盾看價錢：平常要兩顆，只有這一擊就會倒下才立；星星不夠就先存，不會卡住', () => {
  for (const hp of [21, 50, 100]) for (const stars of [0, 1, 2]) for (const turn of [0, 1]) expect(partner({ ...d, hp, stars, turn }, foe)).toBeUndefined();
  expect([0, 1, 2].map((stars) => partner({ ...d, hp: 20, stars }, foe))).toEqual([undefined, undefined, { skill: 'guard' }]);
  // 連對三題的加強會還一顆，可是要先付得出兩顆
  expect(partner({ ...d, hp: 20, stars: 1, chain: 3 }, foe)).toBeUndefined();
  // 紅牌子時一顆就立得起來
  expect([0, 1].map((stars) => partner({ ...heavy, stars }, foe))).toEqual([undefined, { skill: 'guard' }]);
});

test('蓄力時吐完龍息，答對一題就來得及立盾。只剩一星又半血，就先立盾', () => {
  expect(partner(charge, foe)).toEqual({ skill: 'breath', air: 'fire' });
  const ready = answer(cast(charge, 'breath', foe).next, true, { difficulty: 1 }, foe, 0).next;
  expect(ready.stars).toBe(1);
  expect(partner(ready, foe)).toEqual({ skill: 'guard' });
  const weak = { ...charge, hp: 50, stars: 1 };
  expect(partner(weak, foe)).toEqual({ skill: 'guard' });
  const protectedTurn = answer(cast(weak, 'guard', foe).next, false, { difficulty: 1 }, foe, 0);
  expect(protectedTurn.next.shield).toBe(true);
  expect(timeout(protectedTurn.next, foe)).toMatchObject({ blocked: true, taken: 0 });
});

test('差一題就能合擊時留星，吐息接一劍就夠時先吐息', () => {
  const close = { ...d, stars: 4 };
  expect(partnerTurn(close, foe)).toBe('留星星等合擊');
  const after = answer(close, true, { difficulty: 1 }, foe, 0).next;
  expect(partner(after, foe)).toEqual({ skill: 'combo' });
  expect(partner({ ...close, foeHp: 28 }, foe)).toEqual({ skill: 'breath', air: 'fire' });
  const moon = { ...d, team: { ...NEW_TEAM, arts: ['full-moon'] } };
  expect(partnerTurn(moon, foe)).toBe('留星星等合擊');
  expect(partner(d, foe)).toEqual({ skill: 'breath', air: 'fire' });
  expect(partner({ ...d, team: { ...NEW_TEAM, arts: ['wind-1'] } }, foe)).toEqual({ skill: 'breath', air: 'wind' });
});

test('所有回合只用已學招式。兩次預告相同，沒有重複結算，也不替孩子作答', () => {
  for (const stars of [0,1,2,3,4,5]) for (const hp of [0,1,20,50,100]) for (const turn of [0,1,2,3]) for (const shield of [true,false]) {
    const before = { ...d, stars, hp, turn, shield };
    const old = structuredClone(before);
    const plan = partner(before, foe);
    expect(partner(before, foe)).toEqual(plan);
    expect(before).toEqual(old);
    if (!plan) continue;
    expect(canUse(before, plan.skill, foe)).toBe(true);
    const { next } = cast(before, plan.skill, foe, plan.skill === 'breath' ? plan.air : undefined);
    expect(next).not.toBe(before);
    expect([next.turn, next.answered]).toEqual([turn, before.answered]);
  }
});
