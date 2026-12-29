// 使用與實景相同的路網和 Survey.sow，保留地磚、路面、城牆和見聞牌的淨空規則。只讀原圖尺寸，不載入瀏覽器或啟動動畫。
import { strict as assert } from 'node:assert';
import { readFileSync, writeFileSync } from 'node:fs';
import { dimensions } from '../../../../scripts/webp.ts';
import { SCALE } from '../../../../src/engine/realm.ts';
import { habitatAt } from '../../../../src/engine/landform/ecology.ts';
import { roadFile } from '../../../../src/ui/road/art.ts';
import { LAND_ART } from '../../../../src/ui/world/land-art.ts';
import { animalArt } from '../../../../src/ui/world/fauna.ts';
import { Survey, wayside } from '../../../../src/ui/world/survey.ts';
import { travelMarks, roadTraces } from '../../../../src/ui/realm.ts';
import { TILE, type Growth } from '../../../../src/ui/world/land.ts';
import { roads } from '../../../../docs/roads080/routes.json';
import { animals as names } from '../../../../src/ui/nature/sightings.ts';
import { preview } from '../preview.ts';

const world = preview();
const art = Object.fromEntries(LAND_ART.map(key=>{
  const [width,height]=dimensions(readFileSync(roadFile(key)))!;
  return [key,{width,height,naturalWidth:width,naturalHeight:height}];
}));
// 僅供 Bun 離線定位。Ground 建構時先配置兩張空畫布，實際繪圖由 Chromium 接手。
const survey=(()=>{
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'document');
  if(!descriptor)Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({})}});
  try{return new Survey(world,world.faded,art as unknown as import('../../../../src/ui/world/land.ts').Art,0)}
  finally{if(!descriptor)Reflect.deleteProperty(globalThis,'document')}
})();
const fixtures=[...survey.fixtures,...wayside(travelMarks(world,roadTraces,()=>''))];
const {floor,hypot,min,max,ceil}=Math;
const blocks=new Map<string,Growth[]>();
const range=176; // 390 像素寬、等倍、置中，留出身體的半寬。
function tile(i:number,j:number){
  const id=i+'/'+j;
  let row=blocks.get(id);
  if(!row){
    row=survey.sow(id,fixtures).filter(g=>animalArt[g.key]);
    for(const a of row)assert(names[a.key as keyof typeof names] && floor(a.x/TILE)===i && floor(a.y/TILE)===j);
    blocks.set(id,row);
  }
  return row;
}

const table=['路段,里程公里,圖鍵,名稱,方位,離路心像素,生態區,地圖x,地圖y'];
const all=new Set<Growth>(), types=new Set<string>();
let empty=0;
for(const road of roads.filter(r=>r.openKey!=='NEVER' && r.level!=='水路')) {
  const hits=new Map<Growth,{at:number,gap:number,side:string}>();
  let length=0;
  for(let k=1;k<road.pts.length;k++) {
    const p=road.pts[k-1]!,q=road.pts[k]!;
    const x=p[0]!*SCALE, y=p[1]!*SCALE, dx=q[0]!*SCALE-x, dy=q[1]!*SCALE-y;
    const size=hypot(dx,dy);
    if(!size)continue;
    // 長折線按半磚切搜尋區，再投影回原始路段，一隻動物在同一條路只列最近一次。
    const n=ceil(size/(TILE/2));
    for(let m=0;m<n;m++){
      const ax=x+dx*m/n,ay=y+dy*m/n,bx=x+dx*(m+1)/n,by=y+dy*(m+1)/n;
      for(let i=floor((min(ax,bx)-range)/TILE);i<=floor((max(ax,bx)+range)/TILE);i++)
        for(let j=floor((min(ay,by)-range)/TILE);j<=floor((max(ay,by)+range)/TILE);j++)
          for(const g of tile(i,j)){
            const u=g.x-x,v=g.y-y;
            const ratio=max(0,min(1,(u*dx+v*dy)/(size*size)));
            const gap=hypot(u-ratio*dx,v-ratio*dy);
            if(gap>range || gap>=(hits.get(g)?.gap??Infinity))continue;
            hits.set(g,{at:(length+ratio*size)/SCALE*.25,gap,side:dx*v-dy*u<0?'左側':'右側'});
          }
    }
    length+=size;
  }
  if(!hits.size)empty++;
  for(const [g,{at,gap,side}] of [...hits].sort((a,b)=>a[1].at-b[1].at)) {
    const x=g.x/SCALE,y=g.y/SCALE;
    all.add(g);types.add(g.key);
    table.push([road.id,at.toFixed(4),g.key,names[g.key as keyof typeof names],side,gap.toFixed(1),habitatAt(world,x,y).name,
      x.toFixed(5),y.toFixed(5)].join(','));
  }
}
const file=import.meta.dir+'/visitors.csv',csv='\uFEFF'+table.join('\n')+'\n';
assert(all.size && types.size);
if(process.argv.includes('--write'))writeFileSync(file,csv);
else assert(csv===readFileSync(file,'utf8'),'沿途動物位置改變，請確認後再用 --write 重製巡檢表');
console.log('地磚',blocks.size,'動物落點',all.size,'圖鍵',types.size,'逐路紀錄',table.length-1,'無近距落點的路段',empty);
