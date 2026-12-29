import { paceOf, SCALE as S, type Realm } from '../../../src/engine/realm.ts';
import { TownPaths,type Gate } from '../../../src/engine/walls.ts';
import type { Guard,XY } from './rules.ts';

// 把站位接回真實路面。局部方格每步 12 px，包含中點，再用遊戲的牆與步進雙向驗證。
export function approach(realm:Realm,walls:[Gate,number][],guards:Guard[],blocked:(p:XY)=>boolean) {
  const path=new TownPaths(realm);
  for(const [gate,dx] of walls)path.add(gate,dx);
  const solid=guards.filter(g=>g.kind==='既有地物'||g.kind==='住民');
  const {abs,hypot}=Math;
  function reaches([x,y]:XY,[u,v]:XY){
    const k=paceOf(realm.ground(x/S,y/S));
    if(!k)return false;
    const p=path.step(x/S,y/S,(u-x)/S/k,(v-y)/S/k);
    return hypot(p.x*S-u,p.y*S-v)<1e-5;
  }
  return function find(start:XY,[cx,cy]:XY,w:number,d:number){
    const queue:XY[]=[start],prior=[-1],seen=new Set([start.map(Math.round).join('/')]);
    function valid(p:XY){
      const [x,y]=p;
      return !(abs(x-cx)<w/2+12&&abs(y-cy)<d/2+12)&&!blocked(p)
        &&!solid.some(g=>hypot(x-g.at[0],y-g.at[1])<g.radius+10);
    }
    if(!valid(start))return [];
    for(let i=0;i<queue.length&&i<16000;i++){
      const pos=queue[i]!,[x,y]=pos;
      if(realm.verge(x/S,y/S)<-.12){
        const walk:XY[]=[];
        for(let j=i;j>=0;j=prior[j]!)walk.push(queue[j]!);
        return walk;
      }
      for(const [dx,dy] of [[12,0],[-12,0],[0,12],[0,-12]] as const){
        const p:XY=[x+dx,y+dy],key=[Math.round(p[0]),Math.round(p[1])].join('/');
        if(seen.has(key)||hypot(p[0]-start[0],p[1]-start[1])>720)continue;
        const half:XY=[x+dx/2,y+dy/2];
        if(!valid(p)||!valid(half)||!reaches(pos,half)||!reaches(half,p)||!reaches(p,half)||!reaches(half,pos))continue;
        seen.add(key);prior.push(i);queue.push(p);
      }
    }
    return [];
  };
}
