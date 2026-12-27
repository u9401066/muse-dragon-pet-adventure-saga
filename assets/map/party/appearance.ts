import { drawGear, walkingDetail } from './layers.ts';
import { hatPair } from './caps/sheet.ts';
import { fitting } from '../../battle/worn/templates.ts';
import { adjust, equipped as pins, stepMount, walkingKey, type Layer } from '../../battle/worn/placement.ts';
/** 隊伍行走圖。玩家仍穿黃斗篷，盾與劍掛在希爾薇身上。和戰鬥、行囊讀同一份實際穿戴。 */
import { dragonProfile } from '../../dragon/growth.ts';
import egg from '../../dragon/egg.webp';
import { armorFor } from '../../battle/worn/armor/atlas.ts';
import { walkingArmor } from '../../battle/worn/armor/cut.ts';
import { fitWalk } from '../../battle/worn/thread.ts';
import { bareSlots, SLOTS, type DragonStage, type SaveData } from '../../../src/save/types.ts';
import { suitOf, wornItems } from '../../../src/ui/battle-art.ts';
import { ITEM } from '../../../src/ui/art-list.ts';
import { SHEETS } from '../../../src/ui/world/props.ts';
import { loadImage } from '../../../src/ui/world/figures.ts';
import { prepare } from './frames/play.ts';
import { suits } from './suits.ts';

export const views = ['', '-side', '-back'] as const;
export type View = typeof views[number];
type Wear = SaveData['equipment'];
export type Dress = { stage: DragonStage; look: string; gear: Wear };
type SetOfViews = Record<View, HTMLCanvasElement>;
export interface Company {
  stage: DragonStage;
  knight: SetOfViews;
  pet: SetOfViews;
}
export const signature = ({ stage, look, gear }: Dress) =>
  [stage, look, ...SLOTS.map(s => gear[s])].join('|');

/** 地圖上的頭盔與旅衣各有三面。任何一面失效，整組改用禮甲。 */
export const mapSuit = (gear: Wear) => suitOf(wornItems(gear));
const tint: Record<string,string> = {
  flame: '#cb511e', frost: '#62aadd', cloud: '#54a99f', branch: '#719642', rock: '#9a6837',
};
const square = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  return c.getContext('2d')!;
};
type Painter = CanvasRenderingContext2D;
/** 輸出圖以 (128,226) 為腳點，沿用每公尺 128 像素。 */
export const foot = 226 / 256;
const bodies = async (paths: readonly string[], read: typeof loadImage) => Promise.all(paths.map(url => read(url)));
const sheet = (key: string) => views.map(face => SHEETS[key + face]!.url);
const cut = (g: Painter, img: HTMLImageElement) => g.drawImage(img,128-img.width/2,226-Math.round(.94*img.height));

export async function compose({stage, look, gear: equipped}: Dress, read = loadImage): Promise<Company> {
  // 和戰鬥、數值一樣，略過舊檔裡放錯欄位的裝備。
  const worn = wornItems(equipped), gear = bareSlots();
  for (const item of worn) gear[item.slot] = item.id;
  const shape = dragonProfile(stage), isEgg = stage === 'egg', suit = suitOf(worn), outfit = suits[suit];
  const layers = ['helm', 'weapon', 'shield', 'charm', 'cape', 'bell', 'crest'] as const;
  const hat = worn.find(i => i.slot === 'helm' && i.id !== 'rain-brim-helm');
  const icons: Partial<Record<typeof layers[number], HTMLImageElement>> = {};
  const cape = worn.find(i => i.slot === 'cape');
  const pair = hat && hatPair(hat.id);
  let body = suit;
  const [knight, pet, armor, hats, profile] = await Promise.all([
    outfit ? bodies(outfit,read).catch(() => { body = 'sylvie'; return bodies(sheet(body),read); }) : bodies(sheet('sylvie'),read),
    isEgg ? bodies([egg],read) : bodies(sheet(shape.sprite),read),
    armorFor(gear.armor, read),
    pair ? read(pair).catch(() => undefined) : undefined,
    !isEgg && cape && cape.url !== ITEM[cape.id] ? read(cape.url).catch(() => undefined) : undefined,
    Promise.all(layers.map(async slot => {
      const id = gear[slot], url = slot === 'helm' ? hat?.url :
        walkingDetail(slot,'') ? worn.find(i => i.slot === slot)?.url : id && ITEM[id];
      if (url && (!isEgg || slot === 'helm' || slot === 'weapon' || slot === 'shield' || slot === 'charm')) {
        try { icons[slot] = await read(url); } catch { /* 單一掛件缺圖仍能上路 */ }
      }
    })),
  ]);
  const stamp = (g: Painter, slot: Layer, actor: string, face: View, frame: number) => {
    const pair = slot === 'helm' && face !== '-side' ? hats : undefined;
    const img = pair ?? (slot === 'cape' && walkingDetail(slot,face) ? profile : undefined) ?? icons[slot], id = gear[slot];
    if (!id || !img) return;
    const original = stepMount(actor, face, frame, slot, id, !!pair);
    if (!original) return;
    const m = adjust(original, fitting(pins, id, walkingKey(actor, face)));
    drawGear(g,img,m,slot,face,!!pair);
  };
  const result: Company = {stage, knight: {} as SetOfViews, pet: {} as SetOfViews};
  for (const [index,face] of views.entries()) {
    const h = square();
    cut(h,knight[index]!);
    // 金屬配件與身體分層，手臂後擺時讓盾跟著手走。站姿與步態共用穿戴判定。
    const knightGear = (g: Painter, frame = -1) => {
      if (armor && body !== 'sylvie') walkingArmor(g, armor, face, frame);
      fitWalk(g,gear,face,frame,!!armor);
      for (const slot of ['helm','weapon','shield','charm'] as const) stamp(g,slot,body,face,frame);
    };
    knightGear(h);
    prepare(h.canvas,body,face,read,knightGear);
    result.knight[face] = h.canvas;
    if (isEgg && index > 0) { result.pet[face] = result.pet['']; continue; }
    const d = square();
    if (isEgg) d.drawImage(pet[0]!, 94,136,68,90);
    else {
      cut(d,pet[index]!);
      const small = shape.sprite === 'dragon', color = tint[look];
      const dragonGear = (g: Painter, frame = -1) => {
        if (!small && color) {
          g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .32;
          g.fillStyle = color; g.fillRect(0,0,256,256); g.restore();
        }
        for (const slot of ['cape','bell','crest'] as const) stamp(g,slot,shape.sprite,face,frame);
      };
      dragonGear(d);
      prepare(d.canvas,shape.sprite,face,read,dragonGear);
    }
    result.pet[face] = d.canvas;
  }
  return result;
}

/** 舊存檔或先前換裝的慢請求不得蓋掉新圖。只保留目前一支隊伍。 */
export function makeRack(draw: typeof compose = compose) {
  let current: Company | undefined, generation = 0;
  return {
    get current() { return current; },
    async change(input: Dress | null) {
      const ticket = ++generation;
      if (!input) { current = undefined; return; }
      try {
        const next = await draw(input);
        if (ticket === generation) current = next;
      } catch { if (ticket === generation) current = undefined; }
    },
  };
}
export const travellers = makeRack();
