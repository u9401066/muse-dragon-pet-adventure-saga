import { groups } from '../../content/peak-groups.ts';

// 座標單位為 250 公尺。脊線方向用來分開沿稜的短溝與往兩側伸出的支稜。
const smooth=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v);
type Belt=[number,number,number,number,number,number,number];
// 中心、長短半軸、長軸方向和支溝強度。坡腳與山系外圍逐漸收束。
const belts:Belt[]=[
  [403,1147,123,49,.82,-.57,114], [517,1041,77,32,.15,-.99,89],
  [241,586,95,49,.64,-.77,82], [389,881,96,38,.38,-.92,76],
  [959,758,84,46,.46,.89,98], [949,447,106,55,.98,.2,102],
  [885,632,98,44,.98,-.21,52], [303,416,99,48,.98,.2,154],
  [742,330,96,46,.86,.51,153], [688,363,67,39,.31,.95,104],
  [529,416,84,41,.93,.37,107], [459,464,62,20,.93,.37,67],
  [616,378,61,43,.6,.8,78], [643,426,47,34,.6,.8,42],
];
const bucket=(x:number,y:number)=>Math.floor(y/48)*64+Math.floor(x/48);
const areas=new Map<number,Belt[]>();
// 將具名高點的影響範圍分格索引，避免在坡面重複出現方格狀的起伏。
const fixed=new Map<number,[number,number][]>();
for(const {points} of groups)for(const [x,y] of points){
  for(let j=y-9;j<=y+9+48;j+=48)for(let i=x-9;i<=x+9+48;i+=48){
    const k=bucket(i,j);
    if(!fixed.has(k))fixed.set(k,[]);
    fixed.get(k)!.push([x,y]);
  }
}
for(const b of belts){
  const [x,y,l,r,u,v]=b;
  const dx=Math.ceil(Math.hypot(l*u,r*v))+1,dy=Math.ceil(Math.hypot(l*v,r*u))+1;
  for(let j=y-dy;j<y+dy+48;j+=48)for(let i=x-dx;i<x+dx+48;i+=48){
    const k=bucket(i,j);
    if(!areas.has(k))areas.set(k,[]);
    areas.get(k)!.push(b);
  }
}

export function flank(x:number,y:number){
  const local=areas.get(bucket(x,y));
  if(!local)return;
  let dx=0,dy=0;
  for(const [a,b,l,r,u,v,depth] of local){
    const s=(x-a)*u+(y-b)*v,t=(y-b)*u-(x-a)*v;
    const d=(s/l)**2+(t/r)**2;
    if(d>=1)continue;
    const side=Math.abs(t);
    // 谷頭往稜頂收窄，長短不一的支溝在山腰合流。
    const skew=s+.26*t+2.6*Math.sin(.27*t+.09*s)+1.3*Math.sin(.4*s-.21*t);
    const axis=.218*skew+.56*Math.sin(.13*s);
    const branch=Math.sin(axis)+.26*Math.sin(.46*skew+.37*t);
    const width=.13+.45*smooth(side/24);
    const trough=width/(width+branch*branch);
    const shift=depth*(b>965 ? .039 : .021)*smooth((1-d)/.64)*smooth(side/(b>965 ? 5 : 8))*Math.sign(t)*(trough-.28);
    dx-=v*shift;
    dy+=u*shift;
  }
  if(dx===0 && dy===0)return;
  // 保留山格的峰頂和低鞍，讓坡面朝支溝收束。北倉車道側由雪坡與沖積扇另行塑形。
  let w=.91;
  for(const [a,b] of fixed.get(bucket(x,y))??[])w*=smooth(((x-a)**2+(y-b)**2)/81);
  return [x+w*dx,y+w*dy] as const;
}

// 用一小段拋物線接上相鄰的兩個坡面，僅在粗格邊界附近取第三個樣點。
// 一次修整整個山肩，路旁、路面共用同一份高程。
export function blendShoulder(x:number,y:number,i:number,j:number,u:number,v:number,
    at:(i:number,j:number)=>number,z:number){
  const south=y>974&&x>288&&x<553&&y<1238;
  if(!south&&(x<423||x>607||y<449||y>621))return z;
  let w=south?smooth((x-288)/27)*smooth((553-x)/26)*smooth((y-974)/30)*smooth((1238-y)/30)
    :smooth((x-423)/26)*smooth((607-x)/30)*smooth((y-449)/30)*smooth((621-y)/30);
  if(south)for(const [cx,cy] of fixed.get(bucket(x,y))??[])w*=smooth(((x-cx)**2+(y-cy)**2)/64);
  const a=u<.5?i:i+1,b=v<.5?j:j+1;
  const wx=Math.max(0,.18-Math.abs(i+u-a))**2/.72;
  const wy=Math.max(0,.18-Math.abs(j+v-b))**2/.72;
  if(!wx&&!wy)return z;
  const dd=(n:number)=>at(a-1,n)+at(a+1,n)-2*at(a,n);
  const row=(n:number)=>(1-u)*at(i,n)+u*at(i+1,n)+wx*dd(n);
  return z+w*((1-v)*wx*dd(j)+v*wx*dd(j+1)+wy*(row(b-1)+row(b+1)-2*row(b)));
}
