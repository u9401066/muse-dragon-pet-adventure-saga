// 全圖往北為上。先載入場景素材索引，順序與遊戲相同。
import '../../millstone/scenery.ts';
import {vistas} from '../../horizon/vistas.ts';
import {basename} from 'node:path';
import {readFileSync} from 'node:fs';
import {Lines,type Pt} from '../../../../src/engine/realm.ts';
import {courses,courseNames,surveyStreams} from '../../../../src/engine/landform/hydrograph.ts';
import {townStreams} from '../../../../src/engine/landform/townwater.ts';
import {brooks} from '../../../../src/engine/landform/brooks.ts';
import {world,unit,z,write} from './routes.ts';

const dirs=['北','東北','東','東南','南','西南','西','西北'];
const streams=[...brooks,...townStreams,...surveyStreams.filter(s=>!townStreams.some(t=>t.name===s.name))];
const channels=new Lines([...courses(world),...streams.map(s=>s.path)]);
const names=[...courseNames,...streams.map(s=>s.name)];
function bearing(p:Pt,q:Pt) {
  if(Math.hypot(q[0]-p[0],q[1]-p[1])<.01)return '原地';
  return dirs[(Math.round(4*Math.atan2(q[0]-p[0],p[1]-q[1])/Math.PI)+8)%8]!;
}

// 每 5 度一條視線，各方位取最高仰角。海面必須前方沒有更高的地形角才註記。
export function survey(at:Pt) {
  const eye=z(...at)+1.6;
  const sea=new Set<string>();
  const angles=dirs.map((dir,i)=>{
    let peak=-90,range=0;
    for(let d=-20;d<=20;d+=5){
      const rad=(45*i+d)*Math.PI/180;
      let high=-90;
      for(let j=1;j<=400;j++){
        const km=j*.125, m=km*1000, x=at[0]+Math.sin(rad)*km/unit,y=at[1]-Math.cos(rad)*km/unit;
        if(x<0||y<0||x>1200||y>1680)break;
        const land=world.isLand(x,y),height=land?z(x,y):0;
        const angle=Math.atan2(height-eye-.87*m*m/(2*6371000),m)*180/Math.PI;
        if(!land&&angle>high)sea.add(dir);
        if(land&&km>=.5&&angle>high&&angle>peak){peak=angle;range=km;}
        high=Math.max(angle,high);
      }
    }
    return {dir,peak,range};
  });
  const [ridge]=[...angles].sort((a,b)=>b.peak-a.peak);
  const coast=world.coast.near(...at,600),water=channels.near(...at,600);
  if(!coast||!water||!ridge)throw Error('找不到最近岸線或河道 '+at);
  return [z(...at).toFixed(1),world.isLand(...at)?'陸':'海',bearing(at,coast.at),(coast.d*unit).toFixed(2),[...sea].join('、')||'未見',
    names[water.line]!,bearing(at,water.at),(water.d*unit).toFixed(2),ridge.peak>0?ridge.dir:'無仰坡',
    ...angles.map(a=>a.range?a.peak.toFixed(1)+'°／'+a.range.toFixed(2):'—')];
}
if(import.meta.main) {
  const entries=Object.entries(vistas).map(([id,[src]])=>{
    const {name}=JSON.parse(readFileSync(import.meta.dir+'/../../../../src/content/maps/'+id+'.json','utf8'));
    const node=[...world.stops,...(world.k.later??[])].find(s=>s.name===name);
    if(!node)throw Error('缺王國座標 '+id);
    return {id,name,src:basename(src),at:node.at as Pt};
  });
  const rows=entries.map(({id,name,src,at})=>[id,name,at.join('／'),src,
    entries.filter(r=>r.src===src&&r.id!==id).map(r=>r.name).join('、')||'專用',...survey(at)]);
  write('views','場景,地點,座標,現有遠景,共用地點,公尺,地表,海岸方向,海岸公里,海面候選方向,最近水系或測線,河心方向,河心公里,最高仰坡方向,'+dirs.map(d=>d+'仰角及公里').join(','),rows);
  console.log(rows.length,'處遠景共用',new Set(entries.map(e=>e.src)).size,'張圖');
}
