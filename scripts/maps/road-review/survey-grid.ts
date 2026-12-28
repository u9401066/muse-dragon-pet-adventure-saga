// 一次輸出 250 公尺格給離線選線、陰影底圖與剖面查核，暫存檔不進遊戲。
import { world,z } from '../../../assets/map/roads074/audit/routes.ts';
import { drainage, table, tributaryTable } from '../../../assets/map/height074/runoff.ts';
import { traceGrid } from '../../../assets/map/height074/network.ts';
import { courses } from '../../../src/engine/landform/hydrograph.ts';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import { mkdirSync,writeFileSync } from 'node:fs';
const dir=process.argv[2];
if(!dir) throw Error('請指定暫存目錄');
mkdirSync(dir,{recursive:true});
const data=drainage(1,g=>{
  const h=new Float32Array(g.levels.length),cost=new Float32Array(h.length);
  for(let i=0;i<h.length;i++){
    const x=i%g.w+.5,y=Math.floor(i/g.w)+.5;
    if(!world.isLand(x,y)){h[i]=-2;continue;}
    if(world.isLake(x,y)){h[i]=-1;continue;}
    const a=z(x,y);
    h[i]=a;
    const fill=g.levels[i]!/10-a;
    cost[i]=Math.min(80,Math.max(0,fill-.1)*10)+Math.min(4,g.runoff[i]!/31557.6*.3);
  }
  writeFileSync(dir+'/z',h);
  writeFileSync(dir+'/cost',cost);
  writeFileSync(dir+'/levels',g.levels);
  const trace=traceGrid(g);
  writeFileSync(dir+'/rivers.json',JSON.stringify([...courses(world),...brooks.map(b=>b.path)]));
  console.log('河線數',trace.rows.length);
  if(process.argv.includes('--write'))writeFileSync('src/engine/landform/drainage.json',JSON.stringify(trace.rows)+'\n');
});
if(process.argv.includes('--write'))writeFileSync('src/engine/landform/reaches.ts',table(data.stations)+tributaryTable(data));
