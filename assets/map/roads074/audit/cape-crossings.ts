/** 離線審查六年級試線。查整條水路交點，不能只靠等距取樣或遊戲目前的碰撞。 */
import { coastWalks, halts, posts } from '../../../../src/engine/landform/cape-journey.ts';
import { inferredStreams } from '../../../../src/engine/landform/network.ts';
import { length, type Pt } from '../../../../src/engine/realm.ts';
import { homeward, survey } from '../cape-survey.ts';
import { distance, unit, world } from './routes.ts';

const drainage=inferredStreams();
const turn=(a:Pt,b:Pt,c:Pt)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
export function crossingSites(path:readonly Pt[]){
  const rows:{km:number;at:Pt;outflow:number;angle:number}[]=[];
  let km=0;
  for(let j=1;j<path.length;j++){
    const a=path[j-1]!,b=path[j]!,len=distance(a,b);
    if(len===0)continue;
    for(const {path:line,flow} of drainage){
      for(let i=1;i<line.length;i++){
        const c=line[i-1]!,d=line[i]!;
        const u=turn(a,b,c),v=turn(a,b,d),x=turn(c,d,a),y=turn(c,d,b);
        if(u*v>0||x*y>0)continue;
        if(u===v){
          const along=(p:Pt)=>((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/len**2;
          if(Math.min(1,Math.max(along(c),along(d)))>Math.max(0,Math.min(along(c),along(d))))throw Error('道路與河槽重合');
          continue;
        }
        const t=x/(x-y);
        const at:Pt=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
        const angle=Math.asin(Math.min(1,Math.abs(u-v)/len/distance(c,d)))*180/Math.PI;
        const point=km+len*unit*t;
        if(rows.some(r=>Math.abs(r.km-point)<1e-6&&r.outflow===flow))continue;
        rows.push({km:point,at,outflow:flow,angle});
      }
    }
    km+=len*unit;
  }
  return rows.sort((a,b)=>a.km-b.km);
}

// 避開 (884.5,1130.5) 上游兩槽。假設在下游 1.2 公里處試一段東西向引道。
const {detour,unsealed}=coastWalks(world.ways[3]!.pts);
const {branch}=homeward();
const index=detour.findIndex(([x,y])=>x===904&&y===1147);
if(index<1)throw Error('北繞路線有變，須重選引道');
const trial:Pt[]=[...detour.slice(0,index),[882,1135.3],[887,1135.3],...detour.slice(index)];

for(const [name,path] of Object.entries({北繞:detour,試橋:trial,近路:unsealed,返程:branch})){
  const check=survey(path), crossings=crossingSites(path);
  console.log(name,check,crossings.map(({km,at,angle,outflow})=>
    km.toFixed(2)+'km '+at.map(v=>v.toFixed(2)).join('/')+' '+angle.toFixed(1)+'° 段末流量 '+outflow));
  if(check.peak>10||check.wet>0)throw Error(name+' 遇陡坡或既有主河、海湖');
}

// 段末流量只用來找推估主槽。查橋寬與水深應另跑 water-sites.ts。
const great=(path:readonly Pt[])=>crossingSites(path).filter(r=>r.outflow>3);
const [bridge]=great(trial), [out]=great(unsealed), [back]=great(branch);
if(great(detour).length!==2||great(trial).length!==1||!bridge||bridge.angle<80)
  throw Error('北側分流位置有變，試橋沒有直跨合流後的主槽');
if(great(unsealed).length!==1||great(branch).length!==1||!out||!back||distance(out.at,back.at)>.01)
  throw Error('南渡沒有供回程與近路共用');
for(const [i,post] of posts.entries()){
  const end=trial.indexOf(post);
  if(end<0||halts.findIndex(limit=>limit>=length(trial.slice(0,end+1))*unit)!==i)
    throw Error('試橋改線影響紅繩路口或步行日程');
}
const days=(length(trial)-length(unsealed))*unit/14;
if(Math.abs(days-1.5)>.05)throw Error('北繞不再比解封近路多約一天半');
