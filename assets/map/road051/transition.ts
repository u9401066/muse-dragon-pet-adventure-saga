import type { Realm } from '../../../src/engine/realm.ts';
import type { Art } from '../../../src/ui/world/land.ts';
import { habitatMix } from './mix.ts';

// 每四格一個固定取樣點，路面以外也延續同一組色調。只快取地理底色與適性，不存當下的雪量。
// 色盤依序是雪、林、牧地、丘陵、沙岸、原野。雪由 groundCover 在最後覆上。
const siteKeys = ['reed','fern','tea','lily','bank','sea'] as const;
type MeadowSite = Record<typeof siteKeys[number],number>;
type Tone = MeadowSite & { hues:number[] };
const samples = new WeakMap<Realm,Map<number,Tone>>();
const step = 4;
export function terrainTones(r: Realm, x: number, y: number, site?:MeadowSite): number[] {
  let table = samples.get(r);
  if (!table) samples.set(r,table = new Map());
  const tone = (i: number, j: number) => {
    const key = i*65536+j;
    let value = table.get(key);
    if (value) return value;
    const original = r.biomes(i,j);
    const {weights: w, ground: soil, plants} = habitatMix(r,i,j,'summer');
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
    value = {
      hues:original.map((v,k)=>.68*v+.32*hues[k]!/sum),
      reed:plants.reed,fern:plants.fern,tea:plants.tea,lily:plants.lily,
      bank:Math.max(w.河岸,w.溼地),sea:Math.max(w.海岸,w.沙丘),
    };
    if (table.size >= 1024) table.clear();
    table.set(key,value);
    return value;
  };
  const i = Math.floor(x/step)*step, j = Math.floor(y/step)*step;
  const a = tone(i,j), b = tone(i+step,j), c = tone(i,j+step), d = tone(i+step,j+step);
  const smooth = (n:number) => n*n*(3-2*n);
  const u = smooth((x-i)/step), v = smooth((y-j)/step);
  // 草坡沿用四鄰已算過的適性。一磚共用一份暫存，不逐叢重查河道、坡向與林線。
  if (site) for (const k of siteKeys) site[k]=(a[k]*(1-u)+b[k]*u)*(1-v)+(c[k]*(1-u)+d[k]*u)*v;
  return a.hues.map((t,k)=> (t*(1-u)+b.hues[k]!*u)*(1-v)+(c.hues[k]!*(1-u)+d.hues[k]!*u)*v);
}

const { min, max, sin, cos } = Math;
type Herb = 'reed' | 'fern' | 'tea' | 'lily';

// 草坡與兩層路肩都沿同一片林帶，林隙間還有斜向的短風痕。座標是世界像素。
export function driftAt(x:number,y:number) {
  return .5 + .22*sin(x/91+y/55) + .17*cos(y/28-x/53) + .11*sin(x/23+y/17);
}

// 用現成的地表圖挑伴生草。林隙裡有芒草和百合，背風處留住蕨，半日照的林緣混生山茶。
// 草坡仍用草根的實際高度收尾，以免四鄰的低地適性把嫩葉帶過山稜。
export function pickHerb(art:Art, p:Record<Herb,number>, z:number, rain:number, bank:number, sea:number,
  belt:number, drift:number, roll:number, neighbor?:Herb):Herb|undefined {
  const shade = max(0,min(1,belt+drift-.5)), sun = 1-shade;
  const damp = max(bank,max(0,min(1,(rain-870)/600)));
  const mild = max(bank,sea,max(0,min(1,(rain-650)/430)));
  // 同叢保留少數同種幼株，還有別種合適時，優先讓出一點空間。
  const reed = art.reed?.naturalWidth && art.reed.naturalHeight ?
    (p.reed*(.52+sun+sea*.55) + p.fern*sun*sun*.5)*(neighbor==='reed' ? .2 : 1) : 0;
  const fern = art.fern?.naturalWidth && art.fern.naturalHeight ?
    (p.fern*(.48+shade+bank*.64)+p.reed*damp*shade*(1-.55*bank))*(1-sea)*max(0,min(1,(2600-z)/600))*
    (neighbor==='fern' ? .2 : 1) : 0;
  const tea = art.tea?.naturalWidth && art.tea.naturalHeight ?
    p.tea*(.36+5*shade*sun)*(1-sea)*(1-.85*bank)*max(0,min(1,(z-120)/120,(2310-z)/230))*
    (neighbor==='tea' ? .2 : 1) : 0;
  const lily = art.lily?.naturalWidth && art.lily.naturalHeight ?
    p.lily*(.25+sun)*(1-.6*bank)*mild*max(0,min(1,(2400-z)/280))*(neighbor==='lily' ? .2 : 1) : 0;
  const sum = reed+fern+tea+lily;
  if (!sum) return;
  const pick = roll*sum;
  return pick<reed ? 'reed' : pick<reed+fern ? 'fern' : pick<reed+fern+tea ? 'tea' : 'lily';
}
