// 第二步，用故事的控制點限制繞行範圍。只輸出查核圖的點列，絕不載入遊戲。
import { type Pt } from '../../../src/engine/realm.ts';
import { world, z, distance, unit, write } from '../../../assets/map/roads074/audit/routes.ts';
import { goals, point } from '../../../assets/map/roads074/audit/story.ts';
import { snowRoad,winterPath } from './snow-road.ts';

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
function leg(a:Pt,b:Pt):Pt[]{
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
      const g=cost[i]!+length*(1+climb+wet[k]!)+(parent[i]!==-1&&i-parent[i]! !==d ? .16 : 0);
      if(g<cost[k]!)add(k,g,i);
    }
  }
  throw Error('沒有陸路 '+a+' / '+b);
}
// 只把在格網內驗過的近似直線拉順，不能跨湖或抄過陡坡。
function smooth(line:Pt[]){
  const out=[line[0]!];
  for(let i=0;i<line.length-1;){
    let j=Math.min(i+34,line.length-1);
    for(;j>i+1;j--){
      const a=line[i]!,b=line[j]!,n=Math.ceil(distance(a,b)*3);
      let ok=true,prev=z(...a);
      for(let k=1;k<=n;k++){
        const p:Pt=[a[0]+k*(b[0]-a[0])/n,a[1]+k*(b[1]-a[1])/n];
        const h=z(...p);
        if(!world.isLand(...p)||world.isLake(...p)||wet[cell(p)]!>4||Math.abs(h-prev)*n>distance(a,b)*19.5){ok=false;break;}
        prev=h;
      }
      if(ok)break;
    }
    out.push(line[j]!);i=j;
  }
  return out;
}
function join(...legs:Pt[][]){return legs.flatMap((line,i)=>i?line.slice(1):line);}
function road(...pts:Pt[]){
  return join(...pts.slice(1).map((b,i)=>smooth(leg(pts[i]!,b))));
}
const old=(a:Pt,b:Pt):Pt[]=>[a,...world.route(a,b),b];
const P=point, city=P('長明城'),mill=P('石磨鎮'),port=P('三燈港'),pass=P('梨坡關');
const oak:Pt=[627,803], dock:Pt=[422,1250], east:Pt=[623,1105];
const stone=old(city,mill);
const trunk=world.roads.lines[3]!;
const bell=trunk.filter(p=>p[1]>1021&&p[1]<1034);
const northBank:Pt=[874,983];
const ruins=P('東橋遺址'), ford=P('舊渡口');
const towardsRuins=join(road(northBank,pass,bell[0]!),bell,road(bell.at(-1)!,[877,1067],ruins));
const shoreline=world.roads.lines[world.shore]!;
const west=road(P('封印書庫'),[209,960],[238,1115],[278,1200],[360,1250],dock);
// 衡塔到星塔的北海谷東壁。穿過坡肩前偏西約五十公尺，離開陡段再回到緩坡。
// 正南直走會連續四百公尺超過一成坡，這裡再以二十五公尺步距複查。
function contour(p:Pt):Pt{
  const [x,y]=p;
  if(x!==712.5||y<409.5||y>421.5)return p;
  return [x-.2*Math.min(1,(y-409.5)/5,(421.5-y)/5),y];
}
const proposals:Record<number,()=>Pt[]>={
  3:()=>join(old(pass,P('晚梨村')),old(P('晚梨村'),P('灰渡'))),
  8:()=>join(stone,road(mill,P('衡塔'))),
  9:()=>road(city,[453,809],[348,834],P('書塔')),
  10:()=>road(P('衡塔'),P('星塔')).map(contour),
  11:()=>road(P('七井礦場'),P('衡塔')),
  12:()=>road(P('岔路旅店'),[520,816],[701,908],pass),
  13:()=>road(P('岔路旅店'),[396,685],[399,630],[407,575],P('七井礦場')),
  16:()=>join(old(mill,P('岔路旅店')),road(P('岔路旅店'),P('羊皮紙坊'))),
  17:()=>road(mill,[674,636],[759,626],P('雲上牧場')),
  18:()=>join(old(P('風鈴哨塔'),[758,695]),road([758,695],[754,720],[784,774],P('東境哨站'))),
  19:()=>road(P('雲上牧場'),[914,742],[832,838],P('舊渡口')),
  20:()=>road(P('無聲穀窖'),[733,571],P('雲上牧場'),P('雷痕崖')),
  21:()=>[...west,P('回頭礁')],
  22:()=>road(port,east,[729,1105],[823,1102],P('東橋遺址')),
  23:()=>road(P('路塔'),[906,1231],[841,1195],[789,1193],[712,1152],[677,1127],east,port),
  24:()=>road(port,east,[741,1052],pass),
  25:()=>join(old(P('東境哨站'),ford),road(ford,northBank),towardsRuins,road(ruins,[826,1124],[879,1192],P('路塔'))),
  26:()=>join(road(city,oak),old(oak,pass)),
  27:()=>road(city,oak,[784,822],[849,902],pass),
  28:()=>[...towardsRuins].reverse(),
  29:()=>road([874,983],[902,938],[964,947],P('灰渡')),
  30:()=>road(mill,[565,710],[569,782],[580,824],[599,847],port),
  31:()=>snowRoad,32:()=>winterPath,
  33:()=>road(P('七井礦場'),P('北倉鎮')),
  34:()=>road(P('北倉鎮'),P('衡塔')),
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
for(const [i,[a,b,,target]] of goals.entries())add(a+'－'+b,proposals[i+1]?.()??old(P(a),P(b)),target);
add('長明城－石磨鎮',stone,'45–50');
add('三燈港－玻璃匠村',shoreline);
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
add('風切高原聚落聯絡道',world.roads.lines[2]!);
add('舊河原聚落聯絡道',world.roads.lines[3]!);
add('七井至穀窖聚落聯絡道',old(P('七井礦場'),P('無聲穀窖')));
write('draft','序,路線,目標公里,總公里,最大縱坡%,最陡里程,超8%公里,超10%公里,海公里,湖公里,最大填窪公尺',rows);
await Bun.write(import.meta.dir+'/draft.json',JSON.stringify(drafts)+'\n');
