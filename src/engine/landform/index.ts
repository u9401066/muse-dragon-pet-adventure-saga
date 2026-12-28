import { incision } from "./incision.ts";
import { coastalRelief } from './coastal-valleys.ts';
import { promontory } from './cape.ts';
import { easternBed } from './eastern-bed.ts';
import { brookBeds } from './brook-beds.ts';
import { flank } from './shoulders.ts';
import { cleft } from './cleft.ts';
import { divide, gorge, gullies } from './divide.ts';
import { cirque } from './alpine.ts';
import { north as northernRanges } from './north.ts';
import { townwater } from './townwater.ts';
import { basins } from './basins.ts';
import { passes } from './lookout.ts';
import { wind, watercourses } from './wind.ts';
import { settlementHeight } from './settlements.ts';
import { towerHeight, beaconHeight } from './towers.ts';
import { foothills } from './spurs.ts';
import { impact, southernHills } from './south.ts';
import { upland } from './pass.ts';
import { lakeLevel, valleys } from './valleys.ts';
import { islandRise } from './island.ts';
import { outletHeight } from './outlet.ts';
import kingdom from '../../content/maps/kingdom.json';
import geography from '../../content/maps/kingdom-shape.json';
import terrain from '../../content/maps/kingdom-terrain.json';
import type { Shape, Pt } from '../realm.ts';

const cell = terrain.cell, unit = kingdom.geo.kmPerUnit * 1000;
const clamp = (n:number) => Math.max(0,Math.min(1,n));
const smooth = (n:number) => { const t=clamp(n); return t*t*(3-2*t); };
// 等距格點的單調 Hermite 內插。山腳變平或轉向時收住斜率，避免在兩格間挖出假窪地。
function tangent(a:number,b:number) {
  return a*b<=0 ? 0 : 2*a*b/(a+b);
}
function cubic(a:number,b:number,c:number,d:number,t:number){
  const m=tangent(b-a,c-b), n=tangent(c-b,d-c);
  return b+t*(m+t*(3*(c-b)-2*m-n+t*(m+n-2*(c-b))));
}

// 依緯帶分桶。只查會穿過這一帶的岸線，避免規劃時逐一掃過整個王國。
function inside(polys:Pt[][]) {
  const bands = new Map<number,[Pt,Pt][]>();
  for (const path of polys) path.forEach((a,i)=>{
    const b=path[(i+1)%path.length]!;
    for(let j=Math.floor(Math.min(a[1],b[1])/cell);j<=Math.floor(Math.max(a[1],b[1])/cell);j++){
      if(!bands.has(j)) bands.set(j,[]);
      bands.get(j)!.push([a,b]);
    }
  });
  return (x:number,y:number) => {
    let land=false;
    const rows=bands.get(Math.floor(y/cell));
    if(rows) for(const [a,b] of rows) {
      if ((a[1]>y)!==(b[1]>y) && x<a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1])) land=!land;
    }
    return land;
  };
}

export interface Field {
  /** 推估海拔（公尺）。外海為零。 */
  elevation(x:number,y:number):number;
  /** 局部最大坡降率，0.05 表示 5%。 */
  slope(x:number,y:number):number;
}
const cache = new WeakMap<Shape,Field>();

/** 由既有王國的山格、河谷與岸線推演，與行走畫面的局部投影高度分開。 */
export function heights(shape:Shape = geography as unknown as Shape, surface:"final"|"beforeBrooks"|"beforeSpurs"="final"):Field {
  const previous=cache.get(shape);
  if(previous && surface==="final") return previous;
  const shores=[shape.land,...shape.isles].map(path=>wind(path,3.3,.5,[],true));
  const cape=promontory(shores[0]!);
  const land=inside(shores), lake=inside([watercourses(shape).lake]);
  const {terrain:rows}=terrain, width=rows[0]!.length, values=new Float32Array(width*rows.length);
  const carve=valleys(shape);
  const solid=rows.map((row,j)=>Uint8Array.from(row,(_,i)=>Number(land((i+.5)*cell,(j+.5)*cell))));
  for(let j=0;j<rows.length;j++) for(let i=0;i<width;i++){
    const x=(i+.5)*cell,y=(j+.5)*cell;
    if(!solid[j]![i]) continue;
    // 原圖一格 2.5 公里。山格周圍形成山麓，山口和谷地保留較低的通道。
    let ridge=0, inland=0;
    for(let b=-2;b<=2;b++) for(let a=-2;a<=2;a++){
      const weight=(3-Math.abs(a))*(3-Math.abs(b))/81;
      if(rows[j+b]?.[i+a]==='^') ridge+=weight;
      if(solid[j+b]?.[i+a]) inland+=weight;
    }
    const north = smooth((720-y)/350)*smooth((x-140)/170)*smooth((925-x)/180);
    const plateau = smooth((x-740)/135)*smooth((790-y)/190)*smooth((y-295)/120);
    const swell = Math.sin(x/27+y/39)*.09 + Math.cos(y/18-x/32)*.07;
    const hills = 24+210*smooth((1160-y)/510)+44*(1+Math.sin(y/30-x/47));
    const h = hills+1100*north+950*plateau+ridge*(1350+620*north);
    values[j*width+i]=southernHills(x,y,upland(x,y,h*(1+swell))+foothills(x,y))*smooth((inland-.44)/.56);
  }
  const at=(i:number,j:number)=>values[j*width+i] ?? 0;
  function plain(x:number,y:number){
    if(!land(x,y)) return beaconHeight(x,y);
    if(lake(x,y)) return lakeLevel+islandRise(x,y);
    const shifted=flank(x,y);
    const u=(shifted?.[0]??x)/cell-.5,v=(shifted?.[1]??y)/cell-.5,i=Math.floor(u),j=Math.floor(v);
    const row=(k:number)=>cubic(at(i-1,k),at(i,k),at(i+1,k),at(i+2,k),u-i);
    const z=Math.max(0,cubic(row(j-1),row(j),row(j+1),row(j+2),v-j));
    // 路塔與海岸山列相鄰，先形成山麓，最後才在內陸留出塔院。
    const inner=x>944&&y>1204&&x<1026&&y<1286;
    const raw=impact(x,y,z),base=inner?raw:towerHeight(x,y,raw);
    const ridges=divide(x,y,northernRanges(x,y,base));
    const ground=carve(x,y,gullies(x,y,gorge(x,y,ridges)));
    const shelf=settlementHeight(x,y,outletHeight(x,y,ground));
    const banks=townwater(x,y,basins(x,y,coastalRelief(x,y,shelf)));
    const rim=cape(x,y,cleft(x,y,cirque(x,y,passes(x,y,easternBed(x,y,banks)))));
    const landform=inner?towerHeight(x,y,rim):rim;
    return surface==="beforeSpurs" ? landform : landform-incision(x,y)*smooth((landform-180)/220)*smooth((4100-landform)/300);
  }
  const elevation=surface==="beforeBrooks"?plain:brookBeds(plain,shape);
  function slope(x:number,y:number) {
    const s=cell/5;
    return Math.hypot(elevation(x+s,y)-elevation(x-s,y),elevation(x,y+s)-elevation(x,y-s))/(2*s*unit);
  }
  const field = {elevation,slope};
  if(surface==="final")cache.set(shape,field);
  return field;
}
export { contours, type Contour } from './contours.ts';
