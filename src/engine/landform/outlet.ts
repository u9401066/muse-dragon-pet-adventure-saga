import { bands, lakeLevel } from './valleys.ts';
import { wind } from './wind.ts';

// 鏡湖西端循低鞍部往西北，再折向西南。河口取原圖與行走地圖兩條海岸的交點。
const source: [number,number] = [233.97332,1036.472141];
const sea: [number,number] = [115.2,1012.345];
export const outletPath: [number,number][] = wind([
  source,[220,1036.5],[205,1028],[192,1029],[177,1018],
  [162,1017],[150,1009],[136,1010],[125,1007],sea,
],7,.62,[source,sea]).map(([x,y])=>[x,y]);

/** 行走畫面的河岸與淺灘半寬（王國格），不代表實際河寬。 */
export const outletHalf = .8;

// 沿弧長由陡漸緩。谷底含河灘，離河心 3.5 公里處接回原坡面。
const valley = bands(14,1.25);
valley.add(outletPath,t=>lakeLevel*(1-t)*(1-.65*t));

export function outletHeight(x:number,y:number,z:number) {
  if(x<100 || x>250 || y<990 || y>1055) return z;
  return valley.carve(x,y,z);
}
