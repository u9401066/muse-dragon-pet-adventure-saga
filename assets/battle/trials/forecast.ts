/** 只描述這一回合實際會發生的事。用喚名引擎試算，不另維護一套傷害公式。 */
import { BREATH, type Breath } from '../../../src/engine/breath.ts';
import { cast, costOf, type Duel } from '../../../src/engine/duel.ts';
import { GIFTS, rankOf, TREE } from '../../../src/engine/skilltree.ts';

export function forecast(d: Duel, foe: Parameters<typeof cast>[2], air: Breath) {
  const { dealt, next } = cast(d, 'breath', foe, air);
  const rank = rankOf(d.team.arts, air);
  const name = TREE.dragon.find(b => b.id === air)?.skills[rank - 1]?.name ?? BREATH[air].name;
  const icon = air + '-' + Math.max(rank, 1);
  const effect = () => {
    if (next === d) return '還不能施放';
    if (!next.foeHp) return '這一擊就夠了';
    switch (air) {
      case 'fire': return (d.burn ? '重燃，' : '') + '接下來 ' + next.burn + ' 題各燒 ' + GIFTS.fire[rank] + ' 點';
      case 'wood': return next.hp === d.hp ? '體力已滿' : '回復 ' + (next.hp - d.hp) + ' 點體力';
      case 'ice': return (d.chill ? '重新算，' : '') + '減傷 ' + Math.round((1 - GIFTS.ice[rank]) * 100) + '%，持續 ' + next.chill + ' 次';
      case 'wind': return '拿回 ' + (next.stars - d.stars + costOf(d.team, 'breath')) + ' 顆星' + (next.streak > d.streak ? '，連對多算 ' + (next.streak - d.streak) + ' 次' : '');
      case 'earth': return d.shield ? '已經有盾，不會再加一面' : '土盾擋下次攻擊';
    }
  };
  return { name, icon, dealt, effect: effect() };
}
