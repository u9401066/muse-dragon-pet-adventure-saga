import { sixSites } from './six-sites.ts';
// 獨立的離線抽驗。把南鞍再削低十公尺，與正常的分水結果對照。
import { heights } from '../../../src/engine/landform/index.ts';
import { realm } from '../../../src/ui/realm.ts';
import { drainage, type FlowGrid } from './runoff.ts';
const h=heights().elevation;

export function creases(tail:number) {
  let n=0,sharp=0;
  for(let axis=0;axis<2;axis++)for(let i=tail;i<(axis?1680:1200);i+=10){
    for(let j=1;j<(axis?1200:1680);j++){
      const z=axis?h(j,i):h(i,j);
      if(!z)continue;
      const a=axis?h(j,i-.1):h(i-.1,j),b=axis?h(j,i+.1):h(i+.1,j);
      if(!a||!b)continue;
      n++;
      if(Math.abs(a+b-2*z)>25*.05) sharp++;
    }
  }
  return {n,sharp,percent:sharp*100/n};
}

export function checkDrainage(grid:FlowGrid,step:number) {
  const {w,parent,runoff,levels}=grid;
  const at=(x:number,y:number)=>Math.floor(y/step)*w+Math.floor(x/step);
  const xy=(p:number):[number,number]=>[(p%w+.5)*step,(Math.floor(p/w)+.5)*step];
  let p=at(684,415);
  for(let i=0;p!==parent[p];i++){
    if(i>=parent.length)throw Error('分水格網形成循環');
    p=parent[p]!;
  }
  function peak(x:number,y:number,r:number) {
    let flow=0;
    for(let j=y-r;j<=y+r;j+=step)for(let i=x-r;i<=x+r;i+=step){
      const k=at(i,j),[a,b]=xy(k);
      if(Math.hypot(a-x,b-y)<=r) flow=Math.max(flow,runoff[k]!/31557.6);
    }
    return flow;
  }
  const fill=[3,9,11].map(i=>{
    let d=0;
    const path=realm().roads.lines[i]!;
    for(let m=1;m<path.length;m++){
      const [x,y]=path[m-1]!,[a,b]=path[m]!,n=Math.ceil(4*Math.hypot(a-x,b-y));
      for(let l=0;l<=n;l++){
        const k=at(x+(a-x)*l/n,y+(b-y)*l/n);
        d=Math.max(d,levels[k]!-Math.round(10*h(...xy(k))));
      }
    }
    return d/10;
  });
  return {sea:xy(p),bridge:peak(880,1078,6),port:peak(590,1105,2),fill};
}

if(import.meta.main){
  for(const tail of [5,2]){
    const result=creases(tail);
    console.log('格線',tail,result);
    if(result.percent>=.2)throw Error('底格接縫過陡');
  }
  for(const step of [1,.5])for(const drop of [0,10]){
    drainage(step,g=>{
      const result=checkDrainage(g,step);
      if (!drop) console.log("六區追流",sixSites(g,step));
      console.log('格距',250*step,'削低',drop,result);
      if(result.sea[1]>=200 || result.bridge>=3 || result.port>=1 || result.fill.some(d=>d>0))
        throw Error('水文驗收未通過');
    },drop);
  }
}
