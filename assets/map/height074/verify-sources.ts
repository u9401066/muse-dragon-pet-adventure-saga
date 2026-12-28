// bun assets/map/height074/verify-sources.ts
// 離線比對。保留幹流與湖口，先拿掉八溪的刻槽和固定排水格，再找同一幹流的自然來水。
import { drainage, type FlowGrid } from './runoff.ts';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import { surveyStreams } from '../../../src/engine/landform/hydrograph.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import type { Pt } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';

const world=realm(), unit=world.k.geo.kmPerUnit;
const distance=([x,y]:Pt,[a,b]:Pt)=>Math.hypot(x-a,y-b)*unit;
type Trace={end:Pt; path:Pt[]; river:number; area:number; q:number; length:number; fill:number; rise:number};

function scan(step:number, terrain:'final'|'beforeBrooks'){
  const z=heights(undefined,terrain).elevation;
  const traces:Trace[]=[];
  function inspect({w,parent,owner,area,count,runoff,offsets,levels}:FlowGrid){
    const xy=(i:number):Pt=>[(i%w+.5)*step,(Math.floor(i/w)+.5)*step];
    const children=(i:number)=>offsets.map(d=>i+d).filter(j=>parent[j]===i && Math.abs(j%w-i%w)<=1);
    for(let mouth=0;mouth<parent.length;mouth++){
      if(parent[mouth]!==mouth)continue;
      const river=owner[mouth]!, coast=terrain==='final';
      if(coast ? river>=0 || count[mouth]!*area<100 || world.isLake(...xy(mouth)) : river<0)continue;
      // 入海量合計同一出口的來水。入幹流則分開算相鄰支流，避免把兩岸加在一起。
      for(const start of coast?[mouth]:children(mouth)){
        if(count[start]!*area<25)continue;
        const path:Pt[]=[], end=xy(mouth);
        let length=0, fill=0, rise=0, prev:Pt|undefined, j=start;
        while(j>=0 && count[j]!*area>=(coast?12:8)){
          if(j!==mouth){
            const pt=xy(j);
            if(prev){length+=distance(prev,pt);rise+=Math.max(0,z(...prev)-z(...pt));}
            fill=Math.max(fill,levels[j]!/10-z(...pt));
            prev=pt;path.push(pt);
          }
          j=children(j).reduce((best,k)=>best<0 || runoff[k]!>runoff[best]! ? k : best,-1);
        }
        if(path.length)traces.push({end,path:path.reverse(),river,area:count[start]!*area,q:runoff[start]!/31557.6,length,fill,rise});
      }
    }
  }
  const {gauges}=drainage(step,inspect,0,terrain);
  if(terrain==='final')for(const b of gauges)console.log(step*250,b.name,'集水 km²',b.area.toFixed(1),'年均 m³/s',(b.volume/31557.6).toFixed(2));
  return traces.sort((a,b)=>b.area-a.area);
}

for(const step of [1,.5,2]){
  const raw=scan(step,'beforeBrooks');
  for(const b of brooks){
    const match=raw.filter(a=>a.river===b.r).map(a=>{
      const mean=b.path.reduce((sum,p)=>sum+a.path.reduce((d,q)=>Math.min(d,distance(p,q)),distance(p,a.end)),0)/b.path.length;
      return {mean,gap:distance(a.end,b.path.at(-1)!)};
    }).sort((a,b)=>a.mean-b.mean)[0];
    console.log(step*250,b.name,'未刻槽 平均偏距／匯口差 km',match?.mean.toFixed(2),match?.gap.toFixed(2));
  }
}
const grid=scan(1,'final'), others=[scan(.5,'final'),scan(2,'final')];
let id=0;
for(const a of grid){
  const similar=others.map(ts=>ts.filter(b=>distance(a.end,b.end)<5 && distance(a.path[0]!,b.path[0]!)<5)
    .sort((b,c)=>distance(a.end,b.end)-distance(a.end,c.end))[0]);
  if(![a,...similar].every(t=>t && t.area>=100 && t.q>=1 && t.length>=5 && t.fill<.15 && t.rise<.11))continue;
  if(surveyStreams.some(s=>a.path.filter(p=>s.path.some(q=>distance(p,q)<.8)).length>.35*a.path.length))continue;
  console.log('候選',++id,a.end,'km²',a.area.toFixed(1),'m³/s',a.q.toFixed(2),'km',a.length.toFixed(1));
}
