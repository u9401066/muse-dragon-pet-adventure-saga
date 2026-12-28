import { channelSteps, falls } from './thalweg.ts';
import { drainage, type FlowGrid } from './runoff.ts';
import { channels } from '../../../src/engine/landform/streams.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { realm } from '../../../src/ui/realm.ts';
import type { Pt } from '../../../src/engine/realm.ts';

// 離線取出支線，包含直接入海、入湖的沿岸小流域。門檻是製圖取捨，不能判定是否常年有水。
export function traceGrid(g:FlowGrid) {
  const {order,w,owner,parent,runoff,count,area}=g;
  const r=realm(), field=heights(), size=count.length;
  const xy=(p:number):Pt=>[p%w+.5,Math.floor(p/w)+.5];
  const sink=new Uint8Array(size), trace=new Uint8Array(size), incoming=new Uint8Array(size);
  let reverse=0, mapped=0, candidates=0;
  for(const p of order) {
    const q=parent[p]!;
    if(q===p) {
      sink[p]=owner[p]!>=0 ? owner[p]! : r.isLake(...xy(p)) ? 5 : 6;
      continue;
    }
    sink[p]=sink[q]!;
    if(count[p]!*area<12 || runoff[p]!<.2*31557.6)continue;
    candidates++;
    const [x,y]=xy(p), [u,v]=xy(q);
    if(channels.near(x,y,1.2) || r.rivers.near(x,y,1.2)) {mapped++;continue;}
    // 填窪決定流域歸屬，不能直接將穿過鞍部的回填水路畫到坡上。
    if(!falls(field.elevation,[x,y],[u,v])) {reverse++;continue;}
    trace[p]=1;
    incoming[q]=incoming[q]!+1;
  }
  const rows:[number,string,number,number,number][]=[];
  const bySink=Array(7).fill(0) as number[];
  let cells=0;
  for(const p of order) {
    if(!trace[p] || incoming[p]===1)continue;
    let k=p,last=p;
    const steps=[p];
    do {
      const q=parent[k]!;
      steps.push(q); last=k;k=q;
    } while(trace[k] && incoming[k]===1);
    // 單點的碎線不單列，兩條河間的短接線保留。
    if(steps.length<4 && incoming[p]===0)continue;
    cells+=steps.length-1;
    const dirs=channelSteps(steps,w,trace,field.elevation);
    rows.push([p,dirs,+((count[last]!)*area).toFixed(2),+(runoff[last]!/31557.6).toFixed(2),sink[p]!]);
    bySink[sink[p]!]!++;
  }
  return {rows,bySink,reverse,mapped,candidates,cells};
}

if(import.meta.main) {
  drainage(1,g=>{
    const {rows,...stats}=traceGrid(g);
    console.log({lines:rows.length,...stats});
    if(process.argv.includes('--write')) Bun.write('src/engine/landform/drainage.json',JSON.stringify(rows)+'\n');
  });
}
