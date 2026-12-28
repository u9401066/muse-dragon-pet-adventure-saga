// 兩股水沿同一片坡平行，八方向取整有時會讓水路隔一格並排數公里才會合。
// 只在兩者本來就流到同一格、且一路相鄰時，檢查是否可以提早匯入較大的水道。
import type { FlowGrid } from './runoff.ts';
import type { Field } from '../../../src/engine/landform/index.ts';

export function joinParallel(g:FlowGrid,step:number,height:Field['elevation'],strongest:Int32Array) {
  const {w,order,parent,count,area,runoff,levels,offsets}=g;
  const min=12/area, reach=1.5/Math.sqrt(area);
  const near=(a:number,b:number)=>Math.abs(a%w-b%w)<=1 && Math.abs(Math.floor(a/w)-Math.floor(b/w))<=1;
  const dirty=new Set<number>();
  const x=(p:number)=>(p%w+.5)*step,y=(p:number)=>(Math.floor(p/w)+.5)*step;
  function downhill(a:number,b:number) {
    let z=height(x(a),y(a));
    for(let i=1;i<=32;i++){
      const t=i/32, next=height(x(a)+(x(b)-x(a))*t,y(a)+(y(b)-y(a))*t);
      if(next>z+.00001)return false;
      z=next;
    }
    return z<height(x(a),y(a));
  }
  let joins=0;
  for(let i=order.length-1;i>=0;i--){
    const p=order[i]!, down=parent[p]!;
    if(count[p]!<min||p===down)continue;
    for(const d of offsets){
      const q=p+d;
      if(!near(p,q)||q===down||parent[q]===q||runoff[q]!<=runoff[p]!||count[q]!<min)continue;
      // 不在回填的平地上改道。往鄰格的坡降至少有原方向的一半。
      if(levels[p]!<=levels[q]!||2*(levels[p]!-levels[q]!)<levels[p]!-levels[down]!)continue;
      if(parent[q]!-q!==down-p)continue;
      let a=p,b=q,n=0;
      while(a!==b && near(a,b) && parent[a]!==a && parent[b]!==b && n<128/step){
        a=parent[a]!; b=parent[b]!; n++;
        if(a===b || a===parent[b]!)break;
        if(b===parent[a]!){a=b;break;}
      }
      if(n<reach || (a!==b && a!==parent[b]!) || !downhill(p,q))continue;
      // 只轉移 p 以上的來水。兩條舊路在同一格重逢後，面積與水量不變。
      const meet=a;
      function transfer(k:number,sign:number) {
        for(;k!==meet;k=parent[k]!){
          count[k]!+=sign*count[p]!; runoff[k]!+=sign*runoff[p]!;
          dirty.add(k); dirty.add(parent[k]!);
        }
      }
      transfer(down,-1); transfer(q,1);
      parent[p]=q; joins++;
      break;
    }
  }
  for(const p of dirty){
    let best=-1;
    for(const d of offsets){
      const q=p+d;
      if(parent[q]===p && (best<0 || runoff[q]!>runoff[best]!))best=q;
    }
    strongest[p]=best;
  }
  return joins;
}
