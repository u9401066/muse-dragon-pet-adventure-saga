import { sun } from '../../../assets/map/daylight/sun.ts';
import { type Pt, type Realm, SCALE as S } from '../../engine/realm.ts';
import { farmAt } from './hinterland.ts';
import { shoals } from './shoals.ts';
import { tideAt, type tidalStrips } from './tides.ts';

// 路口取大道上的最近點。林道只留指引，不把這兩段野地加進驛馬或運糧路網。
// 溫度及降雨由地形模型逐點複算，見 ecology.smoke.ts。野外不必載入整套高程運算。
export const giants:readonly {id:string;name:string;root:Pt;start:Pt;toward:string;size:number;metres:number;rain:number}[] = [
  { id:'mist', name:'七井東坡', root:[511,548], start:[504.69,558.3], toward:'東北', size:328, metres:1326, rain:1482 },
  { id:'pass', name:'南嶺霧林', root:[310,1198], start:[291.09,1218.82], toward:'東北', size:360, metres:1016, rain:1785 },
] as const;

export function forestClue(x:number,y:number) {
  for (const {id,root:[a,b],start:[u,v]} of giants) {
    if (Math.abs(a-x)>32 || Math.abs(b-y)>32) continue;
    if (Math.hypot(x-a,y-b)<3.1) return 'field-tree-'+id;
    const dx=a-u,dy=b-v;
    const t=Math.min(1,Math.max(0,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy)));
    if (Math.hypot(x-u-dx*t,y-v-dy*t)<3.4) return 'field-trail-'+id;
  }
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
  const clue=forestClue(x,y);
  if(clue)return clue;
  if(g==='=')return;
  const farm=farmAt(r,x,y,sun.term);
  if (farm) return 'field-farm-'+farm.at.map(n=>Math.round(n*100)).join('-')+'-'+(sun.term??'first');
  if (strips.length) {
    const tide=nearbyTide(strips,x,y);
    if(tide)return tide;
  }
  if (r.rivers.near(x,y,4.5)) {
    const bar=shoals(r).sites.find(b=>Math.abs(x-b.x)<4.5 && Math.hypot(x-b.x,y-b.y)<4.5);
    if (bar) return bar.sand?'field-silt':'field-gravel';
  }
}

// 每段路的石堆相距約一個手機畫面，最後一堆停在老樹根前。依地面座標繪製，沒有碰撞。
export function guideStones(r:Realm) {
  const stones:Pt[]=[];
  for(const {root:[a,b],start:[u,v]} of giants) {
    const first=3/Math.hypot(a-u,b-v);
    for(let j=0;j<5;j++) {
      const t=first+j*(.84-first)/4, x=u+t*(a-u),y=v+t*(b-v);
      if(r.verge(x,y,3)>.6 && r.dryLand(x,y,.5))stones.push([x,y]);
    }
  }
  return stones;
}
