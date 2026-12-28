import { evidence } from './evidence.ts';
/** 鎮上的量尺以正面門洞為準。地面尺寸、樹冠、屋脊和煙囪本身維持原比例。 */
import type { Sheet, Look } from '../../../src/ui/world/props.ts';
import { PER_METER, SHEET_SCALE } from '../scale.ts';

/** 原有門洞淨高（世界像素），由門檻量到拱內緣。普通屋門取 1.90 公尺。
 * 船艙要低頭、磨坊側門是指路牌、水車沿用原本轉軸，都不在此表。
 */
export const openings: Readonly<Record<string, number>> = {
  'town-qb-paper-mill':44,
  'house-1': 52, 'house-2': 52, inn: 50, smithy: 50, tower: 50,
  'town-smithy': 50, 'town-ivyinn': 39, 'town-quayinn': 35, 'town-binder': 47,
  'town-academy': 49, 'town-candles': 48, 'town-dome': 47, 'town-cottage': 46,
  'town-store': 51, 'town-rose': 49, 'town-vacant': 47, 'town-stores': 51, 'town-fisher': 45,
  'town-bookTower': 53, 'detail-bridge-inn': 53, 'detail-bridge-inn-turned': 53,
  'detail-relay-house': 50, 'detail-old-beacon': 56,
  'street-snow-cottage': 46, 'street-snow-hut': 46, 'street-snow-lodge': 47,
};
const target = Math.round(PER_METER * 1.9);

/** 屋基與地面對齊。只校正實際留白不同的原稿，沒有調整互動座標。 */
const foot: Readonly<Record<string, number>> = {
  'town-ivyinn':318/321, 'town-palace':979/982, 'town-beacon':978/982,
  'town-academy':859/864, 'town-candles':601/606, 'town-bakery':677/680,
  'town-round':603/607, 'town-roofless':591/596, 'town-twin':583/586,
  'town-ivy':569/573, 'town-columns':316/319, 'town-home':716/721,
  'town-herbs':680/683, 'town-binder':335/338, 'town-stores':234/236,
  'town-vacant':602/632, 'town-fisher':305/307, 'town-quayinn':307/309,
  'town-shipyard':294/296, 'town-dome':324/326, 'town-cottage':341/343,
  'street-snow-cottage':274/276, 'street-snow-hut':250/252, 'street-snow-lodge':233/235,
  'detail-relay-house':397/410, 'arch-left':450/453, 'arch-right':448/451, throne:479/483,
};

/** 物件等比調整，窗光、炊煙和燭火也用同一把尺。 */
export const sizes: Readonly<Record<string,number>> = {
  'detail-library':.324, 'detail-scribe-house':.232, 'detail-lost-found':.235,
  'detail-old-beacon':.238, 'detail-relay-house':.225,
  well:.20, barrel:.20, crate:.185, sacks:.183, cart:.19, fence:.218, 'boat-hull':.21,
  'detail-dorn-cart':.19, 'detail-hall-counter':.18, 'detail-notice-drawers':.192,
  'detail-pass-rack':.187, 'detail-nora-desk':.196, 'detail-bell-frame':.20,
  'detail-big-scale':.20, 'detail-shed-bench':.194, 'detail-sheep-gray':.28,
  desk:.204, table:.178, 'table-bread':.178, candles:.175, 'measure-box':.19,
  'detail-book-pile':.195, tally:.182, net:.21, fishrack:.224, anchor:.216,
  // 牆上木牌與紙籤需在手機上辨認，縮放後仍保留每個邏輯像素兩個原圖像素。
  'detail-relay-roster':.419, 'detail-letter-bag':.404, 'detail-bandit-hats':.4,
  'detail-two-papers':.362, 'detail-note-stack':.362, 'detail-nail-box':.324,
  'detail-wash-tub':.305, 'detail-waste-basket':.31, 'detail-sewing-basket':.28,
  'detail-map-corner':.31, 'detail-scraped-letters':.31, 'detail-old-star-chart':.31,
  'detail-tiny-ox':.306, 'detail-tiny-ox-hat':.306, 'detail-boat-tag':.287,
};

type Make = (key: string, draw: () => HTMLCanvasElement) => string;
type Image = HTMLImageElement | HTMLCanvasElement;
/** 讓製圖清冊與實際畫布共用門檻、腳點和取樣尺寸。 */
export function facadeSize(name: string, sheet: Sheet, image: Pick<Image,'width'|'height'>) {
  const base = name.replace(/-lit$/, ''), opening = openings[base];
  const original = sheet.scale ?? SHEET_SCALE, scale = sizes[name] ?? original;
  const anchor = sheet.foot ?? .97, ground = foot[name] ?? anchor;
  const lift = opening ? Math.max(0, target - opening * scale / original) : 0;
  const w = Math.min(image.width, Math.ceil(image.width*scale*2));
  const outScale = image.width*scale/w;
  const h = Math.round((image.height*scale+lift)/outScale);
  return {opening, original, scale, anchor, ground, lift, w, h, outScale,
    width:image.width*scale, height:lift?h*outScale:image.height*scale,
    foot:lift?1-(1-ground)*image.height*scale/(h*outScale):ground};
}

export function facade(name: string, key: string, sheet: Sheet, image: Image, make: Make): Look {
  if(name.startsWith("detail-street-")) key=evidence(key,image,make);
  const {opening,original,scale,anchor,ground,lift,w,h,outScale,foot:origin} = facadeSize(name,sheet,image);
  if (!opening && anchor === ground && scale === original) return {key,scale,foot:anchor,spots:sheet};
  const ratio = scale/original, gap = (ground-anchor)*image.height*scale;
  // 門檻不動。只在木門直板和兩側牆身間補足高度，保留拱頂和上層樓面比例。
  const low = 7, high = (opening ?? 0)*ratio - 2;
  const adjusted = (v:number) => {
    const y = v*ratio + gap;
    return y + lift*Math.min(1,Math.max(0,(y-low)/(high-low)));
  };
  const spots: Look['spots'] = {};
  if (sheet.windows) spots.windows = sheet.windows.map(([x,y]) => [x*ratio,adjusted(y)] as const);
  if (sheet.chimney) spots.chimney = [sheet.chimney[0]*ratio,adjusted(sheet.chimney[1])];
  if (sheet.fire) spots.fire = [sheet.fire[0]*ratio,adjusted(sheet.fire[1]),sheet.fire[2]*ratio];
  if (!lift) return {key, scale, foot:ground, spots};
  // 同一棟只做一次。雙倍取樣，原圖更小時不放大快取。離開地區由 Props.clear 釋放。
  const texture = make(key+'~entry', () => {
    const el = document.createElement('canvas');
    el.width = w; el.height = h;
    const ctx = el.getContext('2d')!;
    const sill = image.height*ground;
    const input = [0, Math.round(sill-high/scale), Math.round(sill-low/scale), image.height];
    const output = [0, Math.round(input[1]!*scale/outScale), Math.round((input[2]!*scale+lift)/outScale), h];
    for (let i=0; i<3; i++) {
      ctx.drawImage(image, 0,input[i]!,image.width,input[i+1]!-input[i]!, 0,output[i]!,w,output[i+1]!-output[i]!);
    }
    return el;
  });
  return {key:texture,scale:outScale,foot:origin,spots};
}
