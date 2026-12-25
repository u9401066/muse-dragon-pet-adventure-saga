/** 行囊正式版只讀主線存檔，與獨立負重試玩沒有相依。 */
import { GUARD, REGALIA, TRUE_NAME, regaliaState } from '../../battle/worn/regalia.ts';
import { useState } from 'react';
import { DRAGON_SLOTS, type SaveData, type Slot } from '../../../src/save/types.ts';
import { STAGE_NAME } from '../../../src/engine/growth.ts';
import { ACTOR_ART, dragonActor, lookTextures, mountOf, suitOf, wornItems } from '../../../src/ui/battle-art.ts';
import { itemById } from '../../../src/ui/content.ts';
import { iconOf, slotIcon } from '../../../src/ui/item-art.ts';
import helm from './art/helm.webp';
import armor from './art/armor.webp';
import gloves from './art/gloves.webp';
import boots from './art/boots.webp';
import belt from './art/belt.webp';
import ring from './art/ring.webp';
import crest from './art/crest.webp';
import { ITEM, WORN } from '../../../src/ui/art-list.ts';

const empty: Partial<Record<Slot,string>> = {
  helm, armor, gloves, boots, belt, ring, crest,
  weapon: ITEM['mill-blade']!, shield: ITEM['door-shield']!, charm: ITEM['mill-watch-brooch']!,
  cape: ITEM['wool-cape']!, bell: ITEM['sheep-bell']!,
};
export type Focus = 'sylvie' | 'dragon' | Slot;
export const dragonSide = (focus: Focus) => focus === 'dragon' || (focus !== 'sylvie' && DRAGON_SLOTS.includes(focus));
export const matchesSlot = (focus: Focus, slot: Slot) => focus === 'sylvie' || focus === 'dragon'
  ? dragonSide(focus) === DRAGON_SLOTS.includes(slot) : slot === focus;

/** 行囊特寫。依待機圖量腰、雙手與兩腳的中心，單位與劍盾掛點相同。 */
type Box = readonly [number, number, number, number];
const detailFit: Record<string, readonly [Box, Box, Box, Box, Box]> = {
  sylvie: [[478,462,161,126], [533,498,77,75], [483,480,86,80], [311,901,127,212], [640,886,166,201]],
  'road-3-helm': [[485,465,167,126], [544,518,77,75], [491,494,86,80], [331,902,127,212], [664,890,170,204]],
  'road-3-coat': [[487,462,181,135], [543,511,80,82], [495,496,88,86], [361,899,126,210], [642,888,177,203]],
  'road-3': [[485,477,181,135], [539,534,80,82], [492,516,88,86], [363,899,126,210], [643,888,177,203]],
};

function Details({ suit, equipment }: { suit: string; equipment: SaveData['equipment'] }) {
  const fit = detailFit[suit];
  if (!fit) return null;
  const { belt, gloves, boots } = equipment;
  return <>{[belt, gloves, gloves, boots === 'stamping-boots' ? 'stamping-front' : boots, boots].map((id, i) => {
    const src = id && WORN['detail-' + id];
    if (!src) return null;
    const [x, y, w, h] = fit[i]!;
    const cy = i === 0 ? .41 : i === 3 || i === 4 ? .55 : .52;
    return <img key={i} className="detail" alt="" src={src} style={{
      left: (x - w / 2) / 12 + '%', top: (y - h * cy) / 10.24 + '%',
      width: w / 12 + '%', height: h / 10.24 + '%',
    }}/>;
  })}</>;
}

/** 底圖與裝備均在戰鬥的 1200 × 1024 畫布定位，套用相同原點和角度。 */
function Figure({ save, dragon }: { save: SaveData; dragon: boolean }) {
  const { stage, look } = save.dragon;
  const actor = dragon ? dragonActor(stage) : 'sylvie';
  const base = ACTOR_ART[actor]!.poses.idle;
  const items = wornItems(save.equipment);
  const suit = dragon ? actor : suitOf(items);
  const skin = dragon ? lookTextures(stage, look)[0]?.[1] : WORN[suit + '-idle'];
  const [failed, setFailed] = useState<string>();
  const shown = skin && failed !== skin ? suit : actor;
  return <div className={'dressed ' + actor} aria-hidden="true">
    <img className="body" alt="" src={skin !== failed ? skin ?? base : base} onError={() => setFailed(skin)} />
    {!dragon && <Details suit={shown} equipment={save.equipment}/>}
    {items.map(item => {
      const m = mountOf(shown + '-idle', item);
      if (!m) return null;
      const { x, y, width, angle, originX, originY } = m;
      return <img key={item.id} alt="" className={item.slot} src={item.url} style={{
        left: (x - width * originX) / 12 + '%', top: (y - width * originY) / 10.24 + '%',
        width: width / 12 + '%', transformOrigin: originX * 100 + '% ' + originY * 100 + '%',
        transform: 'rotate(' + angle + 'rad)',
      }}/>;
    })}
  </div>;
}

export function Dressing({ save, focus, select, names, onLift }: {
  save: SaveData; onLift: (item: string) => void; focus: Focus; select: (next: Focus) => void; names: Record<Slot,string>;
}) {
  const dragon = dragonSide(focus), owner = dragon ? 'dragon' : 'sylvie';
  const state = regaliaState(save.progress), wearing = !save.equipment.armor;
  const title = state === 'restored' ? TRUE_NAME : '失名的禮甲';
  const rack = (slots: Slot[]) => <div className="rack">{slots.map(slot => {
    const id = save.equipment[slot], item = id ? itemById(id) : undefined;
    const name = item?.kind === 'gear' && item.curse && save.progress.lifted.includes(item.id) ? item.curse.trueName : item?.name;
    return <button key={slot} type="button" aria-pressed={slot === focus} className={item || slot === 'armor' ? 'equipped' : 'vacant'}
      aria-label={names[slot] + '，' + (name ?? (slot === 'armor' ? title : '未穿戴'))} onClick={() => select(slot === focus ? owner : slot)}>
      <img alt="" src={item ? iconOf(item) : empty[slot] ?? slotIcon(slot)} />
      <span>{names[slot]}</span>
    </button>;
  })}</div>;
  return <div className="dressing">
    <div className="owners">
      <button type="button" aria-pressed={!dragon} onClick={() => select('sylvie')}>希爾薇</button>
      <button type="button" aria-pressed={dragon} onClick={() => select('dragon')}>{STAGE_NAME[save.dragon.stage]}</button>
    </div>
    <div className="hall">
      <Figure save={save} dragon={dragon}/>
      {rack(dragon ? ['crest','cape'] : ['helm','armor','weapon','gloves','boots'])}
      {rack(dragon ? ['bell'] : ['charm','ring','shield','belt'])}
    </div>
    {!dragon && (focus === 'sylvie' || focus === 'armor') && <div className="regalia">
      <strong>{title}</strong>　{wearing ? '穿戴中' : '已收起'} · {state === 'restored' ? (wearing ? '減傷 ' : '穿回後減傷 ') + GUARD * 100 + '%' : '加成 0'}
      <p>{state === 'ready' ? '甲上的字又亮了。要替它找回名字嗎？'
        : state === 'lost' ? '最後一戰前，才能挑戰取回真名。'
        : !wearing ? '卸下身上的鎧甲就能穿回禮甲。'
        : state === 'restored' ? '胸甲上的字，正映著燈火。' : '甲上的字已經暗了。'}</p>
      {state === 'ready' && <button type="button" className="go" onClick={() => onLift(REGALIA)}>挑戰取回真名</button>}
    </div>}
  </div>;
}
