import { bands } from './valleys.ts';
// 西段各山脊由峰頂經岩肩、鞍部接向鄰峰，朝兩側河谷下降。
// 座標間隔 250 公尺，高程單位為公尺。
type Crest=[number,number,number];
const ridges:Crest[][]=[
  [[405,435,4738],[409,427,4610],[422,414,4330],[427,411,4520],[437,398,4860],
    [444,394,5100],[453,384,5560],[465,375,6150],[475,379,5865],[484,377,6010],
    [490,382,5720],[501,387,5260],[515,397,4550],[524,398,4610],[538,409,3920],
    [548,407,4150],[558,416,4310],[575,425,4931]],
  [[405,435,4738],[390,431,4430],[377,417,3720],[355,419,3340],[341,409,3010],[316,415,3130],[292,410,3362]],
  [[465,375,6150],[457,362,5870],[450,355,5920],[444,342,5160],[429,334,4470],
    [425,318,3870],[415,305,3240],[406,300,2670]],
  [[484,377,6010],[491,370,5580],[495,357,5040],[490,343,4290],[493,332,3740],[489,316,3260]],
  [[575,425,4931],[570,415,4620],[554,407,4200],[542,391,3400],[530,382,2940],[516,370,2500]],
];
const lines=ridges.flatMap(path=>path.slice(1).map(([u,v,k],i)=>{
  const [x,y,h]=path[i]!,dx=u-x,dy=v-y;
  return {x,y,h,dx,dy,dz:k-h,n:dx*dx+dy*dy,lo:Math.min(x,u)-34,hi:Math.max(x,u)+34,
    top:Math.min(y,v)-34,bottom:Math.max(y,v)+34};
}));
const smooth=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v);
export function divide(x:number,y:number,z:number) {
  if(x<255 || x>612 || y<265 || y>470)return z;
  let ridge=0;
  for(const a of lines){
    if(x<a.lo || x>a.hi || y<a.top || y>a.bottom)continue;
    const u=x-a.x,v=y-a.y,t=Math.min(1,Math.max(0,(u*a.dx+v*a.dy)/a.n));
    const d=Math.hypot(u-a.dx*t,v-a.dy*t);
    if(d>34)continue;
    const drop=d*d/(d+1.1)*(102+16*Math.sin(x*.23-y*.12)+11*Math.cos(y*.37+x*.08));
    const high=a.h+a.dz*t-drop;
    ridge=Math.max(ridge,high*smooth((34-d)/12));
  }
  return Math.max(ridge,z);
}

// 谷底往西北降至北倉，西側是舊徑翻過的稜肩。車道依原座標走東岸窄臺地。
export function gorge(x:number,y:number,z:number){
  if(x<560 || x>668 || y<335 || y>465)return z;
  const t=.6*(x-587)+.8*(y-337),s=.8*(x-587)-.6*(y-337);
  if(s>=1 || s<=-33 || t<=10 || t>=115)return z;
  const center=-5.5+.9*Math.sin(t/8)+1.4*smooth((t-62)/14)-3.2*smooth((t-88)/17);
  const wall=smooth((-s-5)/6)*smooth((33+s)/13);
  const spur=425+smooth((-s-9)/9)*(22*Math.sin(t/5+s/4)-15*Math.cos(s/3));
  const shoulder=spur*wall*smooth((t-54)/27)*smooth((114-t)/36);
  // 上游谷頭分段收窄。谷底位置保留，東岸抵達車道前收坡，西岸較寬。
  const width=s<center ? 4.1+1.1*Math.sin(t/5)+.45*Math.cos(t/2.9)+smooth((t-87)/14)*1.6
    : (-center-.65)*(.85+.14*Math.sin(t/5-.8));
  const d=Math.abs(s-center), depth=smooth((t-10)/47)*smooth((115-t)/27);
  const bed=1150+2.3*t;
  const head=smooth((t-85)/20);
  const cut=smooth((width-d)/(width-.35))*depth;
  // 谷頭兩側有落差較小的支溝，越過分水稜前逐漸收尾。
  const outlet=62*smooth((t-90)/17)*smooth((115-t)/8)
    *smooth((3-Math.abs(s-center+2.8*head))/3)*smooth((center-s)/3);
  z-=outlet;
  return z+shoulder-Math.max(0,z+shoulder-bed)*cut;
}

// 稜線兩側分頭出水。谷線按弧長遞降，下游若遇更低的原地面就順勢接回。
const westFork=bands(14,1,false,0,true), coastFork=bands(15,1,false,0,true), eastFork=bands(18,1,false,0,true);
westFork.add([[355,405],[344,400],[322,381],[316,368],[292,349],[264,347]], t=>2290-1500*t);
coastFork.add([[295,465],[283,460],[275,448],[251,433],[225,429]], t=>2140-1380*t);
eastFork.add([[725,355],[723,371],[709,384],[713,399],[705,409],[684,415]], t=>2820-960*t);
const spurs=bands(10,.75,false,0,true);
spurs.add([[340,415],[330,426],[315,437],[300,457]],t=>2650-370*t);
spurs.add([[565,265],[554,265],[542,259],[528,261],[520,267]],t=>1308-360*t);
spurs.add([[355,485],[347,476],[328,462],[303,461]],t=>2525-243*t);
spurs.add([[522,413],[518,423],[508,430],[493,441]],t=>2792-290*t);
spurs.add([[565,475],[578,473],[594,475]],t=>1283-17*t);
export function gullies(x:number,y:number,z:number){
  if(y<240 || y>500)return z;
  if(x>287 && x<608)z=Math.min(z,spurs.carve(x,y,z));
  if(x<375 && x>200)return Math.min(z,westFork.carve(x,y,z),coastFork.carve(x,y,z));
  if(x>660 && x<745)return Math.min(z,eastFork.carve(x,y,z));
  return z;
}
