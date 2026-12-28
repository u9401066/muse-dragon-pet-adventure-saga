import { feederSites, sites } from '../../../src/content/crossings.ts';
import { feeders } from '../../../src/engine/landform/streams.ts';
import { tributaries } from '../../../src/engine/landform/tributaries.ts';
import { SCALE, type Realm, type Spot } from '../../../src/engine/realm.ts';
import type { Growth } from '../../../src/ui/world/land.ts';

// 鏡頭最靠近時，原圖仍保有一個 CSS 像素至少對一個來源像素。
export const nativeSpan = (requested: number, source: number) => Math.min(requested, source / 1.28);
export const lowPlant = (key: string) => ['rock-a','rock-b','reed','fern','tea'].includes(key);

/** 故事只移動圖，路尾的光圈與觸發點保持不動。以 12 像素網格核對完整圖幅。
 * 位置只算一次，所以看的是土地本身，不看白霧退到哪裡。 */
const positions = new WeakMap<Realm, Map<Spot, ReturnType<typeof locate>>>();
function locate(r: Realm, s: Spot) {
  const x = s.at[0] * SCALE, y = s.at[1] * SCALE;
  const dry = r.dryGround(...s.at,.15);
  const width = dry ? 168 : 112;
  const offsets = [0,-24,24,-48,48,-72,72,-96,96,-112,112,-128,128,-144,144];
  for (const dy of [-56,-72,-88,-40,-24,0,16,32,-104]) for (const dx of offsets) {
    const u = x + dx, v = y + dy;
    if (dry && ![-66,0,66].every(a => r.dryGround((u+a)/SCALE,v/SCALE,.05))) continue;
    let clear = true;
    for (let i = 0; clear && i <= 14; i++) for (let j = 0; clear && j <= 12; j++)
      clear = r.verge((u+width*(i/14-.5))/SCALE, (v+4-j*width/14)/SCALE,1)*SCALE >= 14;
    if (clear) return { x:u, y:v, width, dock:!dry };
  }
  return { x, y:y-56, width, dock:false };
}

export function storySite(r: Realm, s: Spot) {
  let sites = positions.get(r);
  if (!sites) positions.set(r,sites=new Map());
  let site = sites.get(s);
  if (!site) sites.set(s,site=locate(r,s));
  return site;
}

type Feature = { x:number; y:number; width?:number; gate?:{ width:number }; sheet?:unknown; resident?:boolean; tall?:number|null };
/** 路燈、痕跡、住民與路尾的物件不能被樹冠蓋住。屋後留出自然交疊的樹梢。 */
export function obscures(g: Growth, f: Feature) {
  const dx = Math.abs(g.x-f.x);
  if (dx > g.w/2 + (f.gate?.width ?? f.width ?? 128)/2 + 10) return false;
  const h = f.gate ? 62 : f.sheet || f.resident ? 14 : 24;
  return g.y >= f.y - 12 && g.y - g.h < f.y + h;
}

/** 原地標落在河心，不一定落在路心。沿實際路線往兩側找橋頭，湖岸保留連續棧道。 */
export function bridgeSites(r: Realm) {
  const main = r.bridges.flatMap(b => {
    if (r.rivers.near(...b.at,1)?.line === r.rivers.lines.length - 1) return [];
    const root = r.roads.near(...b.at,1.5);
    if (!root) return [];
    const bank = (dir: number) => {
      let p = root;
      for (let i=0; i<60; i++) {
        const next = r.roads.near(p.at[0]+dir*.08*Math.cos(p.angle),p.at[1]+dir*.08*Math.sin(p.angle),.2);
        if (!next || next.d > .06) break;
        p = next;
        if (!r.rivers.near(...p.at,1.82)) break;
      }
      return p.at;
    };
    const a = bank(-1), z = bank(1), dx = z[0]-a[0], dy = z[1]-a[1];
    const site=sites.find(([x,y])=>Math.hypot(x-b.at[0],y-b.at[1])<3);
    if (!site) return [];
    return [{ x:(z[0]+a[0])*SCALE/2, y:(z[1]+a[1])*SCALE/2, angle:Math.atan2(dy,dx), span:Math.hypot(dx,dy)*SCALE, gate:site[2] }];
  });
  const side=feederSites.flatMap(([x,y,gate])=>{
    const road=r.roads.near(x,y,.25), water=feeders.near(x,y,.25);
    if (!road || !water) return [];
    const half=tributaries[water.line]!.half;
    // 在交會點各往前、往後量到乾岸，另留一段長度安放橋台。兩端取實際路心。
    const bank=(dir:number)=>{
      let p=road;
      for(let i=0;i<48;i++){
        const q=r.roads.near(p.at[0]+dir*.08*Math.cos(p.angle),p.at[1]+dir*.08*Math.sin(p.angle),.18);
        if (!q || q.line!==road.line) break;
        p=q;
        if (!feeders.near(...q.at,half+.48)) break;
      }
      return p.at;
    };
    const a=bank(-1), z=bank(1);
    return [{x:(a[0]+z[0])*SCALE/2,y:(a[1]+z[1])*SCALE/2,
      angle:Math.atan2(z[1]-a[1],z[0]-a[0]),span:Math.hypot(z[0]-a[0],z[1]-a[1])*SCALE,gate}];
  });
  return [...main,...side];
}
