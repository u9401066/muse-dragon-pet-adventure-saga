import { cleftEnds } from '../../../../src/engine/landform/school.ts';
import { Lines, type Pt } from '../../../../src/engine/realm.ts';
import { heights } from '../../../../src/engine/landform/index.ts';
import { climate } from '../../../../src/engine/landform/climate.ts';
import { inferredStreams } from '../../../../src/engine/landform/network.ts';
import { channels } from '../../../../src/engine/landform/streams.ts';
import { surveyStreams } from '../../../../src/engine/landform/hydrograph.ts';
import { realm } from '../../../../src/ui/realm.ts';
import k from '../../../../src/content/maps/kingdom.json';
import { northDetour } from '../../../../src/engine/landform/north.ts';

const t=heights(), h=t.elevation, r=realm();
const brooks=inferredStreams(), inferred=new Lines(brooks.map(b=>b.path));
const study=new Lines(surveyStreams.map(s=>s.path));
export const markers:Record<string,Pt>={
  '銀脊主峰':[465,375],'冰斗湖':[768,378],'七井南分水點':[395,631],
  '瘦羊縫':cleftEnds[0],'風磨勘查點':[753,701],
  '上坡井區勘查':[449,516],'礦露頭勘查':[458.5,518.5],
  '洗礦回水勘查':[452,525],'爐場勘查':[459,532],'炭林勘查中心':[481,548],
  '北倉坑口勘查':[565,305],'北倉爐場勘查':[596,342],
};
const places=[k.center,...k.regions.flatMap(a=>a.stops),...k.villages,k.practice,k.finale,...k.later.filter(p=>!p.within)];
for(const p of places)markers[p.name]=p.at as unknown as Pt;
export const names=['長明城','石磨鎮','七井礦場','無聲穀窖','北倉鎮','衡塔'];
const pt=(key:string)=>markers[key]!;
const water=(x:number,y:number)=>Math.min(...[r.rivers,channels,inferred,study].map(l=>l.near(x,y,80)?.d??80))*250;
const dist=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const road=(p:Pt)=>r.roads.near(...p,80);
export function observation(name:string){
  const p=pt(name), c=climate(t,...p);
  return {name,p,z:h(...p),slope:t.slope(...p)*100,mean:c.mean,rain:c.rain,runoff:c.runoff,seasons:c.seasons,
    road:(road(p)?.d??80)*250,water:water(...p)};
}
// 以 125 公尺為間隔檢查地表沖刷方向，不代表地下水流或准許排放的路線。
export function spillway(start:Pt,step=.5) {
  const path=[start];
  while(path.length<1+12/step){
    const [x,y]=path.at(-1)!;
    let best=0,next:Pt|undefined;
    for(const dx of [-step,0,step]) for(const dy of [-step,0,step]){
      if(!dx&&!dy)continue;
      const slope=(h(x,y)-h(x+dx,y+dy))/Math.hypot(dx,dy);
      if(slope>best){best=slope;next=[x+dx,y+dy];}
    }
    if(!next)break;
    path.push(next);
  }
  return path;
}
export const risk=['礦露頭勘查','洗礦回水勘查','爐場勘查'];
export const lines=risk.map(n=>spillway(pt(n)));
// 林地供應以篩選出的格心面積估上界，保留低語林、道路與水岸。
export function coppice(){
  const cells:Pt[]=[];
  const [a,b]=pt('炭林勘查中心');
  for(let x=a-9.5;x<a+10;x++)for(let y=b-9.5;y<b+10;y++){
    const d=road([x,y])?.d??80;
    if(Math.hypot(x-a,y-b)>10||d<1.5||d>8||!r.isLand(x,y)||r.isLake(x,y)||r.isWoods(x,y))continue;
    if(h(x,y)<400||h(x,y)>1250||t.slope(x,y)>.15||water(x,y)<500)continue;
    const c=climate(t,x,y);
    if(c.rain>=1000&&c.mean>=4)cells.push([x,y]);
  }
  return cells;
}
export const cells=coppice();
export const charcoal=(iron:number,ratio:number,yieldRate:number,growth:number)=>{
  const coal=iron*ratio,wood=coal/yieldRate;
  return {iron,coal,wood,area:wood/growth};
};
export function route(a:Pt,b:Pt){
  const path=r.route(a,b);
  if(path.length<2)throw Error('未取得路徑');
  let distance=0,up=0,down=0,grade=0;
  for(let i=1;i<path.length;i++){
    const p=path[i-1]!,q=path[i]!,m=dist(p,q)*250,n=Math.ceil(m/62.5);
    distance+=m;
    let prev=h(...p);
    for(let j=1;j<=n;j++){
      const z=h(p[0]+(q[0]-p[0])*j/n,p[1]+(q[1]-p[1])*j/n);
      up+=Math.max(0,z-prev);down+=Math.max(0,prev-z);
      grade=Math.max(grade,Math.abs(z-prev)*n/m);prev=z;
    }
  }
  return {path,km:distance/1000,up,down,grade:grade*100};
}
export const routes=names.slice(1).map((n,i)=>route(pt(names[i]!),pt(n)));
export const haul=['礦露頭勘查','炭林勘查中心'].map(name=>{
  const a=road(pt(name))!,b=road(pt('爐場勘查'))!;
  return {name,from:a.d*250,to:b.d*250,...route(a.at,b.at)};
});
export const survey={sites:Object.keys(markers).map(observation),cells,lines,routes,haul,northDetour};
if(import.meta.main){
  const dir=process.argv[2]!;
  const csv=['地名,東向格,南向格,高程公尺,坡度百分比,年均溫度C,年降水毫米,全年流出水量折合毫米,春雨,夏雨,秋雨,冬雨,至車道公尺,至水線公尺',
    ...survey.sites.map(({name,p,z,slope,mean,rain,runoff,seasons,road,water})=>[name,...p,...[z,slope,mean,rain,runoff,...seasons,road,water].map(v=>v>=20000?'超出20公里查找範圍':v.toFixed(2))].join(','))];
  await Bun.write(dir+'/sites.csv','\uFEFF'+csv.join('\n')+'\n');
  for(const row of survey.sites.slice(5,10))console.log(row.name,row.z.toFixed(1),row.slope.toFixed(1),row.road.toFixed(0),row.water.toFixed(0));
  console.log('候選地',cells.length*6.25,'公頃');
  for(const {path,...info} of [...routes,...haul])console.log(JSON.stringify(info));
  for(const step of [.25,.5,1])console.log('地表流線與鎮心最近距離',step*250,risk.map(n=>Math.round(250*Math.min(...spillway(pt(n),step).map(p=>dist(p,pt('七井礦場')))))));
}

// 只評估鎮址。格距 125 公尺，半徑 500 公尺，包含中心。
export function townBench([x,y]:Pt){
  let flat=0,count=0,lo=Infinity,hi=-Infinity;
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    if(i*i+j*j>16)continue;
    const a=x+i/2,b=y+j/2,z=h(a,b);
    if(t.slope(a,b)<=.05)flat++;
    lo=Math.min(lo,z);hi=Math.max(hi,z);count++;
  }
  const link=road([x,y])!;
  return {x,y,flat,count,relief:hi-lo,altitude:h(x,y),tower:dist([x,y],pt('衡塔'))/4,
    link:link.d*250,water:water(x,y)};
}
