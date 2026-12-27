// 從每個城鎮中心向外試淹。不把河線當出口，必須實際接觸海或湖。
import { heights } from '../../../src/engine/landform/index.ts';
import { terraces } from '../../../src/engine/landform/settlements.ts';
import { realm } from '../../../src/ui/realm.ts';
import type { Pt } from '../../../src/engine/realm.ts';

const world=realm(), {elevation}=heights();

// 每個格網都對齊該聚落中心。用最低邊界先擴張，曾越過的最高水位即最低溢流高程。
// 同一格距重用標記，避免每座城都先掃過外海或重新配一張全圖。
export function survey(step:number){
  const [w,h]=world.k.size.map(size=>Math.ceil(size/step)) as [number,number];
  const visited=new Uint16Array(w*h);
  return terraces.map(({name,at:[cx,cy]},id)=>{
    const z=elevation(cx,cy), start=Math.floor(cy/step)*w+Math.floor(cx/step);
    const points=(i:number):Pt=>[cx+(i%w-start%w)*step,cy+(Math.floor(i/w)-Math.floor(start/w))*step];
    const queue:{i:number;z:number}[]=[];
    function push(i:number,level:number){
      visited[i]=id+1;
      let pos=queue.length;
      while(pos>0){
        const parent=(pos-1)>>1;
        if(queue[parent]!.z<=level)break;
        queue[pos]=queue[parent]!;
        pos=parent;
      }
      queue[pos]={i,z:level};
    }
    function pop(){
      const first=queue[0]!,tail=queue.pop()!;
      if(queue.length){
        let pos=0;
        while(pos*2+1<queue.length){
          let child=pos*2+1;
          if(child+1<queue.length && queue[child+1]!.z<queue[child]!.z)child++;
          if(queue[child]!.z>=tail.z)break;
          queue[pos]=queue[child]!;
          pos=child;
        }
        queue[pos]=tail;
      }
      return first;
    }
    let high=z, saddle:Pt=[cx,cy];
    push(start,z);
    const dirs=[1,-1,w,-w,w+1,w-1,1-w,-w-1];
    while(queue.length){
      const cell=pop(),[x,y]=points(cell.i);
      if(cell.z>high){ high=cell.z; saddle=[x,y]; }
      const lake=world.isLake(x,y);
      if(lake || !world.isLand(x,y)) return {name,z,fill:high-z,saddle,water:lake?'湖':'海'};
      for(const d of dirs){
        const j=cell.i+d;
        if(j<0 || j>=visited.length || visited[j]===id+1 || Math.abs(j%w-cell.i%w)>1)continue;
        push(j,elevation(...points(j)));
      }
    }
    throw Error(name+'沒有連到海岸或湖岸');
  });
}

if(import.meta.main){
  const steps=[2,1,.5];
  const reports=steps.map(survey);
  console.log('城鎮中心到海或湖的最低溢流水位，單位為公尺。欄內依序為出口、需回填高差、封閉時的溢流點。');
  console.log('| 聚落 | 海拔 | '+steps.map(s=>s*world.k.geo.kmPerUnit*1000+' 公尺格').join(' | ')+' |');
  console.log('| --- | ---: | --- | --- | --- |');
  for(const [i,{name,z}] of reports[0]!.entries()){
    const results=reports.map(report=>{
      const {fill,water,saddle}=report[i]!;
      return fill>.00001 ? '封閉→'+water+' +'+fill.toFixed(3)+' ('+saddle.join(',')+')' : '通'+water+' +0';
    });
    console.log('| '+[name,z.toFixed(2),...results].join(' | ')+' |');
  }
}
