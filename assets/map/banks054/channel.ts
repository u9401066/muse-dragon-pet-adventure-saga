import { inCreek } from '../../../src/engine/landform/streams.ts';
import { paceOf, SCALE as S, sample, type Realm, type Spot } from '../../../src/engine/realm.ts';
import { storySite } from '../../maps/turns/roadside.ts';
import { kind } from './kinds.ts';

export type Bed = { x:number; y:number; radius:number };
const { sin, cos, hypot, PI } = Math;

/** 世界像素。橋下留出上、下游，沿稜線朝遠離支路的方向轉彎。用同一串河床圓盤畫岸、查腳下。 */
function siteAt(r:Realm, s:Spot) {
  const site = storySite(r,s), { x, y } = site, terrain = kind(s.region,s.fork);
  const u = s.at[0]*S, v = s.at[1]*S, side = Math.sign(u-x);
  const bridge = terrain==='bridge', ditch = s.region===3 && s.fork===7;
  const sea = terrain==='sea', pool = terrain==='pond' || sea;
  const bed:Bed[] = [], id = s.region*10+s.fork;
  if (!site.dock && (pool || bridge || ditch || terrain==='stream')) {
    const nearby = [...r.stops,...r.stations];
    const reach = sea ? (id===49 ? 234 : 160) : pool ? 100 : ditch ? 130 : bridge ? 670 : 330;
    // 中心向兩端生長，接近既有道路、河流或城鎮就收岸，不能跳過道路繼續挖。
    for (const sign of [-1,1]) {
      const arm:Bed[] = [];
      for (let d=sign<0?8:0; d<=reach; d+=8) {
        const t = sign*d, f = d/reach;
        const meander = (sin(t/77)*42+sin(t/29)*10)*Math.min(1,d/130);
        const bend = pool ? sin(t/37)*10 : meander*.74;
        const radius = id===34 ? 20-5*f : sea ? 84-24*f*f+10*sin(t/35) : pool ? 37-13*f : ditch ? 13 : !side ? 14 :
          (bridge?24:31) + 6*sin(t/48)+4*sin(t/23) + 27*Math.max(0,(f-.79)/.21);
        // 灰水桶和晒鹽的碎瓦都擱在乾岸。
        const offset = sea ? 27+f*50 : id===30 ? 76 : id===34 ? 36 : pool ? 23 : 0;
        const a = side ? x + bend - side*(offset+Math.max(0,d-75)*.39) : x+t;
        const b = y + (side ? t - (pool ? 38 : 15) : bend-15-Math.max(0,d-65)*.29);
        if (r.verge(a/S,b/S)*S < radius+10 || !r.dryGround(a/S,b/S,(radius+6)/S)) break;
        if (d>115 && nearby.some(q=>hypot(q.at[0]*S-a,q.at[1]*S-b)<270)) break;
        arm.push({x:a,y:b,radius:radius+sample(id,t,52)*2});
      }
      bed.push(...(sign<0 ? arm.reverse() : arm));
    }
  }
  // 石滬與魚群在向東南開口的潮汐灣。回頭礁內側的燈塔被環湖道路圍住，留潟湖。
  const inlet = id===41 || id===45;
  if (inlet && bed.length) {
    const start=bed.at(-1)!, angle=id===41 ? .75 : 1;
    for (let d=12; d<=1500; d+=12) {
      const a=start.x+d*cos(angle)+26*sin(d/87), b=start.y+d*sin(angle);
      const radius=66+Math.min(62,d*.08)+14*sin(d/52);
      if (r.verge(a/S,b/S)*S<radius+32 || !r.isLand(a/S,b/S)) break;
      bed.push({x:a,y:b,radius});
    }
  }
  const endX = x + side*(site.dock ? 47 : sea ? 77 : bridge ? 63 : pool ? 44 : bed.length && id!==30 ? 43 : 17);
  const endY = y + (bridge ? -17 : site.dock ? -15 : !side && bed.length ? 16 : -7);
  // 延續路的來向，在圈外收成彎道，最後一段對準入口或橋頭。
  const path:Bed[] = [];
  for (let n=0;n<=16;n++) {
    const t=n/16, p = t*t*(3-2*t);
    const curve = sin(t*Math.PI);
    path.push({x:u+(endX-u)*p-side*curve*(bridge ? 16 : 6), y:v+(endY-v)*p+curve*(bridge ? 22 : 8),
      radius:23-t*9+1.6*cos(t*8+id)});
  }
  return {id,site,terrain,bed,path,ditch,side,inlet};
}
export type Approach = ReturnType<typeof siteAt>;
const cache = new WeakMap<Realm,Approach[]>();
export function approaches(r:Realm) {
  let list=cache.get(r);
  if (!list) { list=r.spots.map(s=>siteAt(r,s)); cache.set(r,list); }
  return list;
}

/** 每格只收錄碰到它的水面。未完工的木橋仍不可過，以原光圈接故事。乾圳可走。 */
const queries = new WeakMap<Realm,(x:number,y:number)=>boolean>();
export function waterAt(r:Realm) {
  const cached=queries.get(r);
  if (cached) return cached;
  const cells=new Map<number,Bed[]>(), cell=96;
  for (const place of approaches(r)) if (!place.ditch) for (const b of place.bed) {
    for (let i=Math.floor((b.x-b.radius)/cell); i*cell<=b.x+b.radius; i++)
      for (let j=Math.floor((b.y-b.radius)/cell); j*cell<=b.y+b.radius; j++) {
        const key=i*65536+j, points=cells.get(key);
        if (points) points.push(b); else cells.set(key,[b]);
      }
  }
  const wet = (x:number,y:number) => {
    const points=cells.get(Math.floor(x*S/cell)*65536+Math.floor(y*S/cell));
    if (points) for (const b of points) if ((b.x-x*S)**2+(b.y-y*S)**2 < b.radius**2) return true;
    return inCreek(x,y);
  };
  queries.set(r,wet);
  return wet;
}

type Feet = { x:number;y:number };
/** 轉角時夥伴偶爾會切進水裡。先沿岸找隊形空位，實在太窄才靠攏。 */
export function bankGuard(r:Realm, leader:Feet, wall:(p:Feet)=>void) {
  const wet=waterAt(r);
  return (p:Feet) => {
    wall(p);
    // 玩家與隊友站在橋面時，水在橋下。後續由橋欄的 align 校正隊形。
    if (!wet(p.x/S,p.y/S) || r.verge(p.x/S,p.y/S,.2)<.12) return;
    const dx=p.x-leader.x, dy=p.y-leader.y;
    for (const a of [PI/4,-PI/4,PI/2,-PI/2,PI]) {
      const x=leader.x+dx*cos(a)-dy*sin(a), y=leader.y+dx*sin(a)+dy*cos(a);
      if (wet(x/S,y/S) || !r.dryGround(x/S,y/S) || !paceOf(r.ground(x/S,y/S))) continue;
      p.x=x; p.y=y; wall(p);
      return;
    }
    p.x=leader.x; p.y=leader.y;
  };
}
