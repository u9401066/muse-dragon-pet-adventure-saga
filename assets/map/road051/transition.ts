import type { Realm } from '../../../src/engine/realm.ts';
import { habitatMix } from './mix.ts';

// 每四格一個固定取樣點，路面以外也延續同一組色調。只快取地理底色，不存當下的雪量。
// 色盤依序是雪、林、牧地、丘陵、沙岸、原野。雪由 groundCover 在最後覆上。
const samples = new WeakMap<Realm,Map<number,number[]>>();
const step = 4;
export function terrainTones(r: Realm, x: number, y: number): number[] {
  let table = samples.get(r);
  if (!table) samples.set(r,table = new Map());
  const tone = (i: number, j: number) => {
    const key = i*65536+j;
    let value = table.get(key);
    if (value) return value;
    const original = r.biomes(i,j);
    const {weights: w, ground: soil} = habitatMix(r,i,j,'summer');
    // 舊地圖的「雪區」只標出北方山區。退雪後要露出原來的林地、岩坡和草場。
    // 先算無雪的底色，這樣跨過冬季雪線時，地表紋理的比例不會跟著改變。
    const north = original[0]!, shade = north * w.森林, stone = (north-shade) * w.岩坡;
    original[0] = 0;
    original[1]! += shade;
    original[3]! += stone;
    original[5]! += north-shade-stone;
    const hues = [0,w.森林 + .4*w.霧林, .28*w.乾坡, Math.max(soil.gravel,w.岩坡)*.6+soil.mud, soil.sand, w.草原+.1];
    // 保留各境原本的主色，水邊轉為溼土，山腳多碎石，沙丘逐漸露出淺色。
    const sum = hues.reduce((a,b)=>a+b,0);
    value = original.map((v,k)=>.68*v+.32*hues[k]!/sum);
    if (table.size >= 1024) table.clear();
    table.set(key,value);
    return value;
  };
  const i = Math.floor(x/step)*step, j = Math.floor(y/step)*step;
  const a = tone(i,j), b = tone(i+step,j), c = tone(i,j+step), d = tone(i+step,j+step);
  const smooth = (n:number) => n*n*(3-2*n);
  const u = smooth((x-i)/step), v = smooth((y-j)/step);
  return a.map((t,k)=> (t*(1-u)+b[k]!*u)*(1-v)+(c[k]!*(1-u)+d[k]!*u)*v);
}
