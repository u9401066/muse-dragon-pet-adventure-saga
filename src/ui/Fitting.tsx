/** 開戰前換裝：只列孩子真的有的裝備，換了就穿上、能力立刻改變（docs/battle.md） */
import { ItemIcon } from '../../assets/items/icons/ItemIcon.tsx';
import { compareGear } from '../../assets/items/checks/compare.ts';
import { cursed, forged, perksOf } from '../engine/gear.ts';
import type { GameAction, Result } from '../save/actions.ts';
import { SLOTS, type SaveData } from '../save/types.ts';
import { describe, SLOT_NAME, titleOf, TOTAL, tally } from './Bag.tsx';
import { itemById, sets } from './content.ts';

/** 每個部位手上有哪些可以換；一個部位一件都沒有就不列 */
export function racks(save: SaveData) {
  const { tempered } = save.progress, own = save.inventory.flatMap(({ item, count }) => { const i = forged(itemById(item), tempered); return i?.kind === 'gear' && count > 0 ? [i] : []; });
  return SLOTS.map((slot) => ({ slot, items: own.filter((i) => i.slot === slot) })).filter((r) => r.items.length > 0);
}

export function Fitting({ save, act, onDone }: { save: SaveData; act: (a: GameAction) => Result; onDone: () => void }) {
  const { equipment, progress: { lifted, tempered } } = save, find = (id: string) => forged(itemById(id), tempered);
  const sum = perksOf(equipment, find, lifted, sets, save.sylvie), power = TOTAL.filter(([k]) => sum[k] !== 0).map(([k, t]) => `${t} ${tally(k, sum[k])}`);
  return <>
    <h2>戰前換裝</h2>
    <p className="soft" role="status">{power.length ? `現在的力量：${power.join('、')}` : '身上還沒有裝備加成。點一件穿上。'}</p>
    <div className="wearing">{racks(save).map(({ slot, items }) => {
      const stuck = cursed(find(equipment[slot] ?? ''), lifted);
      return <section key={slot}><h3>{SLOT_NAME[slot]}{stuck && <small>被詛咒鎖住，要先解開詛咒</small>}</h3>
        {items.map((i) => <button type="button" key={i.id} aria-pressed={equipment[slot] === i.id} disabled={stuck} onClick={() => act({ type: 'equip', item: i.id })}>
          <ItemIcon item={i} alt="" /><span>{titleOf(i, lifted)}<small>{describe(i)}</small><small>{compareGear(save, i, itemById, sets)}</small></span><em>{equipment[slot] === i.id ? '穿著' : '換上'}</em></button>)}</section>;
    })}</div>
    <button type="button" data-back className="go" onClick={onDone}>換好了</button>
  </>;
}
