/** 與正式遊戲隔離的試接路網。地磚與生物巡檢使用同一份支路、渡口與避讓範圍。 */
import { Lines, type Pt } from '../../../src/engine/realm.ts';
import { waterAt } from '../../../src/engine/creeks.ts';
import { realm, roadTraces, travelMarks } from '../../../src/ui/realm.ts';
import { roads, moveSights, moveTraces } from './plan082.ts';
import { installSpans } from '../../map/crossings070/works.ts';
import { forks080 } from '../../map/span080/forks/sheet.ts';
export const banks=[[1006.2599,1006.5551],[1007.6065,1007.5451]] as const;
export function preview(step=4, keep=(s:typeof roads[number])=>s.openKey!=='NEVER') {
  const r=Object.create(realm()) as ReturnType<typeof realm>;
  r.retreat(step);
  const open=roads.filter(s=>s.openKey!=='NEVER'&&keep(s)),active=new Set(open.map(s=>s.id));
  const lines=(p:number[][][])=>new Lines(p as [number,number][][]);
  const forks=forks080.filter(s=>s.mouth&&active.has(s.road));
  const water=roads.find(s=>s.id==='grey-ferry')!;
  const stations=forks080.filter(x=>!x.mouth&&active.has(x.road));
  Object.assign(r,{
    graph:undefined,roads:lines(open.filter(s=>['大道','車路'].includes(s.level)).map(s=>s.pts)),
    trails:new Lines([...forks.map(s=>[s.mouth!,s.at]),...open.filter(s=>s.level==='小徑').flatMap(s=>(s.drawnParts??[s.pts]) as [number,number][][]),...(active.has(water.id)?[[...water.pts.slice(0,7),banks[0]],[banks[1],...water.pts.slice(7)]] as Pt[][]:[])]),
    bridges:[],spots:forks,stations:stations.map(s=>({...s,isle:null})),
  });
  Object.assign(r,{creek:waterAt(r)});
  if(step===4)active.add('old-straight-1');
  installSpans(r,active,new Set([...forks,...stations].map(f=>f.id)));
  return r;
}

// 以新路為準搬互動點，立牌沿切線法向擺到同一岸，不能讓舊的圖離文字幾十公里。
export function marks082(r:ReturnType<typeof preview>){
  const traces=roadTraces.map(t=>{
    const m=moveTraces.find(s=>s.id===t.id);
    return m?{...t,at:m.to as [number,number]}:t;
  });
  return travelMarks(r,traces,()=>'').map(m=>{
    const move=moveSights.find(s=>s.id===m.id);
    if(!move||!m.view)return m;
    const [x,y]=move.to as [number,number],at:Pt=[x,y];
    const path=roads.find(s=>s.id===move.road)!.pts as [number,number][];
    const i=path.map(([a,b])=>Math.hypot(x-a,y-b)).reduce((k,d,n,ds)=>d<ds[k]!?n:k,0);
    const [a,b]=path[Math.max(0,i-1)]!,[c,d]=path[Math.min(path.length-1,i+1)]!;
    const angle=Math.atan2(d-b,c-a)+Math.PI/2;
    for(const radius of [1.55,1.85,2.15,2.45])for(const sign of [1,-1]){
      const p:Pt=[x+radius*sign*Math.cos(angle),y+radius*sign*Math.sin(angle)];
      if(r.dryLand(...p,.35)&&r.verge(...p)>.58&&r.dryLand((p[0]+x)/2,(p[1]+y)/2)){
        return {...m,at,view:{...m.view,at:p}};
      }
    }
    throw Error('兩側都不能擺放 '+m.id);
  });
}
