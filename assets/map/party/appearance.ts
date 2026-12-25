/** 隊伍行走圖。玩家仍穿黃斗篷，盾與劍掛在希爾薇身上。和戰鬥、行囊讀同一份實際穿戴。 */
import { dragonProfile } from '../../dragon/growth.ts';
import egg from '../../dragon/egg.webp';
import type { DragonStage, SaveData } from '../../../src/save/types.ts';
import { suitOf, wornItems } from '../../../src/ui/battle-art.ts';
import { ITEM } from '../../../src/ui/art-list.ts';
import { SHEETS } from '../../../src/ui/world/props.ts';
import { loadImage } from '../../../src/ui/world/figures.ts';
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
  [stage, look, gear.helm, gear.armor, gear.weapon, gear.shield, gear.charm, gear.cape, gear.bell, gear.crest].join('|');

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
const stamp = (g: Painter, img: HTMLImageElement | undefined, x: number, y: number, size: number, angle = 0) => {
  if (!img) return;
  g.save(); g.translate(x,y); g.rotate(angle);
  g.drawImage(img,-size / 2,-size / 2,size,size); g.restore();
};
const bodies = async (paths: readonly string[], read: typeof loadImage) => Promise.all(paths.map(url => read(url)));
const sheet = (key: string) => views.map(face => SHEETS[key + face]!.url);
const cut = (g: Painter, img: HTMLImageElement) => g.drawImage(img,128-img.width/2,226-Math.round(.94*img.height));

export async function compose({stage, look, gear}: Dress, read = loadImage): Promise<Company> {
  const shape = dragonProfile(stage), isEgg = stage === 'egg', outfit = suits[mapSuit(gear)];
  const layers = ['weapon', 'shield', 'charm', 'cape', 'bell', 'crest'] as const;
  const icons: Partial<Record<typeof layers[number], HTMLImageElement>> = {};
  const [knight, pet] = await Promise.all([
    outfit ? bodies(outfit,read).catch(() => bodies(sheet('sylvie'),read)) : bodies(sheet('sylvie'),read),
    isEgg ? bodies([egg],read) : bodies(sheet(shape.sprite),read),
    Promise.all(layers.map(async slot => {
      const id = gear[slot], url = id && ITEM[id];
      if (url && (!isEgg || slot === 'weapon' || slot === 'shield' || slot === 'charm')) {
        try { icons[slot] = await read(url); } catch { /* 單一掛件缺圖仍能上路 */ }
      }
    })),
  ]);
  const result: Company = {stage, knight: {} as SetOfViews, pet: {} as SetOfViews};
  for (const [index,face] of views.entries()) {
    const side = face === '-side', back = face === '-back', h = square();
    cut(h,knight[index]!);
    // 劍鞘斜揹；正面看向下，側面露出腰間的劍柄。
    stamp(h, icons.weapon, side ? 111 : back ? 146 : 90, back ? 108 : 155, 99, back ? -.2 : side ? -1.25 : 2.65);
    stamp(h, icons.shield, side ? 128 : back ? 123 : 161, back ? 99 : 124, 68, side ? -.18 : .04);
    if (!back) stamp(h,icons.charm,side ? 148 : 128,82,19);
    result.knight[face] = h.canvas;
    if (isEgg && index > 0) { result.pet[face] = result.pet['']; continue; }
    const d = square();
    if (isEgg) d.drawImage(pet[0]!, 94,136,68,90);
    else {
      cut(d,pet[index]!);
      const small = shape.sprite === 'dragon', color = tint[look];
      if (!small && color) {
        d.save(); d.globalCompositeOperation = 'source-atop'; d.globalAlpha = .32;
        d.fillStyle = color; d.fillRect(0,0,256,256); d.restore();
      }
      const x = side ? (small ? 140 : 162) : 128, y = small ? 174 : 112;
      stamp(d,icons.cape,side ? x-(small ? 12 : 28) : x, y+(small ? 5 : 12), (small ? 37 : 72)*(gear.cape==='guard-scarf' ? .72 : 1));
      if (!back) {
        stamp(d,icons.bell,x+(side ? small ? 9 : 18 : 0),y+(small ? 12 : 21),small ? 17 : 31);
        stamp(d,icons.crest,side ? small ? 156 : 198 : 128,small ? 151 : side ? 53 : 65,small ? 20 : 37);
      }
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
