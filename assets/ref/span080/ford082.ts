// 直接求出集水格下泄線和道路折線的交點。沿路前後四公里列出最大水系及其他可比支流。
// 先用 250 公尺，再用 125 公尺格。兩次結果都要看，不能把相隔數格的水搬到舊橋下。
import { drainage } from '../../map/height074/runoff.ts';
import { roads, bridges } from './plan082.ts';
import { bridges as original } from '../../../docs/roads080/bridges.json';
import { realm } from '../../../src/ui/realm.ts';
const world=realm().retreat(99);
const targets=['reed-isle','oyster','post-gate','pear-stone','stele','fourth-2','story-stone'];
for(const unit of [1,.5])drainage(unit,({parent,w,count,area})=>{
  for(const id of targets) {
    const b=bridges.find(s=>s.id===id)!,path=roads.find(s=>s.id===b.road)!.pts;
    const [x,y]=(original.find(o=>o.id===id)??b).at as [number,number],hits=[];
    let km=0;
    for(let k=1;k<path.length;k++){
      const [a,h]=path[k-1] as [number,number],[c,d]=path[k] as [number,number];
      const u=c-a,v=d-h,len=Math.hypot(u,v);
      if(Math.hypot(a-x,h-y)<16+len)
      for(let i=Math.floor(Math.min(a,c)/unit)-2;i<=Math.ceil(Math.max(a,c)/unit)+1;i++)
      for(let j=Math.floor(Math.min(h,d)/unit)-2;j<=Math.ceil(Math.max(h,d)/unit)+1;j++){
        const p=j*w+i,q=parent[p]!;
        if(q<0||q===p)continue;
        const r=(q%w-i)*unit,s=(Math.floor(q/w)-j)*unit;
        const m=(i+.5)*unit-a,n=(j+.5)*unit-h,det=u*s-v*r;
        if(!det)continue;
        const t=(m*s-n*r)/det,f=(m*v-n*u)/det;
        if(t<0||t>=1||f<0||f>=1)continue;
        const X=a+u*t,Y=h+v*t,delta=Math.hypot(X-x,Y-y)*250;
        if(delta>4000)continue;
        hits.push({km:km+t*len*.25,x:X,y:Y,delta,area:count[p]!*area,land:world.isLand(X,Y)});
      }
      km+=len*.25;
    }
    hits.sort((a,b)=>b.area-a.area);
    const best=hits[0];
    console.log(id,250*unit,b.catchmentKm2,...hits.filter(s=>s===best||s.area>=b.catchmentKm2*.2).slice(0,4).map(s=>[s.x,s.y,s.km,s.delta,s.area].map(t=>t.toFixed(3)).join('/')+(s.land?'':' 海上')));
  }
});
