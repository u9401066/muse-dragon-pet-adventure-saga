/** 行囊：穿戴裝備、使用旅途用品、擺設龍巢（docs/items.md） */
import { useState } from 'react';
import type { Item } from '../content/schema.ts';
import { cursed, perkText, setsWorn, sideText } from '../engine/gear.ts';
import type { GameAction, Result } from '../save/actions.ts';
import { DRAGON_SLOTS, SLOTS, type SaveData, type Slot } from '../save/types.ts';
import { itemById, sets } from './content.ts';
import { iconOf, slotIcon } from './item-art.ts';

const SLOT_NAME: Record<Slot, string> = { weapon: '劍', shield: '盾', helm: '頭盔', armor: '鎧甲', gloves: '手套', boots: '靴子', belt: '腰帶', charm: '飾品', ring: '戒指', cape: '披風', bell: '鈴', crest: '額飾' };
const TABS = [['gear', '裝備'], ['tool', '用品'], ['food', '食物'], ['decor', '擺設'], ['material', '材料'], ['keepsake', '見聞']] as const;
const USE = { hint: '喚名時使用，劃掉一個錯誤選項。', heal: '喚名時使用，恢復 40 點體力。', home: '立刻回到長明城。' } as const;
const EMPTY = { gear: '還沒有裝備。燭火商鋪、芬恩的攤子和旅途中的箱子裡都找得到。', tool: '行囊裡沒有旅途用品。', food: '乾糧袋是空的。', decor: '還沒有擺設。擺出來的東西會出現在龍巢裡。', material: '還沒有材料。', keepsake: '路上遇到值得留下的小東西，會收在這裡。' };

export function describe(item: Item): string {
  return item.kind === 'gear' ? perkText(item) : item.kind === 'tool' ? USE[item.use] : item.kind === 'food' ? `飽食 +${item.effect.hunger}　心情 +${item.effect.mood}` : item.kind === 'material' ? '鍛造用的材料。' : item.kind === 'keepsake' ? item.story : '擺在龍巢裡。';
}
export function ItemCard({ item, note, lifted, children }: { item: Item; note?: string | undefined; lifted?: readonly string[]; children: React.ReactNode }) {
  const curse = item.kind === 'gear' ? item.curse : undefined, bound = cursed(item, lifted ?? []);
  return <article className="item"><img className={bound ? 'bound' : ''} src={iconOf(item)} alt="" /><div><b>{curse && !bound ? curse.trueName : item.name}{note && <small>{note}</small>}</b><p>{describe(item)}</p>{bound && <p className="curse">被詛咒：{sideText(curse!.side)}，戴上就脫不下來</p>}<p className="soft">{curse && !bound ? curse.text : item.text}</p></div><div className="do">{children}</div></article>;
}

export function Bag({ save, act, onHome, onLift, onClose }: { save: SaveData; act: (a: GameAction) => Result; /** 開始解咒戰 */ onLift: (item: string) => void; onHome: (item: string) => void; onClose: () => void }) {
  const [tab, setTab] = useState<Item['kind']>('gear');
  const own = save.inventory.flatMap(({ item, count }) => { const i = itemById(item); return i && count > 0 ? [{ i, count }] : []; });
  const list = own.filter((o) => o.i.kind === tab);
  const { lifted } = save.progress, stuck = (i: Item) => i.kind === 'gear' && cursed(itemById(save.equipment[i.slot] ?? ''), lifted);
  const worn = (id: string) => Object.values(save.equipment).includes(id);
  return (
    <section className="sheet bag">
      <div className="top"><h2>行囊</h2><span className="coins">{save.player.coins} 金幣</span></div>
      {([['希爾薇', SLOTS.filter((s) => !DRAGON_SLOTS.includes(s))], ['幼龍', DRAGON_SLOTS]] as const).map(([who, list]) => <div key={who} className="wear"><span>{who}</span><div className="slots">{list.map((s) => {
        const g = save.equipment[s] ? itemById(save.equipment[s]) : undefined;
        return <div key={s} className={g ? 'on' : ''}><img src={g ? iconOf(g) : slotIcon(s)} alt="" /><span>{SLOT_NAME[s]}</span></div>;
      })}</div></div>)}
      {tab === 'gear' && setsWorn(save.equipment, itemById, sets).map((s) => <p key={s.name} className="soft">{s.name}　{s.count} 件{s.text && `：${s.text}`}</p>)}
      <div className="tabs" role="tablist">{TABS.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div>
      <div className="scroll">
        {list.length === 0 && <p className="soft">{EMPTY[tab]}</p>}
        {list.map(({ i, count }) => (
          <ItemCard key={i.id} item={i} lifted={lifted} note={i.kind === 'gear' ? `${SLOT_NAME[i.slot]}` : `×${count}`}>
            {cursed(i, lifted) && <button type="button" className="quiet curse" onClick={() => onLift(i.id)}>解咒</button>}
            {i.kind === 'gear' && <button type="button" className={worn(i.id) ? 'quiet on' : 'quiet'} disabled={stuck(i)} onClick={() => act({ type: 'equip', item: i.id })}>{worn(i.id) ? '脫下' : '穿上'}</button>}
            {i.kind === 'decor' && <button type="button" className={save.nest.includes(i.id) ? 'quiet on' : 'quiet'} disabled={!save.nest.includes(i.id) && save.nest.length >= 3} onClick={() => act({ type: 'place', item: i.id })}>{save.nest.includes(i.id) ? '收起' : '擺出'}</button>}
            {i.kind === 'food' && <button type="button" className="quiet" onClick={() => act({ type: 'feed', item: i.id })}>餵龍</button>}
            {i.kind === 'tool' && i.use === 'home' && <button type="button" className="quiet" onClick={() => onHome(i.id)}>使用</button>}
          </ItemCard>))}
      </div>
      <button type="button" className="go" onClick={onClose}>收好行囊</button>
    </section>
  );
}
