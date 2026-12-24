/** 商店：買、賣、和芬恩議價（docs/items.md） */
import { useState } from 'react';
import type { Shop as ShopData } from '../content/schema.ts';
import { countOf, priceFor, resale, taipeiDate, type GameAction, type Refusal, type Result } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { ItemCard } from './Bag.tsx';
import { content, itemById, nameOf } from './content.ts';
import { Choices, useShuffled } from './Quiz.tsx';
import { dataUri, FIGURES } from './world/figures.ts';

const NO: Partial<Record<Refusal, string>> = { poor: '金幣還不夠。答題、測繪和找夥伴練習都能賺到金幣。', owned: '這件正在使用，先脫下或收起來才能賣。' };

export function Shop({ shop, save, act, onClose }: { shop: ShopData; save: SaveData; act: (a: GameAction) => Result; onClose: () => void }) {
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const [say, setSay] = useState(shop.greeting);
  const [deal, setDeal] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const now = new Date(), today = taipeiDate(now);
  const haggled = save.daily.date === today ? save.daily.haggled : null;
  const q = content.haggle(today, save.player.grade), s = useShuffled(q.id, q.choices, q.answer);
  const stock = shop.stock.flatMap((id) => { const i = itemById(id); return i ? [i] : []; });
  const mine = save.inventory.flatMap(({ item, count }) => { const i = itemById(item); return i?.price && count > 0 ? [{ i, count }] : []; });
  const run = (a: GameAction, done: string) => { const { refused } = act(a); setSay(refused ? NO[refused] ?? '這個現在不行。' : done); };
  if (deal) return (
    <section className="sheet">
      <p className="count">芬恩看著你，等你回話</p>
      <h2 className="ask" lang="en">“{q.says}”</h2><p>{q.prompt}</p>
      <Choices choices={s.choices} answer={s.answer} picked={picked} done={picked.length > 0} once onPick={(i) => { act({ type: 'haggle', choice: q.choices.indexOf(s.choices[i]!) }); setPicked([i]); }} />
      {picked.length > 0 && <p className="why">{q.explanation}</p>}
      <button type="button" className={picked.length ? 'go' : 'quiet'} onClick={() => { if (picked.length) setSay(picked[0] === s.answer ? 'You got it! 今天都算你九折。' : 'Not quite. 沒關係，明天再來聊。'); setDeal(false); }}>{picked.length ? '看看商品' : '先不聊'}</button>
    </section>
  );
  return (
    <section className="sheet bag">
      <div className="top"><h2>{shop.name}</h2><span className="coins">{save.player.coins} 金幣</span></div>
      <div className="keeper"><span className="face"><img src={dataUri(FIGURES[shop.keeper]!)} alt={nameOf(shop.keeper)} /></span><p role="status">{say}</p></div>
      {shop.haggle && (haggled === 'won' ? <p className="note good">今天打九折</p>
        : haggled === null && <button type="button" className="quiet" onClick={() => setDeal(true)}>和芬恩議價（聽懂他的話，今天打九折）</button>)}
      <div className="tabs" role="tablist">{([['buy', '買'], ['sell', '賣']] as const).map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div>
      <div className="scroll">
        {tab === 'buy' ? stock.map((i) => {
          const cost = priceFor(save, shop, i, now), have = countOf(save, i.id), sold = i.kind === 'gear' && have > 0;
          return <ItemCard key={i.id} item={i} note={sold ? undefined : have > 0 ? `有 ${have} 個` : undefined}>
            <button type="button" className="quiet" disabled={sold} aria-label={sold ? `已經有${i.name}` : `買${i.name}，${cost} 金幣`} onClick={() => run({ type: 'buy', shop: shop.id, item: i.id }, shop.thanks)}>{sold ? '已擁有' : <><b className={save.player.coins < cost ? 'short' : ''}>{cost}</b> 金幣</>}</button></ItemCard>;
        }) : mine.length === 0 ? <p className="soft">沒有可以賣的東西。</p> : mine.map(({ i, count }) => (
          <ItemCard key={i.id} item={i} note={`×${count}`}><button type="button" className="quiet" aria-label={`賣掉${i.name}，${resale(i)} 金幣`} onClick={() => run({ type: 'sell', item: i.id }, `收下了，這是 ${resale(i)} 枚金幣。`)}>賣 {resale(i)}</button></ItemCard>))}
      </div>
      <button type="button" className="go" onClick={onClose}>離開</button>
    </section>
  );
}
