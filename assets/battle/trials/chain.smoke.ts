import { expect, test } from 'bun:test';
import { answer, canUse, cast, charged, heal, newDuel, NEW_TEAM, timeout } from '../../../src/engine/duel.ts';
import { partner } from './partner.ts';
import { forecast } from './forecast.ts';

const foe = { kind: 'stone' as const, period: 3, power: 10 };
const q = { difficulty: 1 as const };
const fresh = (...arts: string[]) => newDuel(500, { ...NEW_TEAM, arts });
const play = (bits: string) => [...bits].reduce((d, bit) => answer(d, bit === '1', q, foe, 0).next, fresh());
const ready = { ...play('111'), stars: 5 };

test('答對數相同，三題連對才加強。失誤保留已存的一次，不能疊加', () => {
  expect(play('11100').correct).toBe(play('10101').correct);
  expect(charged(play('11100'))).toBe(true);
  expect(charged(play('10101'))).toBe(false);
  expect(play('110').chain).toBe(0);
  expect(play('111111').chain).toBe(3);
  expect(charged(heal(ready))).toBe(true);
  expect(timeout(ready, foe).next.chain).toBe(3);
  expect(fresh().chain).toBe(0);
});

test('送星、風息與錯了再想不代答。花普通技能不會清掉連對進度', () => {
  const d = { ...fresh('wind-1','wind-2','try-again'), stars: 5 };
  const wind = cast(d, 'breath', foe, 'wind').next;
  expect(wind).toMatchObject({ streak: 2, chain: 0 });
  const one = answer(wind, true, q, foe, 0).next;
  expect(one).toMatchObject({ streak: 3, chain: 1 });
  expect(answer(one, false, q, foe, 0).next).toMatchObject({ streak: 3, chain: 0 });
  expect(cast(one, 'guard').next.chain).toBe(1);
});

test('三種技能都不推進回合、不多挨打。加強只扣一次，剩餘銘文限制實際傷害', () => {
  for (const skill of ['guard','breath','combo'] as const) {
    const plain = cast({ ...ready, chain: 0 }, skill, foe);
    const r = cast(ready, skill, foe);
    expect(r.next).toMatchObject({ turn: ready.turn, answered: 3, correct: 3, hp: ready.hp, acted: false, chain: 0, difficulty: ready.difficulty });
    expect(r.dealt - plain.dealt).toBe(skill === 'guard' ? 0 : skill === 'breath' ? 4 : 12);
    expect(r.next.stars).toBe(skill === 'guard' ? 4 : skill === 'breath' ? 2 : 0);
  }
  // 紅牌子時一顆，還一顆，等於不用星星
  expect([1, 2].map((turn) => cast({ ...ready, turn }, 'guard', foe).next.stars)).toEqual([5, 5]);
  const guard = cast(ready, 'guard').next;
  expect(cast(guard, 'breath', foe).dealt).toBe(18);
  expect(forecast(ready, foe, 'fire').dealt).toBe(22);
  expect(cast({ ...ready, foeHp: 1 }, 'combo', foe).dealt).toBe(1);
  const late = timeout(ready, foe).next;
  expect(answer(cast(late, 'guard').next, false, q, foe, 0).taken).toBe(0);
});

test('無效出招不扣加強。夥伴等到答題後才行動，優先收尾或擋大招', () => {
  for (const d of [{...ready, hp:0}, {...ready, foeHp:0}, {...ready, stars:0}, {...ready, shield:true}]) {
    expect(cast(d, 'guard').next).toBe(d);
  }
  expect(cast(ready, 'breath', foe, 'ice').next).toBe(ready);
  expect(partner({ ...fresh(), stars: 5 }, foe)).toBeUndefined();
  const heavy = { ...ready, turn: 2 };
  expect(partner(heavy, foe)).toEqual({ skill: 'guard' });
  expect(partner({ ...heavy, foeHp: 21 }, foe)).toEqual({ skill: 'breath', air: 'fire' });
  expect(partner({ ...heavy, foeHp: 45 }, foe)).toEqual({ skill: 'combo' });
  expect(partner({ ...heavy, team: fresh('earth-1').team }, foe)).toEqual({ skill: 'breath', air: 'earth' });
  expect(partner({ ...ready, hp: 45, stars: 3, team: fresh('wood-1').team }, foe)).toEqual({ skill: 'breath', air: 'wood' });
  for (const stars of [0,1,2,3,4,5]) for (const hp of [0,1,50,100]) for (const turn of [1,2,3]) {
    const d = { ...ready, stars, hp, turn };
    const plan = partner(d, foe);
    if (plan) expect(canUse(d, plan.skill, foe)).toBe(true);
  }
});

test('每題獨立四選一，窮舉六題的加強機會', () => {
  let hits = 0;
  for (let n = 0; n < 4096; n++) {
    const bits = [...n.toString(4).padStart(6, '0')].map(k => k === '0' ? '1' : '0').join('');
    if (charged(play(bits))) hits++;
  }
  expect(hits).toBe(208);
});
