import { expect, test } from 'bun:test';
import { cast, newDuel, NEW_TEAM } from '../../../src/engine/duel.ts';
import { TREE } from '../../../src/engine/skilltree.ts';
import { forecast } from './forecast.ts';

const foe = { id: 'net-crab', kind: 'stone' as const, period: 3 };
const arts = TREE.dragon.flatMap(b => b.skills.map(skill => skill.id));
const duel = { ...newDuel(500, { ...NEW_TEAM, arts }), stars: 5, turn: 2 };

test('各階名稱、圖示和打出的數字一致，試算不花星星', () => {
  for (const branch of TREE.dragon) {
    const have: string[] = [];
    for (const skill of branch.skills) {
      have.push(skill.id);
      const d = { ...duel, team: { ...NEW_TEAM, arts: have } };
      const air = skill.breath!;
      const r = forecast(d, foe, air);
      expect(r).toMatchObject({ icon: skill.id, name: skill.name, dealt: cast(d, 'breath', foe, air).dealt });
      expect(d.stars).toBe(5);
    }
  }
});

test('破綻和落石只加一次，剩一點時不預告下一回合的效果', () => {
  expect(forecast(duel, foe, 'earth').dealt).toBe(15 + 9 + 14);
  expect(forecast({ ...duel, foeHp: 1 }, foe, 'fire')).toMatchObject({ dealt: 1, effect: '這一擊就夠了' });
  expect(forecast({ ...duel, shield: true }, foe, 'earth').effect).toContain('已經有盾');
});

test('木息顯示這次能補多少，風、冰、火顯示實際效果', () => {
  for (const [hp, amount] of [[30, 30], [50, 30], [51, 20], [96, 4]] as const)
    expect(forecast({ ...duel, hp }, foe, 'wood').effect).toBe('回復 ' + amount + ' 點體力');
  expect(forecast(duel, foe, 'wood').effect).toBe('體力已滿');
  expect(forecast(duel, foe, 'wind').effect).toBe('拿回 2 顆星，連對多算 2 次');
  expect(forecast(duel, foe, 'ice').effect).toBe('減傷 65%，持續 2 次');
  expect(forecast(duel, foe, 'fire').effect).toBe('接下來 2 題各燒 12 點');
});
