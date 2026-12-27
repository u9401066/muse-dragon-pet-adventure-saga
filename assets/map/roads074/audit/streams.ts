// 製圖時會略過逆坡和短線，過水檢查則從同一分水格網追到匯流口。
// 每一格的水只分給一條線。匯流後沿流量較大的上游接續，另一條到匯流處為止。
import type { Pt } from '../../../../src/engine/realm.ts';
import type { FlowGrid } from '../../height074/runoff.ts';
import { courseNames } from '../../../../src/engine/landform/hydrograph.ts';
import { world } from './routes.ts';

export function channelsOf(g:FlowGrid, names:Map<number,string>){
  const {area, w, parent, owner, order, runoff, count}=g;
  const xy=(i:number):Pt=>[i%w+.5, Math.floor(i/w)+.5];
  const primary=new Map<number,number>(), next=new Map<number,number>(), out=new Map<number,string>();
  for(const p of order){
    const q=parent[p]!;
    if(q===p || runoff[p]!<.2*31557.6)continue;
    // 取集水面積 12 平方公里以上。溪頭第一格上游仍有水時，向上補一格以核對近路。
    if(count[p]!*area<12 && (parent[q]===q || count[q]!*area<12))continue;
    const prev=primary.get(q);
    if(prev===undefined || names.has(p) || (!names.has(prev) && runoff[p]!>runoff[prev]!))primary.set(q,p);
    next.set(p,q);
    out.set(p,out.get(q)??courseNames[owner[q]!]??(world.isLake(...xy(q))?'鏡湖':'海洋'));
  }
  const result=[];
  for(const first of next.keys()){
    if(primary.has(first))continue;
    let p=first,name:string|undefined;
    const path=[xy(p)];
    while(next.has(p)){
      name??=names.get(p);
      const q=next.get(p)!;
      path.push(xy(q));
      if(primary.get(q)!==p)break;
      p=q;
    }
    // 座標取這條支流最後一個獨立的水格，避免多股來水共用一個匯流格時撞名。
    const last=path[path.length-2]!;
    const key=name??'推估溪（'+last.join('、')+'→'+out.get(first)+'）';
    result.push({path,key,i:first,source:'格網'});
  }
  if(result.reduce((sum,s)=>sum+s.path.length-1,0)!==next.size)throw Error('格網水路有遺漏');
  if(new Set(result.map(s=>s.key)).size!==result.length)throw Error('同一水路有兩個代號');
  return result;
}
