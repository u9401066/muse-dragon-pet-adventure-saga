/** 商店：買、賣、和芬恩議價（docs/items.md） */
import { useState } from 'react';
import type { Item, Shop as ShopData } from '../content/schema.ts';
import { countOf, priceFor, resale, stockOf, taipeiDate, type GameAction, type Refusal, type Result } from '../save/actions.ts';
import { example, purse } from '../../assets/items/economy/advice.ts';
import { compareGear } from '../../assets/items/checks/compare.ts';
import { cursed, forged } from '../engine/gear.ts';
import { onShelf } from '../engine/quest.ts';
import { DRAGON_SLOTS, type SaveData } from '../save/types.ts';
import { describe, ItemCard } from './Bag.tsx';
import { content, itemById, sets } from './content.ts';
import { metNoOne } from './met.ts';
import { PEOPLE } from './art.ts';
import { Leave } from './Leave.tsx';
import { Choices, useShuffled } from './Quiz.tsx';
import { Face } from './Face.tsx';

const NO: Partial<Record<Refusal, string>> = { poor: '銅幣還不夠。喚名、測繪和找夥伴練習都能賺到銅幣。', owned: '這件正在使用，先脫下或收起來才能賣。', marked: '打磨過的東西有你的記號，我不敢收。', cursed: '這件東西被詛咒了，黏在身上脫不下來。' };
const KINDS = [['all', '全部'], ['gear', '裝備'], ['food', '食物'], ['tool', '用品'], ['decor', '擺設']] as const;

export function Shop({ shop, zone, save, act, onClose }: { shop: ShopData; zone: string; save: SaveData; act: (a: GameAction) => Result; onClose: () => void }) {
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const [say, setSay] = useState(shop.greeting);
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>('all');
  const [deal, setDeal] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const now = new Date(), today = taipeiDate(now);
  const haggled = save.daily.date === today ? save.daily.haggled : null;
  const q = content.haggle(today, save.player.grade), s = useShuffled(q.id, q.choices, q.answer);
  /** 還沒遇見希爾薇和小龍：小龍穿戴的、擺在龍巢裡的先不上架，買了也還沒有人可以穿 */
  const alone = metNoOne(save.progress), later = (i: Item) => alone && (i.kind === 'decor' || (i.kind === 'gear' && DRAGON_SLOTS.includes(i.slot)));
  const stock = stockOf(shop, zone).flatMap((id) => { const i = itemById(id); return i && !later(i) && onShelf(i, save.progress) ? [i] : []; });
  const kinds = KINDS.filter(([k]) => k === 'all' || stock.some((i) => i.kind === k)), local = shop.local?.[zone] ?? [], { tempered, lifted } = save.progress;
  /** 買之前先看得到身上那件，不必來回翻行囊 */
  const against = (i: Item): string | null => { if (i.kind !== 'gear') return null; const id = save.equipment[i.slot]; if (id === i.id) return '已經穿在身上了。'; const w = id ? forged(itemById(id), tempered) : undefined; return w ? `現在用的是${w.kind === 'gear' && w.curse && !cursed(w, lifted) ? w.curse.trueName : w.name}：${describe(w)}。` : '這個位置還空著。'; };
  const mine = save.inventory.flatMap(({ item, count }) => { const i = itemById(item); return i?.price && count > 0 ? [{ i, count }] : []; });
  const run = (a: GameAction, done: string) => { const { refused } = act(a); setSay(refused ? NO[refused] ?? '現在還不能這樣做。' : done); };
  if (deal) return (<>
    {picked.length === 0 && <Leave onLeave={() => setDeal(false)} />}
    <section className="sheet">
      <p className="count">芬恩看著你，等你回話</p>
      <h2 className="ask" lang="en">“{q.says}”</h2><p>{q.prompt}</p>
      <Choices choices={s.choices} answer={s.answer} picked={picked} done={picked.length > 0} once onPick={(i) => { act({ type: 'haggle', choice: q.choices.indexOf(s.choices[i]!) }); setPicked([i]); }} />
      {picked.length > 0 && <p className="why">{q.explanation}</p>}
      {picked.length > 0 && <button type="button" data-back className="go" onClick={() => { setSay(picked[0] === s.answer ? 'You got it! 今天全部算你九折。' : 'Not quite. 沒關係，明天再來聊。'); setDeal(false); }}>看看商品</button>}
    </section></>
  );
  return (
    <section className="sheet bag">
      <div className="top"><h2>{shop.name}</h2><span className="coins">{save.player.coins} 銅幣</span></div>
      <div className="keeper"><Face code={PEOPLE[shop.who] ?? shop.keeper} name={shop.who} /><p role="status">{say}</p></div>
      {shop.haggle && (haggled === 'won' ? <p className="note good">今天打九折，算完有零頭就進一枚。</p>
        : haggled === null && <button type="button" className="quiet" onClick={() => setDeal(true)}>跟芬恩殺價（聽懂他的話，今天打九折）</button>)}
      <div className="tabs" role="tablist">{([['buy', '買'], ['sell', '賣']] as const).map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div>
      {tab === 'buy' && kinds.length > 2 && <div className="picks" role="group" aria-label="只看一種">{kinds.map(([k, t]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{t}</button>)}</div>}
      <div className="scroll">
        {tab === 'buy' ? stock.filter((i) => kind === 'all' || i.kind === kind).map((i) => {
          const cost = priceFor(save, shop, i, now), have = countOf(save, i.id), sold = i.kind === 'gear' && have > 0;
          const cloth = !alone && i.kind === 'gear' && sold && save.equipment[i.slot] !== i.id;
          return <ItemCard key={i.id} item={forged(i, tempered)} note={sold ? undefined : purse(save.player.coins, cost, have)} tag={local.includes(i.id) ? '當地才有' : undefined} against={i.kind === 'gear' && !alone ? [against(i), compareGear(save, i, itemById, sets), example(save, i)].filter(Boolean).join(' ') : null}>
            {cloth ? <button type="button" className="quiet" aria-label={`穿上${i.name}`} onClick={() => run({ type: 'equip', item: i.id }, `${i.name}，看起來很合適。`)}>穿上</button>
              : <button type="button" className="quiet" disabled={sold} aria-label={sold ? `已經有${i.name}` : `買${i.name}，${cost} 銅幣`} onClick={() => run({ type: 'buy', shop: shop.id, item: i.id }, shop.thanks)}>{sold ? '已擁有' : <><b className={save.player.coins < cost ? 'short' : ''}>{cost}</b> 銅幣</>}</button>}
          </ItemCard>;
        }) : mine.length === 0 ? <p className="soft">沒有可以賣的東西。</p> : mine.map(({ i, count }) => (
          <ItemCard key={i.id} item={i} note={`×${count}`}><button type="button" className="quiet" aria-label={`賣掉${i.name}，${resale(i)} 銅幣`} onClick={() => run({ type: 'sell', item: i.id }, `好，我收下了。這是 ${resale(i)} 枚銅幣。`)}>賣 {resale(i)}</button></ItemCard>))}
      </div>
      <button type="button" data-back className="go" onClick={onClose}>離開</button>
    </section>
  );
}
