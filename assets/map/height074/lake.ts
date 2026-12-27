import { realm } from '../../../src/ui/realm.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { lakeLevel } from '../../../src/engine/landform/valleys.ts';
import { drainage } from './runoff.ts';

/** 從鏡湖往八方試淹。第一個接觸海面的水位就是地表最低溢流高程。只供離線審查。 */
export function spill(step=1) {
  const r=realm(), {elevation}=heights(), w=r.k.size[0]/step, h=r.k.size[1]/step;
  const visited=new Uint8Array(w*h), queue:number[][]=[];
  const x=(p:number)=>(p%w+.5)*step, y=(p:number)=>(Math.floor(p/w)+.5)*step;
  const start=Math.floor(1045/step)*w+Math.floor(285/step);
  if(!r.isLake(x(start),y(start))) throw Error('起點不在鏡湖內');
  const base=lakeLevel*10;
  visited[start]=1;
  queue[base]=[start];
  const offsets=[1,-1,-w,w,w+1,w-1,1-w,-w-1];
  for(let z=base;z<queue.length;z++) {
    const bucket=queue[z];
    if(!bucket) continue;
    for(const p of bucket) {
      if(!r.isLand(x(p),y(p))) return {level:z/10,sea:[x(p),y(p)]};
      for(const d of offsets) {
        const q=p+d;
        if(visited[q]!==0 || Math.abs(q%w-p%w)>1) continue;
        visited[q]=1;
        const next=Math.max(z,Math.round(elevation(x(q),y(q))*10));
        (queue[next]??=[]).push(q);
      }
    }
  }
  throw Error('沒有找到海岸');
}

if(import.meta.main) {
  const data=drainage(), branch=data.stations[3]!.at(-1)![3];
  const inflow=branch+data.lakeWater+data.lakeRain;
  console.log('最低溢流水位與海岸樣點',spill(2),spill(),spill(.5));
  console.log('分流、湖岸集水、湖面降水、合計（千立方公尺／年）',branch,data.lakeWater,data.lakeRain,inflow);
  for(const evaporation of [600,800,1000]) {
    const balance=inflow-data.lakeArea*evaporation;
    console.log('年蒸發量（毫米）、定水位所需出流（立方公尺／秒）',evaporation,balance/31557.6);
  }
}
