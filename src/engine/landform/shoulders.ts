// 塑形的控制點固定在原始稜肩，不能用重測後的峰頂反過來移動地形。
const anchors:[number,number][]=[
  [465,375],[484,377],[450,355],[524,398],[475,294],[575,425],[405,435],
  [341,375],[292,410],[265,475],[355,515],[245,595],
  [685,295],[588,225],[655,395],[579,395],[626,409],[669,420],[560,300],[575,525],
  [805,365],[705,423],[762,327],
  [913,475],[895,465],[1041,470],[1005,425],[935,425],
  [956,659],[819,575],[1027,555],[935,615],[765,635],[765,690],
  [965,765],[945,885],[887,965],[880,992],[1034,1065],[1037,1028],
  [140,905],[235,905],[311,825],[195,755],
  [600,800],[535,755],[695,848],
  [385,875],[286,1041],[348,1066],
  [425,1135],[525,1025],[485,1095],[465,1105],[385,1165],[315,1195],
  [799,1118],[848,1154],[806,1172],
  [985,1245],[675,1045],
  [645,1510],[685,1485],[542.181,1411.34],[125,1295],[785,1425],[425,1457],
];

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
for(const [x,y] of anchors){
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
