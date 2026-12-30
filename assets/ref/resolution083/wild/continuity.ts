/** 離線巡地。每條車道和小徑穿過取樣格線時，在法線兩側各走半個世界像素。
 * 舊選格與現行內插讀取同一批格心，量到的是取樣方式的差距，不是顏色或幀率。 */
import { realm } from '../../../../src/ui/realm.ts';
import { SCALE } from '../../../../src/engine/realm.ts';
import { habitatAt, habitats } from '../../../../src/engine/landform/ecology.ts';
import { groundCover } from '../../../../src/ui/world/vegetation.ts';
import { TILE } from '../../../../src/ui/world/land.ts';
import { coverGrid } from '../../../map/road051/cover-grid.ts';

const world=realm().retreat(4), step=TILE/8;
const paths=[...world.roads.lines,...world.trails.lines];
const diff=(a:number[],b:number[])=>Math.max(...a.map((v,k)=>Math.abs(v-b[k]!)));
const cell=(x:number)=>Math.floor(x/step)*step+step/2;
function check(term:'first'|'winter'|'second'|'summer'){
  // 逐列驗收，離開鏡頭的取樣可丟棄。取樣本身直接呼叫遊戲的函式。
  const cover=(x:number,y:number)=>groundCover(world,x/SCALE,y/SCALE,term);
  const cache=new Map<number,ReturnType<typeof coverGrid>>();
  const render=(x:number,y:number)=>{
    const i=Math.floor(x/TILE),j=Math.floor(y/TILE),key=i+65536*j;
    let grid=cache.get(key);
    if(!grid){
      if(cache.size>=128)cache.clear();
      cache.set(key,grid=coverGrid(i*TILE,j*TILE,TILE,cover));
    }
    return grid.at;
  };
  let n=0,old=0,now=0,old5=0,now5=0,seams=0,gap=0;
  const point=(x:number,y:number,dx:number,dy:number)=>{
    const before=render(x-dx,y-dy), after=render(x+dx,y+dy);
    const a=diff(before(cell(x-dx),cell(y-dy)),after(cell(x+dx),cell(y+dy)));
    const b=diff(before(x-dx,y-dy),after(x+dx,y+dy));
    n++;old=Math.max(old,a);now=Math.max(now,b);
    if(a>.05)old5++;
    if(b>.05)now5++;
    if(before!==after){
      seams++;
      for(const d of [-132,-2,0,2,132]){
        const u=x+dx*d,v=y+dy*d;
        gap=Math.max(gap,diff(before(u,v),after(u,v)));
      }
    }
  };
  for(const path of paths)for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1]!,[u,v]=path[i]!;
    for(const horizontal of [true,false]){
      const [p,q]=horizontal?[x,u] as const:[y,v] as const;
      const low=Math.min(p,q)*SCALE,high=Math.max(p,q)*SCALE;
      for(let k=Math.ceil(low/step)*step;k<high;k+=step){
        const t=(k/SCALE-p)/(q-p);
        if(horizontal)point(k,(y+(v-y)*t)*SCALE,.5,0);
        else point((x+(u-x)*t)*SCALE,k,0,.5);
      }
    }
  }
  console.log({term,n,old,now,old5,now5,seams,gap});
  if(!n || !seams || !(gap<1e-10) || !(now<.016))throw Error('地磚交界或取樣落差異常');
}
for(const term of ['first','winter','second','summer'] as const)check(term);

// 四季逐區抽查。不只沿路，離島、河岸、終年積雪區和海面也要取到。
const kinds=new Map<string,number>(), [w,h]=world.k.size;
let error=0,count=0;
for(let y=2;y<h;y+=4)for(let x=2;x<w;x+=4){
  const id=habitatAt(world,x,y).id;
  kinds.set(id,(kinds.get(id)??0)+1);
  for(const term of ['first','winter','second','summer'] as const) {
    const tones=groundCover(world,x,y,term);
    error=Math.max(error,Math.abs(1-tones.reduce((a,b)=>a+b,0)),-Math.min(...tones));
    count++;
  }
}
console.log({paths:paths.length,kinds:Object.fromEntries(kinds),count,error});
if(kinds.size!==Object.keys(habitats).length || !(error<1e-8))throw Error('遺漏棲地或地色比例失衡');
