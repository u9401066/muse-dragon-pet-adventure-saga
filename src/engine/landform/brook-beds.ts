import { watercourses, wind } from './wind.ts';
import { outletPath } from './outlet.ts';
import type { Shape } from '../realm.ts';
import { brooks } from './brooks.ts';
import { bands } from './valleys.ts';

type Height = (x:number,y:number)=>number;

// 保留沿線的高低起伏與八個匯流點，只在兩岸之間刻淺槽。溪口收坡，不能挖到主河床下。
export function brookBeds(plain:Height,shape:Shape):Height {
  // 最後一段會貼著主河平行流。進入主河的沖積地後逐漸減少下切，保留原淺灘。
  const margins=bands(14.5,1.8);
  // 灰河與故道交會時兩條河床相距約一公里，先收窄支流的下切範圍。
  const old=bands(4.2,.4);
  old.add(shape.oldRiver,()=>0);
  old.add(wind(shape.oldRiver,6,.8,[]),()=>0);
  for(const path of [...watercourses(shape).rivers,outletPath])margins.add(path,()=>0);
  // 每格上升 4.3 公尺。畫面上的兩岸離溪心約 0.32 至 0.44 格，向外再漸接原坡。
  const field=bands(3,.55,false,4.3,.01);
  for(const {path} of brooks){
    const heights=path.map(p=>plain(...p)), mouth=heights.at(-1)!;
    const arc=[0];
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1]!, [x,y]=path[i]!;
      arc.push(arc[i-1]!+Math.hypot(x-a,y-b));
    }
    // 山腰的溪段沿橫坡較低的一側下切，避免水從低岸漫出去。
    const bed=path.map(([x,y],i)=>{
      const [a,b]=path[i-1]??path[i]!, [u,v]=path[i+1]??path[i]!;
      const scale=1.1/Math.hypot(u-a,v-b), dx=(b-v)*scale,dy=(u-a)*scale;
      const h=heights[i]!;
      const low=Math.min(plain(x+dx,y+dy),plain(x-dx,y-dy));
      return Math.max(h-.55*(h-mouth),Math.min(h-3.2,low-2.8));
    });
    // 上游先遇深槽時，下一段至少保留原落差的 45%，避免產生逆坡。
    for(let i=1;i<bed.length;i++){
      bed[i]=Math.min(bed[i]!,bed[i-1]!-.45*(heights[i-1]!-heights[i]!));
    }
    field.add(path,t=>bed[arc.findIndex(s=>s>=t*arc.at(-1)!-1e-6)]!);
  }
  return (x,y)=>{
    const z=plain(x,y);
    const cut=z-field.carve(x,y,z);
    return cut>0 ? z-cut*margins.carve(x,y,1)*old.carve(x,y,1) : z;
  };
}
