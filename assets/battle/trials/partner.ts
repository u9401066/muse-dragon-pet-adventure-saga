import { breathOf, type Breath } from '../../../src/engine/breath.ts';
import { answer, canUse, cast, costOf, intentOf, timeout, PLAYER_HP, spellsOf, type Duel } from '../../../src/engine/duel.ts';
import type { Foe } from '../../../src/content/schema.ts';

type Plan = { skill: 'guard' | 'combo' } | { skill: 'breath'; air: Breath };
type Opponent = Pick<Foe, 'kind' | 'period' | 'power'> & Partial<Pick<Foe, 'id'>>;

/** 只看已答完時能看見的狀態。試算用當下難度和零速度加成，不讀下一題、正解或道具。 */
export function partnerTurn(d: Duel, foe: Opponent): Plan | '留星星等合擊' | undefined {
  if (!d.answered || d.hp <= 0 || d.foeHp <= 0) return;
  const lacks = breathOf(foe.kind);
  const airs = canUse(d, 'breath', foe) ? spellsOf(d.team, lacks) : [];
  const breath = (air: Breath): Plan => ({ skill: 'breath', air });
  const guard: Plan = { skill: 'guard' };
  const together: Plan = { skill: 'combo' };
  // 先看有沒有能直接復名的招式。把本命、破綻、裝備與連對加強都算進去。
  const options = airs.map(air => ({ air, ...cast(d, 'breath', foe, air) }));
  const finish = options.find(o => !o.next.foeHp);
  if (finish) return breath(finish.air);
  const strike = canUse(d, 'combo', foe) ? cast(d, 'combo', foe).next : undefined;
  if (strike && !strike.foeHp) return together;

  const intent = intentOf(d.turn, foe.period);
  const exposed = !d.acted && !d.shield;
  const earth = airs.includes('earth');
  const best = options.reduce<typeof options[number] | undefined>((a, b) => !a || b.dealt > a.dealt ? b : a, undefined);
  const incoming = timeout(d, foe).taken;
  const nextRight = (after: Duel) => answer(after, true, { difficulty: d.difficulty }, foe, 0).next;
  const close = (after: Duel) => nextRight(after).foeHp === 0;
  // 紅牌子時立盾只要一顆星，大招又必打，先擋。平常要兩顆，只在這一擊就會倒下時才立。能出招兼立盾就先用；星星不夠就往下找別的招。
  if (canUse(d, 'guard', foe) && !d.acted && (intent === 'heavy' || incoming >= d.hp)) {
    if (strike?.shield) return together;
    if (earth) return breath('earth');
    if (intent === 'heavy' && d.hp > 2 * incoming) {
      if (strike && close(strike)) return together;
      if (best && close(best.next)) return breath(best.air);
    }
    const wood = options.find(o => o.air === 'wood');
    if (intent === 'attack' && wood && timeout(wood.next, foe).next.hp > 0) return breath('wood');
    return guard;
  }

  if (strike && close(strike)) return together;
  if (d.hp <= PLAYER_HP / 2 && airs.includes('wood')) return breath('wood');
  if (strike) return together;
  // 蓄力時若星星剛好只夠立盾，答錯就立不起來。體力不足時先架盾，蓄力不耗盾。
  if (exposed && intent === 'charge') {
    if (earth) return breath('earth');
    if (best && close(best.next)) return breath(best.air);
    if (canUse(d, 'guard', foe) && d.stars === costOf(d, 'guard', foe) && d.hp <= PLAYER_HP / 2) return guard;
  }
  if (!best) return;
  if (!close(best.next)) {
    if (canUse(nextRight(d), 'combo', foe)) return '留星星等合擊';
    if (exposed && intent === 'attack' && airs.includes('wind') && d.streak < 2) return breath('wind');
  }
  return breath(best.air);
}

export function partner(d: Duel, foe: Opponent): Plan | undefined {
  const turn = partnerTurn(d, foe);
  return typeof turn === 'string' ? undefined : turn;
}
