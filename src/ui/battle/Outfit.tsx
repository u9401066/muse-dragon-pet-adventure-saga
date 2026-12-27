/** 只讀開戰時的穿戴，不在答題時加按鈕，也不從加成猜測是哪件物品。 */
import { ItemIcon } from '../../../assets/items/icons/ItemIcon.tsx';
import { DRAGON_SLOTS, SLOTS } from '../../save/types.ts';
import { SLOT_NAME, titleOf, TOTAL, tally } from '../Bag.tsx';
import { wornItems } from '../battle-art.ts';
import type { Bout } from './useBout.ts';

export function Outfit({ bout }: { bout: Bout }) {
  const { team } = bout.round.duel;
  if (!team.equipment) return null;
  const worn = wornItems(team.equipment), lifted = bout.props.dress?.save.progress.lifted ?? [];
  if (!worn.length) return null;
  const perks = TOTAL.filter(([k]) => team.perks[k] !== 0).map(([k,label]) => k === 'time' && bout.props.time === 'off' ? '這場不限時' : label + ' ' + tally(k,team.perks[k]));
  return <details className="battle-kit">
    <summary>查看本場裝備（{worn.length} 件）</summary>
    <p>{perks.length ? '全隊能力（含技能）　' + perks.join('、') : '目前沒有額外加成。'}</p>
    {SLOTS.map(slot => {
      const item = worn.find(i => i.slot === slot);
      return item && <div key={slot}><ItemIcon item={item} alt="" />
        <span><small>{DRAGON_SLOTS.includes(slot) ? '龍' : '騎士'}・{SLOT_NAME[slot]}</small>{titleOf(item,lifted)}</span></div>;
    })}
  </details>;
}
