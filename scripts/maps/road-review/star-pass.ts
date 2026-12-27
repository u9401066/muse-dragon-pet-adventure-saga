// 只試走星塔往無聲穀窖，參考第二版草案與原有十二彎，沒有改寫正式路網。
import { writeFileSync } from 'node:fs';
import type { Pt } from '../../../src/engine/realm.ts';
import { z,world,distance } from '../../../assets/map/roads074/audit/routes.ts';
import { drainage } from '../../../assets/map/height074/runoff.ts';
import { draftScanner } from './draft-water.ts';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import { courses,surveyStreams } from '../../../src/engine/landform/hydrograph.ts';

const draft:{id:number,path:Pt[]}[]=await Bun.file(import.meta.dir+'/draft.json').json();
const high=draft[9]!.path,snow=draft[30]!.path;
// 同一條路在轉角兩邊各退一小段，讓緩坡的長彎逐漸換方向。
function rounds(path:Pt[]){
  const result=[path[0]!];
  for(let i=1;i<path.length-1;i++){
    const a=path[i-1]!,p=path[i]!,b=path[i+1]!;
    const r=Math.min(distance(a,p)*.3,distance(b,p)*.3,4);
    for(let k=0;k<=10;k++){
      const u=(1-k/10)**2*r/distance(a,p),v=(k/10)**2*r/distance(b,p);
      result.push([p[0]+u*(a[0]-p[0])+v*(b[0]-p[0]),p[1]+u*(a[1]-p[1])+v*(b[1]-p[1])]);
    }
  }
  return [...result,path.at(-1)!];
}
const east=rounds([[715.5,423.5],[735,424],[751,420],[766,422],[785,418],[798,417],[809,419],[822,420],
  [846,418],[866,424],[884,418.5],[904,418.5],[913,421],[935,415],[955,417],[976,423],[985.5,418.5],[1003.5,423.5],[1005,425]]);
// 西坡按橫坡與轉角逐點試走。留在北海谷南岸，接回最後兩段車道。
const turns:Pt[]=[
  [680.5,414.5],[682.3,413.99],[683.28,414.54],[687.01,417.93],[687.96,418.89],
  [689.44,420.44],[690.54,417.5],[707.84,410.21],[708.65,409.56],[709.33,408.65],
  [712.61,405.58],[712.66,406.32],[712.64,407.54],[712.57,410.21],[712.48,411.2],
  [712.41,411.83],[712.36,412.25],[712.28,412.93],[712.19,413.82],[711.89,416.76],
  [711.87,418.1],[712.18,419.28],[713.22,421.49],[713.91,422.27],[715.5,423.5]
];
const west:Pt[]=[[658,419],[669,416],...turns.slice(0,-1)];
// 兩條草案未共用路口，基準組沿十號路回到最後一處實際交會，再轉入十二彎。
function tie(){
  for(let i=high.length-2;i>=0;i--)for(let j=snow.length-2;j>=0;j--){
    const [x,y]=high[i]!,[a,b]=high[i+1]!,[u,v]=snow[j]!,[q,w]=snow[j+1]!;
    const det=(a-x)*(w-v)-(b-y)*(q-u);
    if(!det)continue;
    const t=((u-x)*(w-v)-(v-y)*(q-u))/det,k=((u-x)*(b-y)-(v-y)*(a-x))/det;
    const join:Pt=[x+t*(a-x),y+t*(b-y)];
    if(t>=0&&t<=1&&k>=0&&k<=1)return [...high.slice(i+1).reverse(),join,...snow.slice(j+1)];
  }
  throw Error('找不到兩條試線的交會點');
}
const old=tie();
const path=[...west,...east].reverse().concat(snow.slice(-3));
function profile(line:Pt[]){
  let km=0,peak=0,up=0,down=0,grade=0,above8=0;
  let steep:Pt=[0,0];
  const section:number[][]=[];
  for(let i=1;i<line.length;i++){
    const a=line[i-1]!,b=line[i]!,m=distance(a,b)*250,n=Math.ceil(m/25);
    let h=z(...a);
    for(let j=0;j<=n;j++){
      const p:Pt=[a[0]+j/n*(b[0]-a[0]),a[1]+j/n*(b[1]-a[1])];
      if(!world.isLand(...p)||world.isLake(...p))throw Error('越出陸地');
      const v=z(...p),g=Math.abs(v-h)*100*n/m;
      peak=Math.max(peak,v);up+=Math.max(0,v-h);down+=Math.max(0,h-v);
      if(g>grade){grade=g;steep=p;}
      if(g>8)above8+=m/n/1000;
      if(j)km+=m/n/1000;
      if(!section.length||km-section.at(-1)![0]!>=.15||j===n)section.push([km,v]);
      h=v;
    }
  }
  return {km,peak,up,down,grade,above8,steep,section};
}
const plans=[old,path].map(line=>({line,...profile(line)}));
for(const {section,line,...info} of plans)console.log(info);
if(plans[1]!.grade>=8.5||plans[1]!.above8>.2)throw Error('試線縱坡超標');
const dir=process.argv[2];
if(dir){
  const water=[...courses(world),...brooks.map(b=>b.path),...surveyStreams.map(b=>b.path)];
  const flows=await Bun.file(import.meta.dir+'/north-flows.json').json();
  drainage(1,g=>{
    const find=draftScanner(flows,g);
    const crossings=plans.map(({line})=>find(line).map(h=>[h.km,...h.p,h.seg.water.key]));
    if(crossings[1]!.some(c=>c[3]==='北海谷'))throw Error('未避開北海谷');
    console.log(crossings.map(c=>c.length));
    writeFileSync(dir+'/trial.json',JSON.stringify({plans,water,crossings,roads:world.roads.lines,stops:world.stops.map(({at,name})=>({at,name}))}));
  });
}
