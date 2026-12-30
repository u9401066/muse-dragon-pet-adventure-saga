import { observationAt } from '../../../assets/map/road051/observations.ts';
import { traces } from './old-shores.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { type Pt, type Realm, SCALE as S } from '../../engine/realm.ts';
import { farmAt } from './hinterland.ts';
import { shoals } from './shoals.ts';
import { tideAt, type tidalStrips } from './tides.ts';

// 路口取大道上的最近點。林道只留指引，不把這兩段野地加進驛馬或運糧路網。
// 溫度及降雨由地形模型逐點複算，見 ecology.smoke.ts。野外不必載入整套高程運算。
export const giants: readonly {
  id:'mist'|'pass'; name:string; root:Pt; start:Pt; toward:string; key:'taiwania'|'camphor';
  size:number; aspect:number; metres:number; rain:number;
}[] = [
  { id:'mist', name:'七井東坡', root:[512,542], start:[503.2,557.4], toward:'東北', key:'taiwania', size:328, aspect:249/424, metres:1535, rain:1561 },
  { id:'pass', name:'南嶺霧林', root:[310,1198], start:[291.09,1218.82], toward:'東北', key:'camphor', size:304, aspect:324/316, metres:1016, rain:1785 },
];

// 同一份座標供立牌、散景留白與互動使用。林口第一堆退到路肩外，最後一堆不壓樹根。
const stones=giants.flatMap(({id,key,root:[a,b],start:[u,v]})=>{
  const d=Math.hypot(a-u,b-v);
  return Array.from({length:5},(_,j)=>{
    const t=(3+j*(d-6.6)/4)/d;
    return {id,key,step:j,at:[u+t*(a-u),v+t*(b-v)] as Pt};
  });
});

export function forestClue(x:number,y:number) {
  for (const {id,root:[a,b]} of giants) {
    if (Math.abs(a-x)>32 || Math.abs(b-y)>32) continue;
    if (Math.hypot(x-a,y-b)<2.05) return 'field-tree-'+id;
    for(const stone of stones)
      if(stone.id===id && Math.hypot(x-stone.at[0],y-stone.at[1])<1.2) return 'field-trail-'+id;
  }
}

// 只在兩條林徑附近算間距，大樹背後四格與左右各三格保留樹冠，前面也留出視線。
export function trailClearing(X:number,Y:number,size:number) {
  return traces.some(({at:[u,v]})=>Math.abs(u*S-X-size/2)<size/2+8*S && Math.abs(v*S-Y-size/2)<size/2+8*S) ||
    giants.some(({root:[u,v]})=>Math.abs(u*S-X-size/2)<size/2+32*S && Math.abs(v*S-Y-size/2)<size/2+32*S);
}
export function clearOfTrees(x:number,y:number,h:number,key:string) {
  const u=x/S,v=y/S;
  if(h>=20 && traces.some(({at:[a,b]})=>Math.abs(u-a)<2 && v>b-1 && v<b+Math.max(1,h/S)))return false;
  if (h>=52 && giants.some(({root:[a,b]})=>Math.abs(u-a)<3 && v>b-4 && v<b+Math.max(3,h/S))) return false;
  return !(/rock|basalt|crag/.test(key) || h>=52) || !stones.some(({at:[a,b]})=>Math.hypot(u-a,v-b)<1.5);
}

// 取腳下最近的那一段實際潮線。港口、碼頭與沒有潮動畫的海岸不出現提示。
export function nearbyTide(strips:ReturnType<typeof tidalStrips>, x:number,y:number) {
  let best=(3.2*S)**2, rocky:boolean|undefined;
  for(const {a,b} of strips) {
    const dx=b.x-a.x, dy=b.y-a.y, u=x*S-a.x, v=y*S-a.y;
    const t=Math.min(1,Math.max(0,(u*dx+v*dy)/(dx*dx+dy*dy||1)));
    const d=(u-t*dx)**2+(v-t*dy)**2;
    if (d<best) { best=d; rocky=a.shelf*(1-t)+b.shelf*t>.5; }
  }
  if (rocky!==undefined) return (rocky?'field-rock-':'field-beach-')+tideAt().stage;
}

// 只在原有的靠近檢查時呼叫。觀察時刻寫入識別碼，回讀時不讓春天變成冬天。
export function fieldAt(r:Realm,x:number,y:number,strips:ReturnType<typeof tidalStrips>) {
  const g=r.ground(x,y);
  if (g!=='.' && g!=='t' && g!=='=') return;
  for(const {id,at:[a,b]} of traces)if(Math.hypot(a-x,b-y)<2.25 && !r.fade(a,b))return id;
  const clue=forestClue(x,y);
  if(clue)return clue;
  const roadside=()=>observationAt(r,x,y,sun.term??'first',()=>tideAt().stage);
  if(g==='='){
    // 橋面觀察優先。任務、村口和路牌的判斷留在 KingdomScene。
    if(!r.bridges.some(({at})=>Math.abs(at[0]-x)<1.5&&Math.abs(at[1]-y)<1.5))return roadside();
    for(const bar of shoals(r).sites)if(bar.bridge!==undefined){
      const [a,b]=r.whole.bridges[bar.bridge]!.at;
      if(Math.hypot(x-a,y-b)<1.5 && Math.hypot(x-bar.x,y-bar.y)<4.5 && !r.fade(bar.x,bar.y))
        return bar.sand?'field-silt':'field-gravel';
    }
    return;
  }
  const farm=farmAt(r,x,y,sun.term);
  if (farm) return farm.id;
  if (strips.length) {
    const tide=nearbyTide(strips,x,y);
    if(tide)return tide;
  }
  if (r.rivers.near(x,y,4.5)) {
    const bar=shoals(r).sites.find(b=>Math.abs(x-b.x)<4.5 && Math.hypot(x-b.x,y-b.y)<4.5);
    if (bar) return bar.sand?'field-silt':'field-gravel';
  }
  return roadside();
}

export function guideStones(r:Realm) {
  return stones.filter(({at:[x,y]})=>r.verge(x,y,3)>.6 && r.dryLand(x,y,.5));
}
