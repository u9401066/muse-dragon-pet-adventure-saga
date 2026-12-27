// 第二步，用故事的控制點限制繞行範圍。只輸出查核圖的點列，絕不載入遊戲。
import { type Pt } from '../../../src/engine/realm.ts';
import { world, z, distance, unit, write } from '../../../assets/map/roads074/audit/routes.ts';
import { goals, point } from '../../../assets/map/roads074/audit/story.ts';
import { snowRoad,winterPath } from './snow-road.ts';

import {starRoad,lakeRoad} from './foothills.ts';
type Context='normal'|'coast'|'noFord'|'gentle';
const dir=process.argv[2]!;
const read=async (name:string)=>new Float32Array(await Bun.file(dir+'/'+name).arrayBuffer());
const heights=await read('z'),wet=await read('cost'),w=1200;
if(wet.length!==w*1680||heights.length!==wet.length)throw Error('讀不到全境格網');
await Bun.write(dir+'/stops.json',JSON.stringify(world.stops));
const levels=new Int32Array(await Bun.file(dir+'/levels').arrayBuffer());
const cell=([x,y]:Pt)=>Math.floor(y)*w+Math.floor(x);
const mid=(i:number):Pt=>[i%w+.5,Math.floor(i/w)+.5];
const steps=[-w,w,-1,1,w+1,w-1,-w+1,-w-1];
const cost=new Float64Array(wet.length),parent=new Int32Array(wet.length);
const closed=new Uint8Array(wet.length);
function leg(a:Pt,b:Pt,mode:Context='normal'):Pt[]{
  const start=cell(a),end=cell(b);
  if(heights[start]!<0||heights[end]!<0)throw Error('水中控制點 '+a+' / '+b);
  const open=new Map<number,number[]>();
  let min=Infinity,max=0;
  cost.fill(Infinity);closed.fill(0);
  function add(i:number,g:number,p:number){
    const key=Math.floor(10*(g+distance(mid(i),mid(end))));
    if(!open.has(key))open.set(key,[]);
    open.get(key)!.push(i);
    min=Math.min(min,key);max=Math.max(max,key);
    cost[i]=g;parent[i]=p;
  }
  add(start,0,-1);
  while(min<=max){
    const q=open.get(min);
    if(!q?.length){min++;continue;}
    const i=q.pop()!;
    if(closed[i])continue;
    closed[i]=1;
    if(i===end){
      const path=[b];
      for(let j=parent[i]!;j!==start&&j>=0;j=parent[j]!)path.push(mid(j));
      path.push(a);
      return path.reverse();
    }
    for(const d of steps){
      const k=i+d;
      if(closed[k]||heights[k]!<0)continue;
      const diag=Math.abs(d)!==1&&Math.abs(d)!==w;
      if(diag&&(heights[i+Math.sign(d)*w]!<0||heights[k-Math.sign(d)*w]!<0))continue;
      const length=diag?Math.SQRT2:1,grade=Math.abs(heights[k]!-heights[i]!)/(250*length);
      // 北海谷口和高原西坡有比格距更窄的溝，邊線另作細取樣，避免抄過陡坡。
      let peak=grade;
      if(i%w>673&&i%w<723&&i/w>395&&i/w<445||i%w>787&&i%w<825&&i/w>570&&i/w<632){
        const [x,y]=mid(i),[u,v]=mid(k);
        let h=heights[i]!;
        for(let t=1;t<=8;t++){
          const next=z(x+(u-x)*t/8,y+(v-y)*t/8);
          peak=Math.max(peak,Math.abs(next-h)*8/(250*length));h=next;
        }
      }
      const climb=grade*grade*8+Math.max(0,peak-.068)**2*2400;
      let extra=0;
      if(mode==='coast'){
        const coast=world.coast.near(...mid(k),5)?.d??5;
        extra=coast>=4?2:coast<.9?1.5:.025*(coast-2)**2;
      }
      if(mode==='noFord'&&world.rivers.near(...mid(k),2.8)?.line===1)continue;
      if(mode!=='normal')extra+=Math.max(0,peak-.064)**2*15000;
      const g=cost[i]!+length*(1+climb+extra+(mode==='coast'?0:wet[k]!))+(parent[i]!==-1&&i-parent[i]! !==d ? .16 : 0);
      if(g<cost[k]!)add(k,g,i);
    }
  }
  throw Error('沒有陸路 '+a+' / '+b);
}
// 只把在格網內驗過的近似直線拉順，不能跨湖或抄過陡坡。
function smooth(line:Pt[],mode:Context){
  const out=[line[0]!];
  for(let i=0;i<line.length-1;){
    let j=Math.min(i+34,line.length-1);
    for(;j>i+1;j--){
      const a=line[i]!,b=line[j]!,n=Math.ceil(distance(a,b)*3);
      let ok=true,prev=z(...a);
      for(let k=1;k<=n;k++){
        const p:Pt=[a[0]+k*(b[0]-a[0])/n,a[1]+k*(b[1]-a[1])/n];
        const h=z(...p);
        if(mode==='coast' && !world.coast.near(...p,3.85)&&world.coast.near(...a,4)&&world.coast.near(...b,4)){ok=false;break;}
        if(mode==='noFord' && world.rivers.near(...p,2.5)?.line===1){ok=false;break;}
        if(!world.isLand(...p)||world.isLake(...p)||(mode!=='coast'&&wet[cell(p)]!>4)||Math.abs(h-prev)*n>distance(a,b)*19.5){ok=false;break;}
        prev=h;
      }
      if(ok)break;
    }
    out.push(line[j]!);i=j;
  }
  return out;
}
function join(...legs:Pt[][]){return legs.flatMap((line,i)=>i?line.slice(1):line);}
function choose(mode:Context){
  return (...pts:Pt[])=>join(...pts.slice(1).map((b,i)=>smooth(leg(pts[i]!,b,mode),mode)));
}
const road=choose('normal'),coast=choose('coast'),avoid=choose('noFord'),gentle=choose('gentle');
const old=(a:Pt,b:Pt):Pt[]=>[a,...world.route(a,b),b];
const P=point, city=P('長明城'),mill=P('石磨鎮'),port=P('三燈港'),pass=P('梨坡關');
const oak:Pt=[627,803];
const stone=old(city,mill);
const trunk=world.roads.lines[3]!;
const bell=trunk.filter(p=>p[1]>1021&&p[1]<1034);
const northBank:Pt=[874,983];
const ruins=P('東橋遺址'), ford=P('舊渡口');
const towardsRuins=join(road(northBank,pass,bell[0]!),bell,road(bell.at(-1)!,[877,1067],ruins));
// 衡塔到星塔的北海谷東壁。穿過坡肩前偏西約五十公尺，離開陡段再回到緩坡。
// 正南直走會連續四百公尺超過一成坡，這裡再以二十五公尺步距複查。
function contour(p:Pt):Pt{
  const [x,y]=p;
  if(x!==712.5||y<409.5||y>421.5)return p;
  return [x-.2*Math.min(1,(y-409.5)/5,(421.5-y)/5),y];
}
// 以相同控制點重用道路，交會時直接引用同一條折線。
const inn=P('岔路旅店'),farm=P('雲上牧場'),tower=P('路塔');
const innMill=old(inn,mill);
const closest=(path:readonly Pt[],p:Pt)=>path.reduce((best,q,i)=>distance(q,p)<distance(path[best]!,p)?i:best,0);
const splice=(path:Pt[],a:Pt,b:Pt,middle:Pt[])=>{
  const first=path.slice(0,closest(path,a)+1),last=path.slice(closest(path,b));
  return [...first,...middle,...last];
};
const tea=world.roads.lines[2]!;
const windRoad=starRoad(splice([...tea],[653,769],[702,738],[[673,762],[687,759]]));
const eastShoulder=windRoad.slice(closest(windRoad,[838,644]),closest(windRoad,farm)+1);
const mountainFoot=innMill.slice(closest(innMill,[477,732]));
const innClimb=join(road(inn,[446,768],[469,746],mountainFoot[0]!),mountainFoot);
const toPort=old(city,port),outer=toPort.slice(closest(toPort,[599,847]));
const reachPass:Pt[]=[[850,995],[865,996],pass];
const across=road(port,[623,1105],[636,1105]);
const highRoad=road(P('衡塔'),P('星塔')).map(contour);
const common=highRoad.slice(0,closest(highRoad,[581.5,332.5])+1).reverse();
const ridge:Pt[]=[P('北倉鎮'),...common];
function toScale(from:Pt){
  const original=road(from,P('衡塔'));
  return [...original.slice(0,closest(original,[580.5,330.5])),...common];
}
const ruralRoad=windRoad.slice(closest(windRoad,[851,626]),closest(windRoad,farm)+1).reverse();
const lower=toPort.slice(closest(toPort,[590,996]));
const southernPass=gentle(ruins,[836,1100],[846,1192],[902,1229],tower);
const landfall=southernPass.slice(closest(southernPass,[902,1229]));
const westFork:Pt=[258,1146], westBay:Pt=[422,1255];
const westCoast=coast(port,[559,1139],[522,1181],[482,1217],[442,1248],westBay,[387,1270],[333,1264],[282,1244],[260,1191],westFork);
const ruinIndex=closest(trunk,ruins);
const proposals:Record<number,()=>Pt[]>={
  3:()=>join(old(pass,P('晚梨村')),old(P('晚梨村'),P('灰渡'))),
  6:()=>starRoad(old(P('雷痕崖'),P('星塔'))),
  8:()=>join(stone,toScale(mill)),
  9:()=>road(city,[453,809],[348,834],P('書塔')),
  10:()=>highRoad,
  11:()=>toScale(P('七井礦場')),
  12:()=>[inn,[448,784],[535,838],[640,902],[668,930],[687,937],[736,958],[800,967],[830,983],...reachPass],
  13:()=>road(inn,[396,685],[399,630],[407,575],P('七井礦場')),
  14:()=>join(road(inn,[441,787],P('燭匠街'),lower[0]!),lower),
  15:()=>innClimb,
  16:()=>join([...innClimb].reverse(),old(inn,P('羊皮紙坊'))),
  17:()=>join(road(mill,[674,636],[759,626],eastShoulder[0]!),eastShoulder),
  18:()=>gentle(P('風鈴哨塔'),[800,700],[782,760],P('東境哨站')),
  19:()=>[...ruralRoad,[855,650],[856.5,652.5],[871,666],...avoid([902,699],[911,732],[885,776],[887,873],ford)],
  20:()=>join(gentle(P('無聲穀窖'),[728,524],[776,515],[802,504],[854,585],farm),old(farm,P('雷痕崖'))),
  21:()=>[...road(P('封印書庫'),[209,960],[209.5,994.5],[238,1115],westFork),...westCoast.slice(closest(westCoast,westBay),-1).reverse(),P('回頭礁')],
  22:()=>join(across,road(across.at(-1)!,[729,1105],[823,1102],ruins)),
  23:()=>join(across,coast(across.at(-1)!,[636,1127],[668,1143],[698,1151],[789,1193],[841,1195],landfall[0]!),landfall).reverse(),
  24:()=>join(across,road(across.at(-1)!,[741,1052],pass)),
  25:()=>join(old(P('東境哨站'),ford),road(ford,northBank),towardsRuins,southernPass),
  26:()=>[...road(city,oak),[676,836],[725,869],[766,906],[799,939],...reachPass],
  27:()=>join(road(city,oak),old(oak,pass)),
  28:()=>[...towardsRuins].reverse(),
  29:()=>[northBank,[875.5,976.5],[902,938],[936,938],[959,947],[973,988],P('灰渡')],
  30:()=>join(road(mill,[565,710],[569,782],[580,824],outer[0]!),outer),
  31:()=>snowRoad,32:()=>winterPath,
  33:()=>road(P('七井礦場'),P('北倉鎮')),
  34:()=>ridge,
};
const drafts:{id:number;name:string;path:Pt[];section:number[][]}[]=[];
const rows:(string|number)[][]=[];
function add(name:string,line:readonly Pt[],target='—'){
  const id=drafts.length+1;
  const path=line.filter((p,i)=>!i||distance(p,line[i-1]!)>1e-6);
  if(path.length<2)throw Error(name);
  const section:number[][]=[];
  let km=0,sea=0,lake=0,grade=0,over=0,steep=0,fill=0,where=0;
  const record=(h:number)=>section.push([+km.toFixed(3),+h.toFixed(1)]);
  record(z(...path[0]!));
  for(let i=1;i<path.length;i++){
    const a=path[i-1]!,b=path[i]!,d=distance(a,b)*unit,n=Math.ceil(d/.025),step=d/n;
    let prev=z(...a);
    for(let k=1;k<=n;k++){
      const p:Pt=[a[0]+k*(b[0]-a[0])/n,a[1]+k*(b[1]-a[1])/n];
      const h=z(...p),g=Math.abs(h-prev)/(step*10);
      if(!world.isLand(...p))sea+=step;
      else if(world.isLake(...p))lake+=step;
      else{
        if(g>grade){grade=g;where=km;}
        if(g>8)over+=step;
        if(g>10)steep+=step;
        fill=Math.max(fill,levels[cell(p)]!/10-heights[cell(p)]!);
      }
      prev=h;km+=step;
      if(km-section.at(-1)![0]!>=.25)record(h);
    }
  }
  record(z(...path.at(-1)!));
  drafts.push({id,name,path,section});
  const row=[id,name,target,...[km,grade,where,over,steep,sea,lake,fill].map(x=>x.toFixed(3))];
  rows.push(row);console.log(row.join(' '));
}
const targets:Record<number,string>={12:'≤128',14:'約97',25:'143–145',26:'約87',27:'約98',29:'47.5–48.5'};
for(const [i,[a,b,,target]] of goals.entries()){
  const id=i+1;
  const suffix=id===26?'（大路）':id===27?'（北路）':id===32?'（封閉舊徑）':'';
  add(a+'－'+b+suffix,proposals[id]?.()??old(P(a),P(b)),targets[id]??target);
}
add('長明城－石磨鎮',stone,'45–50');
add('三燈港－西岸岔口',westCoast,'≤135');
for(const c of world.crossroads)add(c.name,c.pts);
for(const [i,s] of world.spots.entries()){
  // 走遊戲現有的同岸小徑。
  const line=world.trails.lines[i]!;
  add(world.k.regions[s.region]!.name+'小徑'+(s.fork+1),line);
}
add('長明城－玻璃匠村',old(city,P('玻璃匠村')));
add('長明城－騎士校場',old(city,P('騎士校場')));
add('三燈港－潮塔',old(port,P('潮塔')));
add('低語林聚落聯絡道',world.roads.lines[1]!);
add('風切高原聚落聯絡道',windRoad);
add('舊河原聚落聯絡道',[...trunk.slice(0,ruinIndex),ruins]);
add('七井至穀窖聚落聯絡道',old(P('七井礦場'),P('無聲穀窖')));
add('西岸岔口－玻璃匠村',road(westFork,[266,1116],[292,1096],P('玻璃匠村')));
add('七井運礦道',[P('七井礦場'),[416,543],[400,580],[390,610],[384,629],[371,646],[366,660],[349,684]],'40–60');
add('東橋－路塔舊直路（封閉）',[ruins,...trunk.slice(ruinIndex+1)]);
add('鏡湖北岸聯絡道',lakeRoad());
write('draft','序,路線,目標公里,總公里,最大縱坡%,最陡里程,超8%公里,超10%公里,海公里,湖公里,最大填窪公尺',rows);
await Bun.write(import.meta.dir+'/draft.json',JSON.stringify(drafts)+'\n');
