// 離線選線的測站。沿排水樹追到王城河或北海，直接讀各格上游累計值。
// 不做第二次匯入，也不在格網上新增會截斷流路的排水邊界。
import { drainage, type FlowGrid } from '../../../assets/map/height074/runoff.ts';
import type { Pt } from '../../../src/engine/realm.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { realm } from '../../../src/ui/realm.ts';

const stations=[
  {key:'east',name:'風切河',x:908,y:564,radius:1.5},
  {key:'north',name:'北海谷',x:684,y:415,radius:4},
] as const;
const round=(n:number)=>+n.toFixed(3);

function trace(g:FlowGrid, step:number, {key,name,x,y,radius}:typeof stations[number]) {
  const {w,parent,runoff,count,area,owner,levels}=g;
  const xy=(p:number):Pt=>[(p%w+.5)*step,(Math.floor(p/w)+.5)*step];
  // 以地名旁的最大流量格為起點。河口前最後一格讀值，排除同一匯流格的其他來水。
  let p=Math.floor(y/step)*w+Math.floor(x/step);
  for(let a=x-radius;a<=x+radius;a+=step)for(let b=y-radius;b<=y+radius;b+=step){
    const q=Math.floor(b/step)*w+Math.floor(a/step);
    if(runoff[q]!>runoff[p]!)p=q;
  }
  const path:Pt[]=[],flow:number[]=[],basin:number[]=[];
  let fill=0;
  const h=heights().elevation;
  while(parent[p]!==p){
    if(path.length>=parent.length)throw Error(name+'流向成環');
    path.push(xy(p));
    fill=Math.max(fill,levels[p]!/10-h(...xy(p)));
    flow.push(round(runoff[p]!/31557.6));
    basin.push(count[p]!*area);
    p=parent[p]!;
  }
  if(!path.length)throw Error(name+'沒有下游');
  const end=xy(p);
  if(key==='east'){
    // 風切山溪也排到 2 號河。須核對實際落入王城河河心，避免把兩條河算在一起。
    const hit=realm().rivers.near(...end,step);
    if(owner[p]!==2||hit?.line!==2||Math.hypot(end[0]-670,end[1]-700)>5)
      throw Error('風切河匯流位置有誤 '+end);
    for(const [u,v] of [[784,507],[742,611]] as const)
      if(!path.some(([a,b])=>Math.hypot(a-u,b-v)<=4))throw Error('風切河偏離谷地 '+[u,v]);
  }else if(owner[p]!==-1||end[1]>=200||realm().isLand(...end))throw Error('北海谷未出海 '+end);
  path.push(end);
  flow.push(flow.at(-1)!);
  basin.push(basin.at(-1)!);
  return {key,name,path,flow,area:basin,fill:round(fill)};
}

export function northFlows(step:number) {
  const rows:ReturnType<typeof trace>[]=[];
  const data=drainage(step,g=>stations.forEach(station=>rows.push(trace(g,step,station))));
  const brook=data.gauges.find(b=>b.name==='風切山溪')!;
  if(brook.volume/31557.6>rows[0]!.flow.at(-1)!*.5)throw Error('風切山溪可能截走風切河');
  const summary:(string|number)[][]=rows.map(({name,path,area,flow,fill})=>[250*step,name,...path.at(-1)!,round(area.at(-1)!),flow.at(-1)!,fill]);
  summary.push([250*step,brook.name,...brook.path.at(-1)!.map(round),round(brook.area),round(brook.volume/31557.6),'—']);
  return {rows,summary};
}

if(import.meta.main) {
  const table=['格距公尺,水系,出口X,出口Y,集水平方公里,年均立方公尺每秒,追流段最大填窪公尺'];
  for(const step of [1,2,.5]){
    const {rows,summary}=northFlows(step);
    console.table(summary);
    table.push(...summary.map(row=>row.join(',')));
    if(step===1&&process.argv.includes('--write'))
      await Bun.write(import.meta.dir+'/north-flows.json',JSON.stringify(rows)+'\n');
  }
  if(process.argv.includes('--write'))
    await Bun.write(import.meta.dir+'/../../../assets/map/height074/north-flows.csv','\ufeff'+table.join('\n')+'\n');
}
