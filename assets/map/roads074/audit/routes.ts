// 離線盤點。使用遊戲展開後的道路與小徑，里程從各線第一點算起。
import { writeFileSync } from 'node:fs';
import { heights } from '../../../../src/engine/landform/index.ts';
import { realm } from '../../../../src/ui/realm.ts';
import { length, type Pt } from '../../../../src/engine/realm.ts';
import { drainage, type FlowGrid } from '../../height074/runoff.ts';

export const world=realm().retreat(99), z=heights().elevation, unit=world.k.geo.kmPerUnit;
export const distance=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const coords=(p:Pt)=>p.map(x=>x.toFixed(2)).join('／');
function endpoint(p:Pt) {
  const places=[...world.stops,...world.stations].sort((a,b)=>distance(a.at,p)-distance(b.at,p));
  const s=places[0]!;
  return (distance(s.at,p)<3?s.name:'岔口')+' '+coords(p);
}
export const routes=[...world.roads.lines,...world.trails.lines].map((path,i)=>{
  const n=world.roads.lines.length, s=world.spots[i-n];
  const name=s?world.k.regions[s.region]!.name+'路口'+(s.fork+1)
    :world.k.regions[i]?.name??(i===world.shore?'海岸大道':world.crossroads[i-n+world.crossroads.length]?.name??'往'+endpoint(path.at(-1)!).split(' ')[0]);
  const id=s?'徑'+(i-n):'路'+i;
  return {id,name,path};
});
export function write(name:string,header:string,rows:(string|number)[][]) {
  if(rows.some(row=>row.length!==header.split(',').length))throw Error(name+' 欄位有誤');
  writeFileSync(import.meta.dir+'/'+name+'.csv','\ufeff'+[header,...rows.map(row=>row.map(v=>typeof v==='number'?v:'"'+v.replaceAll('"','""')+'"').join(','))].join('\n')+'\n');
}

export function profile(path:readonly Pt[],grid:FlowGrid) {
  const {levels,w}=grid;
  let peak=0,where=0,km=0,water=0,high=0,longest=0,run=0,steep=0,depth=0;
  const terrain=new Set<string>(),risks:string[]=[];
  let risk='',start=0;
  function record(key:string){
    if(key===risk)return;
    if(risk)risks.push(risk+start.toFixed(2)+'–'+km.toFixed(2));
    risk=key;start=km;
  }
  for(let j=1;j<path.length;j++){
    const [x,y]=path[j-1]!,[a,b]=path[j]!,d=distance(path[j-1]!,path[j]!)*unit;
    if(!d)continue;
    const n=Math.ceil(d/.025),dx=(a-x)/n,dy=(b-y)/n,step=d/n;
    let prev=z(x,y);
    for(let k=1;k<=n;k++){
      const u=x+dx*k,v=y+dy*k,h=z(u,v);
      const grade=Math.abs(h-prev)/(step*10);prev=h;
      const sea=!world.isLand(u,v),lake=world.isLake(u,v);
      const fill=sea||lake?0:Math.max(0,levels[Math.floor(v)*w+Math.floor(u)]!/10-z(Math.floor(u)+.5,Math.floor(v)+.5));
      const ground=sea?'海':lake?'湖':h>=3000?'高山':h>=1500?'山地':world.isWoods(u,v)?'林':world.coast.near(u,v,4)?'海岸':h>=500?'丘陵':'低地';
      terrain.add(ground);
      if(sea||lake)water+=step;
      else{
        if(grade>peak){peak=grade;where=km;}
        if(grade>8)high+=step;
        if(grade>10)steep+=step;
        depth=Math.max(depth,fill);
      }
      run=grade>8&&!sea&&!lake?run+step:0;
      longest=Math.max(longest,run);
      record(sea?'航':lake?'湖':fill>=.5?'窪':grade>10?'陡':grade>8?'坡':'');
      km+=step;
    }
  }
  record('');
  return {peak,where,km,water,high,longest,steep,depth,terrain:[...terrain].join('、'),risks:risks.join('；')||'—'};
}

if(import.meta.main)drainage(1,grid=>{
  const rows=routes.map(({id,name,path})=>{
    const p=profile(path,grid);
    if(Math.abs(p.km-length(path)*unit)>1e-6)throw Error(id);
    const why=id==='路7'?'重選貼岸線':id==='路0'?'分出收糧線和直達線':id==='路3'?'拆分東境段與路塔段':id==='路4'?'陸段保留、海上照航線':p.depth>=.5?'先避窪地':p.steep>0?'另找緩坡':p.longest>.25?'延長急坡':'保留銜接';
    const action=['路0','路3','路7'].includes(id)||p.depth>=.5||p.steep>0||p.longest>.25?'局部改線':'留';
    return [id,name,endpoint(path[0]!),id.startsWith('徑')?name+' '+coords(path.at(-1)!):endpoint(path.at(-1)!),...[p.km,p.peak,p.where,p.high,p.longest,p.steep,p.water,p.depth].map(v=>v.toFixed(3)),p.terrain,action,why,p.risks];
  });
  write('routes','代號,名稱,起點,終點,公里,最大地表縱坡%,最陡處公里,超8%公里,超8%最長連續公里,超10%公里,海湖公里,最大回填深度公尺,地貌,初判,要點,風險起訖公里',rows);
  console.log('實際線數',rows.length,'局部改線',rows.filter(r=>r[13]==='局部改線').length);
});
