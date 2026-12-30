import { approaches } from '../../../src/engine/creeks.ts';
import { SCALE as S, type Realm } from '../../../src/engine/realm.ts';
import type { plotsAt, cultivated } from '../../maps/route-land/fields.ts';

const {abs,min,max,hypot}=Math;
function rise(distance: number, start: number, end: number) {
  const t = max(0, min(1, (distance-start)/(end-start)));
  return t*t*(3-2*t);
}

// 由場景提供查詢，地表模組不反向載入動物、探索或農田的繪圖程式。
interface Surroundings {
  farms: ReturnType<typeof plotsAt>;
  cultivated: typeof cultivated;
  byDitch(x:number,y:number): boolean;
  nearMarker(u:number,v:number): boolean;
  clearOfTrees: ((x:number,y:number,h:number,key:string)=>boolean) | undefined;
}

// 只看會影響這一磚的聚落、田埂與水邊故事。留足漸變寬度與整叢枝葉的外框，
// 使隔壁磚看到相同的田界；每一叢的取捨都與已畫了幾株無關。
export function landUse(r:Realm,X:number,Y:number,tile:number,area:Surroundings) {
  const cx = X + tile/2, cy = Y + tile/2;
  const near = (x: number, y: number, pad: number) =>
    abs(x-cx) < tile/2 + pad && abs(y-cy) < tile/2 + pad;
  const { farms } = area;
  const homes = [...r.stops, ...r.stations].filter(s => near(s.at[0]*S,s.at[1]*S,26*S));
  const [cityX, cityY] = r.k.center.at;
  const places = approaches(r).filter(q => near(q.site.x,q.site.y,q.inlet ? 2100 : 1100));
  const pools = places.flatMap(q => q.bed.filter(p => near(p.x,p.y,p.radius+68)));
  const coast = places.filter(q => q.terrain === 'shore' || q.terrain === 'sea');
  // 路越常整理，路肩植被越稀疏。只在田的這一面退開，另一側仍可連到草坡。
  function wild(x: number, y: number) {
    if (!near(x,y,60)) return 0;
    const a = x/S, b = y/S;
    let w = rise(hypot(a-cityX,b-cityY),12,48);
    for (const home of homes) {
      const d = hypot(a-home.at[0],b-home.at[1]);
      w = min(w,'isle' in home ? rise(d,5,12) : rise(d,8,24));
    }
    for (const p of farms) {
      const d = hypot(max(0,abs(x-p.x)-p.rx),max(0,abs(y-p.y)-p.ry));
      w = min(w,rise(d,34,212));
    }
    return w;
  }
  // 有些海灣是故事場景才挖出的水道，主地圖的海岸索引查不到。
  function shore(x: number, y: number) {
    let strength = 0;
    for (const { site } of coast)
      strength = max(strength,1-rise(hypot(x-site.x,y-site.y),120,520));
    return strength;
  }
  return {...area,near,places,pools,wild,shore};
}
export type LandUse = ReturnType<typeof landUse>;
