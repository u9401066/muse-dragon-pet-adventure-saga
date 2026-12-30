import { sun } from '../../../assets/map/daylight/sun.ts';
import { pinsOn, laidOn } from '../../../assets/map/daylight/weather.ts';
import { spans } from '../../engine/bridges.ts';
import { SCALE } from '../../engine/realm.ts';
import { crossingLayers } from '../../../assets/map/crossings070/layer.ts';
import { lowestSnow } from './vegetation.ts';
import { yardArt, yardArtNear } from './hinterland.ts';
import { cascadeAt, ledgeIndex } from '../../engine/landform/channel.ts';
import { annualRain, habitatElevation } from '../../engine/landform/ecology.ts';
import { islandPeak } from '../../engine/landform/island.ts';
import { tarnCenter } from '../../engine/landform/alpine.ts';
import { islandArt } from './island.ts';
import { meanders } from './meander.ts';
import type { Pt, Realm } from '../../engine/realm.ts';
import { extraForms, forms, highForms } from '../../../assets/maps/grounding/community.ts';
import { LAND_ART, LOOK, winterCrowns } from './land-art.ts';
import type { Art } from './land.ts';

// 地磚烘焙用的圖可以延後，會交給 Phaser 建立牌的樹石保留在共用包。
// 網站逐張取，舊分包版也不可為了取平地順便解開所有山水。
export function landPack(key: string) {
  if (extraForms.has(key)) return 'woodland';
  if (highForms.has(key)) return 'ridges';
  if (key.startsWith('span-')) return 'deck080';
  if (key.startsWith('drain-')) return 'drain080';
  if (key.startsWith('fork080-')) return 'verge080';
  if (yardArt.includes(key)) return 'farmsteads';
  if (winterCrowns.includes(key)) return 'winter-crown';
  if (key === 'ground-snow') return 'snowfield';
  if (key === 'range-snow') return 'snow-ridges';
  if (/^range-(forest|ochre|slate)$/.test(key)) return 'ridges';
  if (/^range-(spring|cascade)$/.test(key)) return 'headwaters';
  return key.startsWith('range-') ? 'riverbanks' : 'land';
}
const common = LAND_ART.filter(k => landPack(k) === 'land');
// 橋與水獺有替代畫法。只讓地面和共用的樹石擋住首次出城。
const cell = 12;
/** 這麼高以上，北邊看得到遠山。比積雪的下限高 */
const ridgeSeen = 720;
export function district(x:number,y:number) {
  return Math.floor(x/cell)*4096 + Math.floor(y/cell);
}

// 以十二格為一區，往外預看五十格。移動時只在跨區後查一次，遠大於手機半個畫面及外圈預繪地磚。
// 高程格是四格雙線性內插，對齊格點求區內最高處，連稜線轉角也算進來。
export function localArt(r:Realm, u:number, v:number) {
  const x = Math.floor(u/cell)*cell+cell/2, y = Math.floor(v/cell)*cell+cell/2;
  const reach = 50, water = !!r.rivers.near(x,y,reach);
  let peak = 0;
  for(let j=y-46;j<=y+46 && peak<ridgeSeen;j+=4) for(let i=x-46;i<=x+46;i+=4) {
    peak = Math.max(peak, habitatElevation(i,j));
  }
  const near = (p?:Pt) => p && Math.hypot(p[0]-x,p[1]-y)<reach;
  const groups = new Set(yardArtNear(r,x,y));
  // 正式路網沿用舊橋址。橋材在附近才預讀，兩岸共用，離區照常歸還。
  if (!crossingLayers.has(r)) for (const b of spans(r)) {
    if (Math.hypot(b.x/SCALE-x,b.y/SCALE-y)>=reach) continue;
    groups.add('span-masonry');
    if (b.gate.material!=='stone') groups.add('span-lumber');
  }
  for (const k of crossingLayers.get(r)?.nearby(x,y) ?? []) groups.add(k);
  // 低地劇情也會積雪，預讀範圍含融雪帶，不能只看海拔。
  if (peak >= lowestSnow || pinsOn(sun).some(p=>p.lying && p.where.some(({at,r})=>
    Math.hypot(x-at[0],y-at[1])<reach+r+16))) groups.add('snowfield');
  // 遠山會取更北的稜線。低於遠景高度的路肩只需所在地的岩色。
  if (peak >= ridgeSeen) {
    groups.add('snow-ridges');
    groups.add('ridges');
  } else {
    let wet = 0, dry = Infinity;
    for(let j=Math.floor((y-48)/16)*16;j<y+64;j+=16) for(let i=Math.floor((x-48)/16)*16;i<x+64;i+=16) {
      const mm = annualRain(i,j);
      wet = Math.max(wet, mm);
      dry = Math.min(dry, mm);
    }
    if (wet >= 1250) groups.add('range-forest');
    if (dry < 1250 && wet >= 940) groups.add('range-slate');
    if (dry < 940 || (dry < 1250 && x+48>800 && y-48<870)) groups.add('range-ochre');
  }
  if (water) groups.add('riverbanks');
  const turn = water && meanders(r).some(b=>Math.hypot(b.x-x,b.y-y)<reach);
  const spring = water && ledgeIndex.some((_,k)=>near(r.rivers.lines[k]?.[0]));
  const falls = water && ledgeIndex.some((_,k)=>near(cascadeAt(r,k)));
  return LAND_ART.filter(k=>{
    if (k==='range-spring') return spring;
    if (k==='range-cascade') return falls;
    if (k==='range-cut' || k==='range-bar') return turn;
    return groups.has(k) || groups.has(landPack(k));
  });
}

/** 平常只當立牌用的：樹、橋面、山羊和攤車。其他的都會畫進地面，沒到齊以前地磚不能動筆。例外的兩處在 BAKED */
const STANDING = new Set([...forms,...LOOK.flatMap((l) => l.trees), 'ground-cobble', 'footbridge', 'stone-bridge', 'span-lumber', 'span-masonry', 'prop-sheep-gray', 'prop-cart']);

/** 湖心島的樹和岩、冰斗湖岸的雪岩直接畫進地磚。第一眼會鋪到這兩處時，這幾張也要先等到，不然那塊地磚會一直少掉它們 */
const BAKED: readonly (readonly [Pt, (key: string) => boolean])[] = [
  [islandPeak, (k) => islandArt.has(k)], [tarnCenter, (k) => k === 'snow-rock'],
];
/** 比最大的螢幕第一眼鋪得到的範圍再寬一點（格） */
const BAKE = 64;
/** 站在這裡，這張圖可以晚點到嗎 */
const canWait = (key: string, at: Pt) => STANDING.has(key) && !BAKED.some(([spot, has]) => has(key) && Math.hypot(spot[0] - at[0], spot[1] - at[1]) < BAKE);

/** 走進一個地方要的圖。正在下載的也會加進 art。floor：畫得了地面；all：樹石與橋也到齊 */
export interface LandLoad { art: Art; floor: Promise<unknown>; all: Promise<unknown> }

export class LandImages {
  // 只記這一筆實際缺的圖。每次畫布交還主執行緒前解除，避免把別塊地的讀取算進來。
  private missing?: Set<string> | undefined;
  readonly art:Art = new Proxy<Art>({}, {
    get:(images,key:string) => {
      const image=images[key];
      if (!image && this.missing && LAND_ART.includes(key)) this.missing.add(key);
      return image;
    },
  });

  capture<T>(missing:Set<string>, draw:()=>T) {
    const before=this.missing;
    this.missing=missing;
    try { return draw(); }
    finally { this.missing=before; }
  }

  *layers(missing:Set<string>, draw:Generator<void,HTMLCanvasElement>) {
    for (;;) {
      const step=this.capture(missing,()=>draw.next());
      if (step.done) return step.value;
      yield;
    }
  }

  recovered(missing?:ReadonlySet<string>) {
    if (missing) for (const key of missing) if (this.art[key]) return true;
    return false;
  }

  complete(r:Realm, at:Pt) {
    return common.every(k=>this.art[k]) && localArt(r,...at).every(k=>this.art[k]);
  }
  private pending = new Map<string,Promise<void>>();
  constructor(private read:(key:string)=>Promise<HTMLImageElement>) {}

  // 保留前一區，沿區界來回不重抓。卸下原圖參照時，畫面內的立牌另有 Phaser 負責。
  private area?:number;
  private weather='';
  private layer?: ReturnType<typeof crossingLayers.get>;
  private here = new Set<string>();
  private last = new Set<string>();
  private select(r:Realm,x:number,y:number) {
    const next=district(x,y);
    const layer = crossingLayers.get(r);
    const weather=laidOn(sun);
    if(next!==this.area || layer!==this.layer || weather!==this.weather) {
      this.weather=weather;
      this.layer = layer;
      this.area=next;
      this.last=this.here;
      this.here=new Set(localArt(r,x,y));
      for(const key of Object.keys(this.art)) if(!this.keep(key)) delete this.art[key];
    }
    return this.here;
  }

  private keep(key:string) {
    return winterCrowns.includes(key) || common.includes(key) || this.here.has(key) || this.last.has(key);
  }

  /** 只借勘地後選到的樹形。額外樹圖跟著本區和前一區回收，不把整批放進常駐包。 */
  tree(key: string) {
    if (extraForms.has(key)) this.here.add(key);
    return this.load(key);
  }

  private load = (key:string) => {
    if (this.art[key]) return;
    let job = this.pending.get(key);
    if (!job) {
      // 裝飾圖抓不到仍可步行。不可記成成功，下回跨區或回城再試。
      // 丟棄遲到的圖與撤下請求須在同一回呼，立刻折返時才不會等到已丟棄的結果。
      job = this.read(key).then(img=>{
        this.pending.delete(key);
        if(this.keep(key)) this.art[key]=img;
      },()=>{ this.pending.delete(key); });
      this.pending.set(key,job);
    }
    return job;
  };

  /** 走進這一帶。裝飾圖抓不到照樣能走，地面的兩張抓不到就不能進場；再叫一次只補失敗的 */
  enter(r:Realm, at:Pt):LandLoad {
    const keys = [...common,...this.select(r,...at)];
    const floor = Promise.all(keys.filter(k=>!canWait(k,at)).map(this.load)).then(()=>{
      if (!this.art['ground-grass'] || !this.art['ground-dirt']) throw new Error('王國的地面沒有下載完整');
    });
    const all = Promise.all([floor,...keys.filter(k=>canWait(k,at)).map(this.load)]);
    // 先抓著備用時沒有人在等，斷線不必回報
    all.catch(()=>{});
    return { art:this.art, floor, all };
  }

  warm(r:Realm,x:number,y:number) {
    for(const k of common) void this.load(k);
    for(const k of this.select(r,x,y)) void this.load(k);
  }
}
