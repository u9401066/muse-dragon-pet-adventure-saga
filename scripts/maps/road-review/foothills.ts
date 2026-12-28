import type {Pt} from '../../../src/engine/realm.ts';
import {world,distance,z,write} from '../../../assets/map/roads074/audit/routes.ts';

// 視線在坡肩北端才越過稜線。將末彎從東面移到鞍部，不改動地表或塔高。
export function starRoad(line:Pt[]):Pt[]{
  return line.map(([x,y]):Pt=>{
    const d=Math.abs(y-482)/8;
    return d>=1?[x,y]:[x-.92*(1-d*d)**2,y];
  });
}

// 西接封印書庫往沿海的路，東接長明城往玻璃匠村的既有路口。
export function lakeRoad():Pt[]{
  const east=world.roads.lines.flat().find(([x,y])=>Math.hypot(x-397.293,y-1017.876)<.01);
  if(!east)throw Error('鏡湖北岸聯絡道缺東岸接點');
  return [[209.5,994.5],[220,995],[235,998.5],[256,994.5],[278,990],[296,990],
    [308,993.5],[323,1003],[340,1009],[357,1009],[369,1013],[385,1016],east];
}
// 眼高一公尺，塔的發光點離地五公尺。每 12.5 公尺比較視線與地表，不計折射。
// 地形僅供選點，樹木、霧和塔身的遮擋仍須另驗。
function sight(p:Pt,tower:Pt,eye:number){
  const start=z(...p)+eye,end=z(...tower)+5,metres=distance(p,tower)*250;
  let min=Infinity;
  for(let d=12.5;d<metres;d+=12.5){
    const t=d/metres;
    const surface=z(p[0]+(tower[0]-p[0])*t,p[1]+(tower[1]-p[1])*t);
    min=Math.min(min,start+t*(end-start)-d*(metres-d)/12742000-surface);
  }
  return min;
}
if(import.meta.main){
  const routes:{id:number,path:Pt[]}[]=await Bun.file(import.meta.dir+'/draft.json').json();
  const approach=routes.find(r=>r.id===6)!.path;
  const tower=approach.at(-1)!;
  if(distance(tower,[1005,425])>.001)throw Error('星塔座標異動，須重選望塔點');
  const samples=approach.filter(([,y])=>y>=477&&y<=489);
  const rows=samples.map(p=>{
    const ground=sight(p,tower,1),deck=sight(p,tower,8);
    const bend=distance(p,[1016.81,481.08])<.02,platform=distance(p,[1016.71,484.36])<.02;
    const note=bend?'路彎可直接望塔':platform?'較早望塔須加高，設臺候選':ground>0?'地面可見':deck>0?'地面受阻':'七公尺臺仍受阻';
    if((bend&&ground<=0)||(platform&&deck<=0))throw Error('望塔候選點被擋住');
    return [p[0].toFixed(3),p[1].toFixed(3),(distance(p,tower)/4).toFixed(3),ground.toFixed(2),deck.toFixed(2),note];
  });
  if(!rows.some(r=>r[5]?.includes('路彎'))||!rows.some(r=>r[5]?.includes('設臺')))throw Error('缺望塔候選點');
  write('draft-sight','X,Y,到星塔直線公里,地面望塔餘裕公尺,七公尺臺上餘裕公尺,建議',rows);
  const path=lakeRoad();
  let km=0,grade=0,gap=Infinity;
  for(let i=1;i<path.length;i++){
    const a=path[i-1]!,b=path[i]!,d=distance(a,b),n=Math.ceil(d*10);
    let prev=z(...a);
    for(let j=1;j<=n;j++){
      const p:Pt=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n];
      const h=z(...p);
      if(world.isLake(...p)||!world.isLand(...p))throw Error('路線入水 '+p);
      grade=Math.max(grade,Math.abs(h-prev)*n/d/2.5);
      prev=h;
      gap=Math.min(gap,...world.rivers.lines[4]!.map(k=>distance(k,p)));
    }
    km+=d/4;
  }
  console.log({km,grade,gap:gap/4});
}
