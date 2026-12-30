/** 給商店的單次試算。不讀取整本題庫，也不寫回存檔。 */
import type { Gear } from '../../../src/content/schema.ts';
import { answer, canUse, equippedTime, newDuel, spellPower, timeout, type Team } from '../../../src/engine/duel.ts';
import { speedBonus } from '../../../src/engine/foe.ts';
import { cursed } from '../../../src/engine/gear.ts';
import type { SaveData } from '../../../src/save/types.ts';
import { itemById } from '../../../src/ui/content.ts';
import { teamFor } from '../../../src/ui/battle/team.ts';

export function purse(coins: number, price: number, have: number) {
  return (have ? `有 ${have} 個，` : '') + (price > coins ? `還差 ${price - coins} 枚` : `買後剩 ${coins - price} 枚`);
}

const opponent = { power: 20, period: 5 };
function three(team: Team) {
  let d = newDuel(999, team), first = 0;
  for (let i = 1; i <= 3; i++) {
    d = answer(d, true, d, opponent, speedBonus(15, 30)).next;
    if (!first && canUse(d, 'breath', opponent)) first = i;
  }
  return { slash: 999 - d.foeHp, first };
}

export function example(s: SaveData, gear: Gear) {
  const old = s.equipment[gear.slot];
  if (old && (old === gear.id || cursed(itemById(old), s.progress.lifted))) return '';
  const k = gear.perk.kind;
  if (!['time', 'stars', 'guard', 'slash', 'breath'].includes(k)) return '';
  const before = teamFor(s, 'stone-ox');
  const after = teamFor({ ...s, equipment: { ...s.equipment, [gear.slot]: gear.id } }, 'stone-ox');
  if (before.perks[k] === after.perks[k]) return '';
  const change = (what: string, unit: string, value: (t: Team) => number) => {
    const a = value(before), b = value(after);
    return a === b ? `${what}仍是 ${a} ${unit}。` : `${what}從 ${a} 變成 ${b} ${unit}。`;
  };
  switch (k) {
    case 'guard': return change('第一下受到 20 點攻擊，扣的體力', '點', t => timeout(newDuel(999, t), opponent).taken);
    case 'slash': return change('開場連對三題，每題用一半時間，三劍合計', '點', t => three(t).slash);
    case 'breath': return change('對石牛吐一口火息，威力', '點', t => spellPower(t, 'fire', 'fire'));
    case 'stars': return change('不用餘燼，第一次放龍息要連答對的題數', '題', t => three(t).first);
    case 'time': return s.settings.time === 'off' ? '' : change('以限時 30 秒為例，作答時間', '秒', t => equippedTime(30, t.perks.time)!);
    default: return '';
  }
}
