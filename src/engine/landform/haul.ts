import type { Pt } from '../realm.ts';

// 與 north.ts 雪槽、divide.ts 深谷共用局部軸。沿山肩往東南為 t，偏東北為 s。
// 控制點保留每一個故事彎的位置。細部轉彎半徑、挖開的山壁與邊坡待施工圖再定。
const town:Pt=[587,337], cellar:Pt=[655,440];
const shoulder=(t:number,s:number):Pt=>[587+.6*t+.8*s,337+.8*t-.6*s];

export const snowRoad:Pt[]=[
  town,
  shoulder(5,7.8), shoulder(13,0),
  shoulder(16,17.5), shoulder(35.5,9.5), // 三、四彎的落石宜出自開路鑿出的岩壁，粗地形沒有天然危崖。
  shoulder(39,11.5), shoulder(43,1),
  shoulder(49,11.5), shoulder(54,2),
  shoulder(60.5,11.75), shoulder(60.5,3), shoulder(61.7,10.5), // 九、十一彎與四彎都朝北或西北。
  shoulder(71,.4), // 十二彎空石頭，留在雪槽前。
  shoulder(86,1.6), // 428 年雪崩坡腳。對應 north.smoke.ts 的 pass(1.6)。
  shoulder(105,1), shoulder(113,-4), cellar,
];


// 沿實測折線等分，保留雪槽與十二個彎。相鄰落腳點間隔最多一格。
function sample(knots:readonly Pt[]):Pt[]{
  const out:Pt[]=[knots[0]!];
  for(let i=1;i<knots.length;i++){
    const [u,v]=knots[i-1]!, [x,y]=knots[i]!, n=Math.ceil(Math.hypot(x-u,y-v));
    for(let j=1;j<=n;j++)out.push([u+(x-u)*j/n,v+(y-v)*j/n]);
  }
  return out;
}
export function grainRoad(base:Pt[]):Pt[]{
  const east=base.findIndex(p=>p[1]<790);
  const junction=base.findIndex(p=>p[1]<656);
  const before=base.findIndex(p=>Math.hypot(p[0]-cellar[0],p[1]-cellar[1])<1.1);
  const after=base.findIndex(p=>p[1]<town[1]-1);
  if(east<0||junction<=east||before<=junction||after<=before)return base;
  // 沿用原城門繞角和山腳聯絡道入口，東門外跨小溝，再沿溪畔河階北行。
  const terrace=sample([base[east]!,[613,782],[610,774],[610,761],[613,753],
    [608,743],[592,725],[581,718],[576,713],[575,706],[578,693],[582,674],base[junction]!]);
  return [...base.slice(0,east),...terrace,...base.slice(junction+1,before),
    ...sample([...snowRoad].reverse()),...base.slice(after)];
}
export function lakeside(base:Pt[]):Pt[]{
  const start=base.findIndex(([x,y])=>x>292&&y<1096);
  if(start<0)return base;
  return [...base.slice(0,start),...sample([base[start]!,[303,1092],[310,1091.62],[313,1091.04],[318,1089],[322,1082],base.at(-1)!])];
}

// 東橋北面靠舊河原西岸辨向。從原線緩緩彎出，在遺址之前接回，不移動橋頭。
export function westBank(base:Pt[]):Pt[]{
  const road=base.map(([x,y]):Pt=>{
    if(y<=1057||y>=1077||x<870||x>885)return [x,y];
    return [x-1.85*Math.sin(Math.PI*(y-1057)/20)**2,y];
  });
  // 從牛磨糖坊沿北岸走到窄口，再沿南岸回月牙荒地。兩端保留原有的小站與痕跡。
  const start=road.findIndex(([x,y])=>x>910&&y>=1131),end=road.findIndex(([x,y])=>x>947&&y>=1189);
  if(start<0||end<=start)return road;
  const bend=sample([road[start]!,[918,1134],[924,1135],[940,1134],[962,1127],[982,1123],
    [995,1124],[1001,1127],[1005,1133],[1006,1140],[1002,1149],[994,1158],
    [979,1172],[965,1181],[956,1185],road[end]!]);
  return [...road.slice(0,start),...bend,...road.slice(end+1)];
}
