/** 讓相同對手、答案次序、作答速度與用星習慣各跑兩次，比較一項改變。 */
import { answer, canUse, cast, heal, intentOf, newDuel, PLAYER_HP, HEAL } from '../../../src/engine/duel.ts';
import { xpAt } from '../../../src/engine/growth.ts';
import type { SaveData } from '../../../src/save/types.ts';
import { foes } from '../../../src/ui/content.ts';
import { teamFor } from '../../../src/ui/battle/team.ts';
import { rival } from '../../../src/ui/flow.ts';
import { act, start } from './ledger.ts';

export const patterns = ['11111', '11110', '11010', '10101', '00111'] as const;
export const cases = foes.flatMap(({ id }) => patterns.map(pattern => ({ id, pattern })));

export function base(later = false) {
  const save = start();
  if (later) {
    save.dragon.stage = 'young';
    save.dragon.xp = xpAt(30);
    save.dragon.essence = { fire: 150, earth: 150, wind: 150, wood: 150, ice: 150 };
    save.sylvie.level = 6;
    save.sylvie.battleXp = 2000;
    save.progress.restored = foes.map(f => f.id);
  }
  return save;
}

export function withItem(s: SaveData, shop: string, item: string) {
  const paid = act({ ...s, player: { ...s.player, coins: 1000 } }, { type: 'buy', shop, item }).save;
  return item === 'soup-jar' ? paid : act(paid, { type: 'equip', item }).save;
}

export function duel(save: SaveData, sample: typeof cases[number], soup = false, defend = false) {
  const { id, pattern } = sample;
  const foe = rival({ foe: id, script: null, object: null, next: null }, save);
  let d = newDuel(foe.hp, teamFor(save, id)), drank = false, hits = 0, firstBreath = 0;
  while (d.hp > 0 && d.foeHp > 0) {
    if (d.answered > 100) throw Error('戰鬥超出題數範圍 ' + id);
    if (soup && !drank && d.hp <= PLAYER_HP - HEAL) { d = heal(d); drank = true; }
    const hit = answer(d, pattern[d.answered % pattern.length] === '1', d, foe, .25);
    if (hit.taken > 0) hits++;
    d = hit.next;
    if (defend && intentOf(d.turn, foe.period) === 'heavy' && canUse(d, 'guard', foe)) {
      d = cast(d, 'guard', foe).next;
    } else if (canUse(d, 'breath', foe)) {
      if (!firstBreath) firstBreath = d.answered;
      d = cast(d, 'breath', foe).next;
    }
  }
  return { won: d.foeHp === 0, hp: d.hp, turns: d.answered, hits, drank, firstBreath };
}

export function compare(s: SaveData, next: SaveData, soup = false, defend = false) {
  const results = cases.map(c => ({ ...c, a: duel(s, c, false, defend), b: duel(next, c, soup, defend) }));
  const both = results.filter(({ a, b }) => a.won && b.won);
  return {
    wins: results.filter(({ b }) => b.won).length,
    saves: results.filter(({ a, b }) => !a.won && b.won).length,
    losses: results.filter(({ a, b }) => a.won && !b.won).length,
    fewer: both.filter(({ a, b }) => b.turns < a.turns).length,
    safer: both.filter(({ a, b }) => b.hits < a.hits).length,
    longer: both.filter(({ a, b }) => b.turns > a.turns).length,
    hp: both.filter(({ a, b }) => b.hp > a.hp).length,
    spent: results.filter(({ b }) => b.drank && b.won).length,
    both: both.length,
  };
}
