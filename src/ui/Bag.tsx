/** 行囊：穿戴裝備、使用旅途用品、擺設龍巢（docs/items.md）。版面與圖由 Codex 設計（assets/items/pack/README.md） */
import { useRef, useState, type CSSProperties } from 'react';
import type { Item } from '../content/schema.ts';
import { HEAL } from '../engine/duel.ts';
import { compareGear } from '../../assets/items/checks/compare.ts';
import { cursed, FORGE, forged, perksOf, perkText, setsWorn, type Perks } from '../engine/gear.ts';
import type { GameAction, Result } from '../save/actions.ts';
import { DRAGON_SLOTS, type SaveData, type Slot } from '../save/types.ts';
import { meal } from '../../assets/items/checks/consumables.ts';
import { Practice } from '../../assets/items/learning/Practice.tsx';
import { Figure } from '../../assets/items/pack/Dressing.tsx';
import { GUARD, REGALIA, TRUE_NAME, regaliaState } from '../engine/regalia.ts';
import { itemById, sets } from './content.ts';
import { metNoOne } from './met.ts';
import { ItemIcon } from '../../assets/items/icons/ItemIcon.tsx';
import { slotIcon } from './item-art.ts';
import bagArt from '../../assets/items/pack/art/bag.webp';
import coins from '../../assets/items/pack/art/coins.webp';
import corner from '../../assets/items/pack/art/corner.webp';
import dark from '../../assets/items/pack/art/dark.webp';
import hall from '../../assets/items/pack/art/hall.webp';
import armor from '../../assets/items/pack/art/armor.webp';
import label from '../../assets/items/pack/art/label.webp';
import pocket from '../../assets/items/pack/art/pocket.webp';
import red from '../../assets/items/pack/art/red.webp';
import socket from '../../assets/items/pack/art/socket.webp';
import stone from '../../assets/items/pack/art/stone.webp';
import { callOf } from '../engine/names.ts';
import { her } from './knight.ts';

export const SLOT_NAME: Record<Slot, string> = { weapon: '劍', shield: '盾', helm: '頭盔', armor: '鎧甲', gloves: '手套', boots: '靴子', belt: '腰帶', charm: '飾品', ring: '戒指', cape: '披風', bell: '鈴', crest: '額飾' };
const TABS = [['gear', '裝備'], ['food', '食物'], ['tool', '用品'], ['decor', '擺設'], ['material', '材料'], ['keepsake', '見聞']] as const;
const USE = { hint: '至少有三個選項才能劃掉一個錯的，每題限用一次。喚名成功才扣。', heal: `喚名時最多恢復 ${HEAL} 點體力，成功才扣。`, home: '回到長明城門外，用完就沒了。' } as const;
const EMPTY = { gear: '沒有收著的裝備。商店、箱子和幫助過的人，都可能給你一件。', tool: '行囊裡沒有旅途用品。', food: '乾糧袋是空的。', decor: '還沒有擺設。擺出來的東西會出現在龍巢裡。', material: '還沒有材料。想起名字的對手，會留下一點東西給你。', keepsake: '還沒有撿到什麼。在路上多找一找、多看一看。' } as const;
/** 還沒遇見希爾薇和小龍以前，不提誰能穿、誰能吃、龍巢在哪裡 */
const EMPTY_ALONE = { gear: '還沒有裝備。', tool: EMPTY.tool, food: EMPTY.food, decor: '還沒有擺設。', material: '還沒有材料。', keepsake: EMPTY.keepsake } as const;
const RACK: Record<'sylvie' | 'dragon', readonly [readonly Slot[], readonly Slot[]]> = { sylvie: [['helm', 'armor', 'weapon', 'gloves', 'boots'], ['charm', 'ring', 'shield', 'belt']], dragon: [['crest', 'cape'], ['bell']] };
export const TOTAL: readonly [keyof Perks, string][] = [['slash', '劍技傷害'], ['breath', '龍息傷害'], ['guard', '減少受到的傷害'], ['time', '作答時間'], ['pace', '走路速度'], ['sight', '探路範圍'], ['stars', '開戰的星星'], ['hint', '劃掉錯誤選項'], ['berry', '多得的星莓']];
const COUNTED: readonly (keyof Perks)[] = ['stars', 'hint', 'berry'];
export const tally = (k: keyof Perks, n: number): string => `${n > 0 ? '+' : ''}${COUNTED.includes(k) ? n : `${Math.round(n * 100)}%`}`;
const ART = Object.fromEntries(Object.entries({ corner, dark, hall, label, pocket, red, socket, stone }).map(([k, url]) => [`--${k}`, `url("${url}")`])) as CSSProperties;

export function describe(item: Item): string {
  return item.kind === 'gear' ? perkText(item) : item.kind === 'tool' ? USE[item.use] : item.kind === 'food' ? `飽食 +${item.effect.hunger}　心情 +${item.effect.mood}` : item.kind === 'material' ? '帶去路砧，可以加強裝備。' : item.kind === 'keepsake' ? item.story : '擺在龍巢裡。';
}
export const titleOf = (item: Item, lifted: readonly string[]): string => (item.kind === 'gear' && item.curse && !cursed(item, lifted) ? item.curse.trueName : item.name);
/** 商店的一列 */
export function ItemCard({ item, note, tag, against, children }: { item: Item; note?: string | undefined; /** 名字後面的小字 */ tag?: string | undefined; /** 和身上那件比 */ against?: string | null; children: React.ReactNode }) {
  return <article className="item"><ItemIcon item={item} alt="" /><div><b>{item.name}{note && <small>{note}</small>}{tag && <small>{tag}</small>}</b><p>{describe(item)}</p>{against && <p className="against">{against}</p>}<p className="soft">{item.text}</p></div><div className="do">{children}</div></article>;
}

type Panel = { item: string } | { slot: Slot } | 'stats';
export function Bag({ save, act, onHome, homeNearby, onLift, onClose }: { save: SaveData; homeNearby?: boolean; act: (a: GameAction) => Result; /** 開始解咒戰 */ onLift: (item: string) => void; onHome: (item: string) => void; onClose: () => void }) {
  const [who, setWho] = useState<'sylvie' | 'dragon'>('sylvie');
  const [tab, setTab] = useState<Item['kind']>('gear');
  const [panel, setPanel] = useState<Panel | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const { equipment, dragon } = save, { lifted } = save.progress, pet = callOf(dragon);
  const { tempered } = save.progress, find = (id: string) => forged(itemById(id), tempered);
  const wearing = (s: Slot): Item | undefined => (equipment[s] ? find(equipment[s]) : undefined);
  const worn = (id: string) => Object.values(equipment).includes(id), stuck = (s: Slot) => cursed(wearing(s), lifted);
  const own = save.inventory.flatMap(({ item, count }) => { const i = find(item); return i && count > 0 ? [{ i, count }] : []; });
  /** 還沒有旅伴：上面不畫人和格子，東西全列在下面，也還不能穿、不能餵 */
  const alone = metNoOne(save.progress);
  // 穿在身上的看上面的格子，下面只列收著的
  const list = own.filter(({ i }) => i.kind === tab && (alone || !(i.kind === 'gear' && worn(i.id))));
  const run = (a: GameAction, slot?: Slot) => { if (act(a).refused === null) { setPanel(null); if (slot) setWho(DRAGON_SLOTS.includes(slot) ? 'dragon' : 'sylvie'); } };
  const swap = () => setWho(who === 'sylvie' ? 'dragon' : 'sylvie'), name = who === 'sylvie' ? her() : pet;
  const state = regaliaState(save.progress), title = state === 'restored' ? TRUE_NAME : '失名的禮甲';
  const cell = (s: Slot) => {
    const g = wearing(s), base = s === 'armor' && !g, ready = s === 'armor' && state === 'ready';
    return <button key={s} type="button" className={`socket${g || base ? '' : ' empty'}${ready ? ' regalia-ready' : ''}`}
      aria-label={`${SLOT_NAME[s]}，${g ? titleOf(g, lifted) : base ? title : '沒有穿戴'}${ready ? '，可挑戰取回真名' : ''}`} onClick={() => setPanel(g ? { item: g.id } : { slot: s })}>
      {g ? <ItemIcon item={g} className={cursed(g, lifted) ? 'bound' : ''} /> : <img src={base ? armor : slotIcon(s)} alt="" />}{!g && !base && <span>{SLOT_NAME[s]}</span>}
    </button>;
  };
  const regalia = <div className="compare">
    <b>{title}</b>　{equipment.armor ? '已收起' : '穿戴中'} · {state === 'restored' ? (equipment.armor ? '穿回後減傷 ' : '減傷 ') + GUARD * 100 + '%' : '加成 0'}
    <p>{state === 'ready' ? '甲上的字又亮了。要替它找回名字嗎？' : state === 'lost' ? '最後一戰前，才能挑戰取回真名。'
      : equipment.armor ? '卸下身上的鎧甲就能穿回禮甲。' : state === 'restored' ? '胸甲上的字，正映著燈火。' : '甲上的字已經暗了。'}</p>
    {state === 'ready' && <div className="actions"><button type="button" className="slab red" onClick={() => onLift(REGALIA)}>挑戰取回真名</button></div>}
  </div>;

  /** 還沒有旅伴時的說明：只說這是什麼、有幾個 */
  const plain = (i: Item, count: number) => <><div className="focus"><ItemIcon item={i} alt="" /><div><small>{i.kind === 'gear' ? SLOT_NAME[i.slot] : `有 ${count} 個`}</small><h2>{titleOf(i, lifted)}</h2></div></div><p>{i.text}</p>{i.kind === 'keepsake' && <p className="memo">{i.story}</p>}</>;
  const body = (p: Panel) => {
    if (p === 'stats') {
      const sum = perksOf(equipment, find, lifted, sets, save.sylvie), rows = TOTAL.filter(([k]) => sum[k] !== 0), suits = setsWorn(equipment, itemById, sets);
      return <><h2>全身裝備的力量</h2>
        {rows.length ? rows.map(([k, t]) => <p className="line" key={k}>{t}<strong>{tally(k, sum[k])}</strong></p>) : <p>目前沒有裝備加成。</p>}
        {regalia}
        {suits.map((s) => <p key={s.name} className="compare"><b>{s.name}</b>　{s.count} 件{s.text && <><br />{s.text}</>}</p>)}</>;
    }
    if ('slot' in p) {
      const fits = own.filter(({ i }) => i.kind === 'gear' && i.slot === p.slot);
      return <><h2>{SLOT_NAME[p.slot]}</h2>{p.slot === 'armor' && regalia}{fits.length === 0 ? p.slot === 'armor' ? null : <p>行囊裡還沒有合適的{SLOT_NAME[p.slot]}。</p> : fits.map(({ i }) => (
        <button key={i.id} type="button" className="pick" onClick={() => setPanel({ item: i.id })}><ItemIcon item={i} alt="" /><span>{titleOf(i, lifted)}<small>{describe(i)}</small></span></button>))}</>;
    }
    const i = find(p.item), count = own.find((o) => o.i.id === p.item)?.count ?? 0;
    if (!i) return null;
    if (alone) return plain(i, count);
    const gear = i.kind === 'gear' ? i : null, on = worn(i.id), old = gear && !on ? wearing(gear.slot) : undefined, bound = cursed(i, lifted);
    // 穿在身上、又沒有別的事要說的時候是空的，不要留一條空格子
    const notes = gear && compareGear(save, gear, itemById, sets);
    const food = i.kind === 'food' ? meal(dragon, i) : null;
    const placed = save.nest.includes(i.id), fits = gear && on ? own.filter((o) => o.i.kind === 'gear' && o.i.slot === gear.slot && o.i.id !== i.id).length : 0;
    return <Practice key={i.id} item={i} grade={save.player.grade}>
      <div className="focus"><ItemIcon className={bound ? 'bound' : ''} item={i} alt="" /><div>
        <small className="marks">{gear ? [`${DRAGON_SLOTS.includes(gear.slot) ? pet : her()}的${SLOT_NAME[gear.slot]}`, on && '穿戴中', tempered[i.id] && `已${FORGE[tempered[i.id]! - 1]!.name}`].map((t) => t && <span key={t}>{t}</span>) : `有 ${count} 個`}</small>
        <h2>{titleOf(i, lifted)}</h2>{i.kind !== 'keepsake' && <strong>{food ? food.text : describe(i)}</strong>}</div></div>
      <p>{gear?.curse && !bound ? gear.curse.restored : i.text}</p>
      {i.kind === 'keepsake' && <p className="memo">{i.story}</p>}
      {bound && <p className="warn">這件裝備受了詛咒。打贏解咒戰才能找回原名。</p>}
      {gear && notes && <p className="compare">{notes}</p>}
      {gear?.slot === 'armor' && (on || !old) && regalia}
      {old && <p className="compare">現在穿的是{titleOf(old, lifted)}<br />{describe(old)}</p>}
      <div className="actions">
        {bound && <button type="button" className="slab red" onClick={() => onLift(i.id)}>解開詛咒</button>}
        {gear && on && fits > 0 && !bound && <button type="button" className="slab" onClick={() => setPanel({ slot: gear.slot })}>換一件</button>}
        {gear && <button type="button" className={bound ? 'slab' : 'slab red'} disabled={stuck(gear.slot)} onClick={() => run({ type: 'equip', item: i.id }, gear.slot)}>{on ? '脫下' : old ? '換上' : '穿上'}</button>}
        {i.kind === 'decor' && <button type="button" className="slab red" disabled={!placed && save.nest.length >= 3} onClick={() => run({ type: 'place', item: i.id })}>{placed ? '從龍巢收起' : save.nest.length >= 3 ? '龍巢擺滿了' : '擺進龍巢'}</button>}
        {food && <button type="button" className="slab red" disabled={food.disabled} onClick={() => run({ type: 'feed', item: i.id })}>餵{pet}</button>}
        {i.kind === 'tool' && i.use === 'home' && <button type="button" className="slab red" disabled={homeNearby} onClick={() => onHome(i.id)}>{homeNearby ? '已到長明城' : '回長明城'}</button>}
      </div></Practice>;
  };

  return (
    <section className="pack" style={ART} aria-label="行囊">
      <header><img src={bagArt} alt="" /><h2>行囊</h2><span className="coins" aria-label={`${save.player.coins} 銅幣`}><img src={coins} alt="" />{save.player.coins}</span></header>
      {alone ? <div className="stand solo"><img src={bagArt} alt="" /><p>路上撿到的、買來的，都收在這裡。</p></div> : <div className="stand">
        <Figure save={save} dragon={who === 'dragon'} />
        <div className="rack">{RACK[who][0].map(cell)}</div>
        <div className="rack">{RACK[who][1].map(cell)}<button type="button" className="socket stats" aria-label="全身裝備的力量" onClick={() => setPanel('stats')}><i /><i /><i /></button></div>
        <div className="who"><button type="button" aria-label="換一位旅伴" onClick={swap}>◀</button><button type="button" className={[...name].length > 5 ? 'tag long' : 'tag'} aria-label={`正在看${name}，換一位旅伴`} onClick={swap}>{name}</button><button type="button" aria-label="換一位旅伴" onClick={swap}>▶</button></div>
      </div>}
      <div className="kinds" role="tablist">{TABS.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); grid.current?.scrollTo(0, 0); }}>{t}</button>)}</div>
      <div className="grid" ref={grid}>
        {list.length === 0 && <p>{(alone ? EMPTY_ALONE : EMPTY)[tab]}</p>}
        {list.map(({ i, count }) => <button key={i.id} type="button" className="tile" aria-label={`${titleOf(i, lifted)}${count > 1 ? `，${count} 個` : ''}`} onClick={() => setPanel({ item: i.id })}>
          <ItemIcon className={cursed(i, lifted) ? 'bound' : ''} item={i} alt="" />{count > 1 && <span>{count}</span>}{save.nest.includes(i.id) && <em>已擺出</em>}</button>)}
      </div>
      <footer><button type="button" className="slab red" data-back onClick={onClose}>收好行囊</button></footer>
      {panel && <div className="veil" data-tap="veil" onClick={(e) => { if (e.target === e.currentTarget) setPanel(null); }}><div className="board" role="dialog" aria-modal="true">{body(panel)}<button type="button" className="close" data-back aria-label="關閉" autoFocus onClick={() => setPanel(null)}>×</button></div></div>}
    </section>
  );
}
