import {drainage} from '../../map/height074/runoff.ts';
import {bridges,culverts} from '../../../docs/roads080/bridges.json';
import type {Pt} from '../../../src/engine/realm.ts';
/** 只在製表時用 125 公尺格複算局部水路。首、末段向外延伸至多 24 格。 */
export function measure(){
let result:{pts:Pt[],a:number,meters:number,index:number}[]=[];
drainage(.5,g=>{
const {w,parent,count,area}=g;const xy=(p:number):Pt=>[(p%w+.5)/2,(Math.floor(p/w)+.5)/2];
const out=[];
for (let {at,catchmentKm2:t} of [...bridges,...culverts]){
 const [x,y]=at as [number,number];
 let best=Infinity,k=0, meters=0;
 for(let j=Math.floor(2*y)-8;j<=2*y+8;j++)for(let i=Math.floor(2*x)-8;i<=2*x+8;i++){
  const p=j*w+i,q=parent[p]!;if(p===q||q<0)continue;
  const [a,b]=xy(p),[c,d]=xy(q),u=c-a,v=d-b;
  const f=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)));
  const dist=Math.hypot(a+f*u-x,b+f*v-y);const score=dist+Math.abs(Math.log((count[p]!*area+1)/(t+1)))*.45;
  if(score<best){k=p;best=score;meters=dist*250}
 }
 const pts=[],a=count[k]!*area;
 const next=(p:number)=>{let best=0,k=-1;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){let r=p+j*w+i;if(r!==p&&parent[r]===p&&count[r]!>best){best=count[r]!;k=r}}return k}
 for(let p=k;p>=0&&pts.length<24;p=next(p))pts.unshift(xy(p));
 for(let p=k;p>=0&&parent[p]!==p&&parent[p]!>=0&&pts.length<48;){p=parent[p]!;pts.push(xy(p))}
 out.push({pts,a,meters,index:pts.findIndex(r=>r.join()===xy(k).join())});
}
result=out;
})
return result;
}
