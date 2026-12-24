/** 行囊：穿戴裝備、使用旅途用品、擺設龍巢（docs/items.md） */
import { useState } from 'react';
import type { Item } from '../content/schema.ts';
import { perkText } from '../engine/gear.ts';
import type { GameAction, Result } from '../save/actions.ts';
import { SLOTS, type SaveData, type Slot } from '../save/types.ts';
import { itemById } from './content.ts';
import { iconOf, slotIcon } from './item-art.ts';

const SLOT_NAME: Record<Slot, string> = { weapon: '劍', shield: '盾', charm: '飾品', cape: '披風', bell: '鈴' };
const TABS = [['gear', '裝備'], ['tool', '用品'], ['food', '食物'], ['decor', '擺設']] as const;
const USE = { hint: '喚名時使用，劃掉一個錯誤選項。', heal: '喚名時使用，恢復 40 點體力。', home: '立刻回到長明城。' } as const;
const EMPTY = { gear: '還沒有裝備。燭火商鋪、芬恩的攤子和旅途中的箱子裡都找得到。', tool: '行囊裡沒有旅途用品。', food: '乾糧袋是空的。', decor: '還沒有擺設。擺出來的東西會出現在龍巢裡。' };

export function describe(item: Item): string {
  return item.kind === 'gear' ? perkText(item) : item.kind === 'tool' ? USE[item.use] : item.kind === 'food' ? `飽食 +${item.effect.hunger}　心情 +${item.effect.mood}` : '擺在龍巢裡。';
}
export function ItemCard({ item, note, children }: { item: Item; note?: string | undefined; children: React.ReactNode }) {
  return <article className="item"><img src={iconOf(item)} alt="" /><div><b>{item.name}{note && <small>{note}</small>}</b><p>{describe(item)}</p><p className="soft">{item.text}</p></div><div className="do">{children}</div></article>;
}

export function Bag({ save, act, onHome, onClose }: { save: SaveData; act: (a: GameAction) => Result; onHome: (item: string) => void; onClose: () => void }) {
  const [tab, setTab] = useState<Item['kind']>('gear');
  const own = save.inventory.flatMap(({ item, count }) => { const i = itemById(item); return i && count > 0 ? [{ i, count }] : []; });
  const list = own.filter((o) => o.i.kind === tab);
  const worn = (id: string) => Object.values(save.equipment).includes(id);
  return (
    <section className="sheet bag">
      <div className="top"><h2>行囊</h2><span className="coins">{save.player.coins} 金幣</span></div>
      <div className="slots">{SLOTS.map((s) => {
        const g = save.equipment[s] ? itemById(save.equipment[s]) : undefined;
        return <div key={s} className={g ? 'on' : ''}><img src={g ? iconOf(g) : slotIcon(s)} alt="" /><span>{g?.name ?? SLOT_NAME[s]}</span></div>;
      })}</div>
      <p className="who"><span>希爾薇</span><span>幼龍</span></p>
      <div className="tabs" role="tablist">{TABS.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div>
      <div className="scroll">
        {list.length === 0 && <p className="soft">{EMPTY[tab]}</p>}
        {list.map(({ i, count }) => (
          <ItemCard key={i.id} item={i} note={i.kind === 'gear' ? `${SLOT_NAME[i.slot]}` : `×${count}`}>
            {i.kind === 'gear' && <button type="button" className={worn(i.id) ? 'quiet on' : 'quiet'} onClick={() => act({ type: 'equip', item: i.id })}>{worn(i.id) ? '脫下' : '穿上'}</button>}
            {i.kind === 'decor' && <button type="button" className={save.nest.includes(i.id) ? 'quiet on' : 'quiet'} disabled={!save.nest.includes(i.id) && save.nest.length >= 3} onClick={() => act({ type: 'place', item: i.id })}>{save.nest.includes(i.id) ? '收起' : '擺出'}</button>}
            {i.kind === 'food' && <button type="button" className="quiet" onClick={() => act({ type: 'feed', item: i.id })}>餵龍</button>}
            {i.kind === 'tool' && i.use === 'home' && <button type="button" className="quiet" onClick={() => onHome(i.id)}>使用</button>}
          </ItemCard>))}
      </div>
      <button type="button" className="go" onClick={onClose}>收好行囊</button>
    </section>
  );
}
