import { radius, turnWrist, gloved, type Wrist } from '../../battle/worn/grip.ts';
/** 行囊正式版只讀主線存檔，與獨立負重試玩沒有相依。 */
import { bodyOutline } from '../../battle/worn/blade.ts';
import { GUARD, REGALIA, TRUE_NAME, regaliaState } from '../../battle/worn/regalia.ts';
import { ArmorPreview } from './ArmorPreview.tsx';
import { useState, useRef, useLayoutEffect } from 'react';
import { DRAGON_SLOTS, type SaveData, type Slot } from '../../../src/save/types.ts';
import { STAGE_NAME } from '../../../src/engine/growth.ts';
import { bladeClip, ACTOR_ART, dragonActor, lookTextures, mountOf, suitOf, wornItems } from '../../../src/ui/battle-art.ts';
import { itemById } from '../../../src/ui/content.ts';
import { ItemIcon } from '../icons/ItemIcon.tsx';
import { slotIcon } from '../../../src/ui/item-art.ts';
import helm from './art/helm.webp';
import armor from './art/armor.webp';
import gloves from './art/gloves.webp';
import boots from './art/boots.webp';
import belt from './art/belt.webp';
import ring from './art/ring.webp';
import ropeFront from './art/quay-rope-front.webp';
import crest from './art/crest.webp';
import { SurfaceImage } from '../icons/SurfaceImage.tsx';
import { ITEM, WORN } from '../../../src/ui/art-list.ts';
import { her } from '../../../src/ui/knight.ts';

const empty: Partial<Record<Slot,string>> = {
  helm, armor, gloves, boots, belt, ring, crest,
  weapon: ITEM['mill-blade']!, shield: ITEM['door-shield']!, charm: ITEM['mill-watch-brooch']!,
  cape: ITEM['wool-cape']!, bell: ITEM['sheep-bell']!,
};
export type Focus = 'sylvie' | 'dragon' | Slot;
export const dragonSide = (focus: Focus) => focus === 'dragon' || (focus !== 'sylvie' && DRAGON_SLOTS.includes(focus));
export const matchesSlot = (focus: Focus, slot: Slot) => focus === 'sylvie' || focus === 'dragon'
  ? dragonSide(focus) === DRAGON_SLOTS.includes(slot) : slot === focus;

/** 原圖座標。腰帶、手套以中心定位，靴子以鞋底定位，長短靴共用同一條地面。 */
type Point = readonly [number, number];
type Fit = { belt: Point; farHand: Point; nearHand: Point; frontFoot: Point; sideFoot: Point };
const detailFit: Record<string, Fit> = {
  sylvie: { belt: [478,445], farHand: [536,497], nearHand: [483,475], frontFoot: [311,995], sideFoot: [646,974] },
  'road-3-helm': { belt: [485,453], farHand: [544,518], nearHand: [491,492], frontFoot: [331,995], sideFoot: [666,975] },
  'road-3-coat': { belt: [493,458], farHand: [543,511], nearHand: [495,494], frontFoot: [361,995], sideFoot: [644,978] },
  'road-3': { belt: [496,468], farHand: [539,534], nearHand: [492,515], frontFoot: [363,995], sideFoot: [643,978] },
};

function Details({ suit, equipment, wrist }: { wrist: Wrist | undefined; suit: string; equipment: SaveData['equipment'] }) {
  const fit = detailFit[suit];
  if (!fit) return null;
  const { belt, gloves, boots } = equipment;
  const detail = (id: string | null) => id ? WORN['detail-' + id] : undefined;
  // 每張圖都是方形，以單一倍率縮放。短靴、長靴的鞋底在各自圖上的高度不同。
  const layer = (id: string | null, src: string | undefined, [x, y]: Point, size: number, anchorY: number, angle = 0) =>
    id && src && <SurfaceImage key={id + x} id={id} className="detail" alt="" src={src} style={{
      left: (x - size / 2) / 12 + '%', top: (y - size * anchorY / 256) / 10.24 + '%',
      width: size / 12 + '%', transformOrigin: '50% ' + anchorY / 2.56 + '%',
      transform: 'rotate(' + angle + 'deg)',
    }}/>;
  const short = boots === 'quay-rope-boots';
  const front = short ? ropeFront : boots === 'stamping-boots' ? detail('stamping-front') : undefined;
  return <>
    {layer(belt, detail(belt), fit.belt, 155, 111)}
    {layer(gloves, detail(gloves), gloved(wrist,fit.farHand), 73, 137, 68+(wrist?.turn??0)*180/Math.PI)}
    {layer(gloves, detail(gloves), gloved(wrist,fit.nearHand), 85, 137, 12+(wrist?.turn??0)*180/Math.PI)}
    {layer(boots, front, fit.frontFoot, short ? 184 : 200, short ? 221 : 239, 6)}
    {layer(boots, detail(boots), fit.sideFoot, short ? 177 : 202, short ? 233 : 238, -4)}
  </>;
}

/** 底圖與裝備均在戰鬥的 1200 × 1024 畫布定位，套用相同原點和角度。 */
export function Figure({ save, dragon }: { save: SaveData; dragon: boolean }) {
  const { stage, look } = save.dragon;
  const actor = dragon ? dragonActor(stage) : 'sylvie';
  const base = ACTOR_ART[actor]!.poses.idle;
  const items = wornItems(save.equipment);
  const suit = dragon ? (stage === 'hatchling' ? actor : stage) : suitOf(items);
  const skin = dragon ? lookTextures(stage, look)[0]?.[1] : WORN[suit + '-idle'];
  const [failed, setFailed] = useState<string>();
  const shown = skin && failed !== skin ? suit : actor;
  // 穿靴時隱藏底裝的鞋尖，避免鞋底穿出新靴子。保留兩腳之間的衣襬。
  const { boots } = save.equipment;
  const coverFeet = !dragon && (boots === 'quay-rope-boots' || boots === 'stamping-boots');
  const weapon = !dragon && items.find(i => i.slot === 'weapon');
  const wrist = weapon ? mountOf(shown+'-idle',weapon)?.wrist : undefined;
  const outline = weapon ? bodyOutline(shown + '-idle', coverFeet, wrist) : undefined;
  const body = useRef<HTMLImageElement>(null), hand = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const source=body.current, g=hand.current?.getContext('2d');
    if (!wrist || !source || !g) return;
    const draw = () => turnWrist(g, source, bodyOutline(shown+'-idle')!, wrist);
    if (source.complete && source.naturalWidth) draw();
    else source.addEventListener('load',draw);
    return () => source.removeEventListener('load',draw);
  },[shown, skin, wrist?.x, wrist?.y, wrist?.turn]);
  const clipPath = outline && 'polygon(' + outline.map(([x,y]) => x / 12 + '% ' + y / 10.24 + '%').join(',') + ')';
  const scale = ACTOR_ART.sylvie!.perMeter / ACTOR_ART[actor]!.perMeter;
  return <div className={'dressed ' + actor} aria-hidden="true" style={{ width: 'calc(var(--figure-width) * ' + scale + ')' }}>
    <img ref={body} style={{ clipPath }} className={coverFeet ? 'body booted' : 'body'} alt="" src={skin !== failed ? skin ?? base : base} onError={() => setFailed(skin)} />
    {wrist && <canvas ref={hand} width={radius*2} height={radius*2} style={{
      left:(wrist.x-radius)/12+'%',top:(wrist.y-radius)/10.24+'%',width:radius*2/12+'%',
    }}/>}
    {!dragon && <ArmorPreview suit={shown} id={save.equipment.armor}/>}
    {!dragon && <Details wrist={wrist} suit={shown} equipment={save.equipment}/>}
    {items.map(item => {
      const m = mountOf(shown + '-idle', item);
      if (!m) return null;
      const { x, y, width, angle, originX, originY } = m;
      const clip = bladeClip(item);
      return <SurfaceImage key={item.id} id={item.id} alt="" className={item.slot} src={item.url} style={{
        clipPath: clip && 'polygon(' + clip.map(([u, v]) => u * 100 + '% ' + v * 100 + '%').join(',') + ')',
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
      {item ? <ItemIcon item={item} /> : <img alt="" src={empty[slot] ?? slotIcon(slot)} />}
      <span>{names[slot]}</span>
    </button>;
  })}</div>;
  return <div className="dressing">
    <div className="owners">
      <button type="button" aria-pressed={!dragon} onClick={() => select('sylvie')}>{her()}</button>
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
