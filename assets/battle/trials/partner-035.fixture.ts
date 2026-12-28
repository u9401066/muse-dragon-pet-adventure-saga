/** 僅供試算，封存 74d1e62a 的出招規則。 */
import { SLASH_BASE } from '../../../src/engine/battle.ts';
import { breathOf, type Breath } from '../../../src/engine/breath.ts';
import { canUse, cast, intentOf, timeout, PLAYER_HP, spellsOf, type Duel } from '../../../src/engine/duel.ts';
import type { Foe } from '../../../src/content/schema.ts';

type Plan = { skill: 'guard' | 'combo' } | { skill: 'breath'; air: Breath };
/** 只看已答完時能看見的狀態。不讀下一題、正解或道具。 */
export function partner(d: Duel, foe: Pick<Foe, 'kind' | 'period' | 'power'> & Partial<Pick<Foe, 'id'>>): Plan | undefined {
  if (!d.answered || d.hp <= 0 || d.foeHp <= 0) return;
  const lacks = breathOf(foe.kind);
  const airs = canUse(d, 'breath', foe) ? spellsOf(d.team, lacks) : [];
  const combo = canUse(d, 'combo', foe);
  const breath = (air: Breath): Plan => ({ skill: 'breath', air });
  // 能收尾就不讓對手再出手。同樣能收尾，優先用花星少的龍息。
  for (const air of airs) if (!cast(d, 'breath', foe, air).next.foeHp) return breath(air);
  if (combo && !cast(d, 'combo', foe).next.foeHp) return { skill: 'combo' };
  if (!d.acted && intentOf(d.turn, foe.period) === 'heavy' && canUse(d, 'guard', foe)) {
    if (combo && d.team.attuned?.includes('earth')) return { skill: 'combo' };
    if (airs.length && !airs.includes('earth') && d.hp > 2 * timeout(d, foe).taken && cast(d, 'breath', foe, lacks).next.foeHp <= SLASH_BASE[1]) return breath(lacks);
    return airs.includes('earth') ? breath('earth') : { skill: 'guard' };
  }
  if (d.hp <= PLAYER_HP / 2 && airs.includes('wood')) return breath('wood');
  if (combo) return { skill: 'combo' };
  if (airs.length) return breath(lacks);
}
