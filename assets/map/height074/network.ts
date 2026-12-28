import { drainage, type FlowGrid } from './runoff.ts';
import { channels } from '../../../src/engine/landform/streams.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { realm } from '../../../src/ui/realm.ts';
import type { Pt } from '../../../src/engine/realm.ts';

// 離線取出支線，包含直接入海、入湖的沿岸小流域。門檻是製圖取捨，不能判定是否常年有水。
export function traceGrid(g:FlowGrid) {
  const {order,w,owner,parent,runoff,count,area,offsets}=g;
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
    let z=field.elevation(x,y), valid=true;
    for(let j=1;j<=4;j++) {
      const next=field.elevation(x+(u-x)*j/4,y+(v-y)*j/4);
      if(next>z+.00001) {valid=false;break;}
      z=next;
    }
    if(!valid) {reverse++;continue;}
    trace[p]=1;
    incoming[q]=incoming[q]!+1;
  }
  const rows:[number,string,number,number,number][]=[];
  const bySink=Array(7).fill(0) as number[];
  let cells=0;
  for(const p of order) {
    if(!trace[p] || incoming[p]===1)continue;
    let k=p,last=p,dirs='';
    do {
      const q=parent[k]!;
      const j=offsets.indexOf(q-k);
      if(j<0)throw Error('缺少下游方向');
      dirs+=j; last=k;k=q;
    } while(trace[k] && incoming[k]===1);
    // 單點的碎線不單列，兩條河間的短接線保留。
    if(dirs.length<3 && incoming[p]===0)continue;
    cells+=dirs.length;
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
