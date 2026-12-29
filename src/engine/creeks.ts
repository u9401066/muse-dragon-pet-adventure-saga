/** 路邊故事旁的溪、池與海灣：在哪裡、多寬、哪裡會踩到水。畫岸和走路讀同一份 */
import { inCreek } from './landform/streams.ts';
import { SCALE as S, sample, type Realm, type Spot } from './realm.ts';

type Kind = 'bridge' | 'stream' | 'pond' | 'shore' | 'dry' | 'sea';

// 與 Realm.spots 一樣從 0 起算。只列需要接水或鋪沙岸的地標，逐點對照見 assets/map/banks054/tales.md。
// 麥田裡的碼頭已離水，老石橋正在清圳，船夫告狀在路口。井、染桶和紙槽只留器物內的水。
const waters: readonly Readonly<Partial<Record<number, Kind>>>[] = [
  { 0:'stream', 1:'bridge' },
  {},
  { 3:'pond', 6:'stream' },
  { 0:'stream', 2:'stream', 4:'pond', 5:'stream' },
  { 0:'shore', 1:'sea', 3:'shore', 4:'shore', 5:'sea', 6:'shore', 7:'shore', 8:'shore', 9:'sea' },
];

function kind(region: number, fork: number): Kind {
  return waters[region]?.[fork] ?? 'dry';
}

/** 故事只移動圖，路尾的光圈與觸發點保持不動。以 12 像素網格核對完整圖幅。
 * 位置只算一次，所以看的是土地本身，不看白霧退到哪裡。 */
const positions = new WeakMap<Realm, Map<Spot, ReturnType<typeof locate>>>();
function locate(r: Realm, s: Spot) {
  const x = s.at[0] * S, y = s.at[1] * S;
  if(s.art){
    const [dx,dy,width]=s.art;
    return {x:x+dx,y:y+dy,width,dock:false};
  }
  const dry = r.dryGround(...s.at,.15);
  const width = dry ? 168 : 112;
  const offsets = [0,-24,24,-48,48,-72,72,-96,96,-112,112,-128,128,-144,144];
  for (const dy of [-56,-72,-88,-40,-24,0,16,32,-104]) for (const dx of offsets) {
    const u = x + dx, v = y + dy;
    if (dry && ![-66,0,66].every(a => r.dryGround((u+a)/S,v/S,.05))) continue;
    let clear = true;
    for (let i = 0; clear && i <= 14; i++) for (let j = 0; clear && j <= 12; j++)
      clear = r.verge((u+width*(i/14-.5))/S, (v+4-j*width/14)/S,1)*S >= 14;
    if (clear) return { x:u, y:v, width, dock:!dry };
  }
  return { x, y:y-56, width, dock:false };
}

export function storySite(world: Realm, s: Spot) {
  const r = world.whole;
  let sites = positions.get(r);
  if (!sites) positions.set(r,sites=new Map());
  let site = sites.get(s);
  if (!site) sites.set(s,site=locate(r,s));
  return site;
}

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
  return {id,spot:s,site,terrain,bed,path,ditch,side,inlet};
}
export type Approach = ReturnType<typeof siteAt>;
const cache = new WeakMap<Realm,Approach[]>();
/** 水面是地形，路還沒打開也在；要不要畫小徑，看 Realm.spots 有沒有這一處 */
export function approaches(world:Realm) {
  const r=world.whole;
  let list=cache.get(r);
  if (!list) { list=r.spots.map(s=>siteAt(r,s)); cache.set(r,list); }
  return list;
}

/** 每格只收錄碰到它的水面。未完工的木橋仍不可過，以原光圈接故事。乾圳可走。 */
const queries = new WeakMap<Realm,(x:number,y:number)=>boolean>();
export function waterAt(world:Realm) {
  const r=world.whole;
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
