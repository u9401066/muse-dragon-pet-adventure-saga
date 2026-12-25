/** 行囊正式版只讀主線存檔，與獨立負重試玩沒有相依。 */
import { DRAGON_SLOTS, type SaveData, type Slot } from '../../../src/save/types.ts';
import { STAGE_NAME } from '../../../src/engine/growth.ts';
import { ACTOR_ART, dragonActor, lookTextures, mountOf, wornItems } from '../../../src/ui/battle-art.ts';
import { itemById } from '../../../src/ui/content.ts';
import { iconOf, slotIcon } from '../../../src/ui/item-art.ts';
import helm from './art/helm.webp';
import armor from './art/armor.webp';
import gloves from './art/gloves.webp';
import boots from './art/boots.webp';
import belt from './art/belt.webp';
import ring from './art/ring.webp';
import crest from './art/crest.webp';
import { ITEM } from '../../../src/ui/art-list.ts';

const empty: Partial<Record<Slot,string>> = {
  helm, armor, gloves, boots, belt, ring, crest,
  weapon: ITEM['mill-blade']!, shield: ITEM['door-shield']!, charm: ITEM['mill-watch-brooch']!,
  cape: ITEM['wool-cape']!, bell: ITEM['sheep-bell']!,
};
export type Focus = 'sylvie' | 'dragon' | Slot;
export const dragonSide = (focus: Focus) => focus === 'dragon' || (focus !== 'sylvie' && DRAGON_SLOTS.includes(focus));
export const matchesSlot = (focus: Focus, slot: Slot) => focus === 'sylvie' || focus === 'dragon'
  ? dragonSide(focus) === DRAGON_SLOTS.includes(slot) : slot === focus;

/** 底圖與裝備均在戰鬥的 1200 × 1024 畫布定位，套用相同原點和角度。 */
function Figure({ save, dragon }: { save: SaveData; dragon: boolean }) {
  const { stage, look } = save.dragon;
  const actor = dragon ? dragonActor(stage) : 'sylvie';
  const base = ACTOR_ART[actor]!.poses.idle;
  const skin = dragon ? lookTextures(stage, look)[0]?.[1] : undefined;
  return <div className={'dressed ' + actor} aria-hidden="true">
    <img className="body" alt="" src={skin ?? base} onError={e => { if (e.currentTarget.getAttribute('src') !== base) e.currentTarget.src = base; }} />
    {wornItems(save.equipment).map(item => {
      const m = mountOf(actor + '-idle', item);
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

export function Dressing({ save, focus, select, names }: {
  save: SaveData; focus: Focus; select: (next: Focus) => void; names: Record<Slot,string>;
}) {
  const dragon = dragonSide(focus), owner = dragon ? 'dragon' : 'sylvie';
  const rack = (slots: Slot[]) => <div className="rack">{slots.map(slot => {
    const id = save.equipment[slot], item = id ? itemById(id) : undefined;
    const name = item?.kind === 'gear' && item.curse && save.progress.lifted.includes(item.id) ? item.curse.trueName : item?.name;
    return <button key={slot} type="button" aria-pressed={slot === focus} className={item ? 'equipped' : 'vacant'}
      aria-label={names[slot] + '，' + (name ?? '未穿戴')} onClick={() => select(slot === focus ? owner : slot)}>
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
  </div>;
}
