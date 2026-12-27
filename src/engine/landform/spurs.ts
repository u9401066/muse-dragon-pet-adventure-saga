import type { Pt } from '../realm.ts';

/** 每個節點依序記下投影座標、相對高度和山麓半寬（王國單位）。 */
type Crest=[...Pt,number,number];
export const spurs:Crest[][]=[
  // 銀脊西支沿墨水河西岸南下，折向西南海岸，在紙坊的北側收尾。
  [[305,485,0,48],[285,555,460,50],[245,595,725,54],[205,615,530,45],[165,665,245,35],[140,705,0,28]],
  // 鏡湖北側低山。西側是下湖的水道，東麓留給走燭市的商隊。
  [[455,795,0,25],[415,845,475,35],[385,875,795,44],[375,925,560,35],[340,965,260,30],[335,985,0,24]],
  // 風切東支。山勢往東南降到舊河原，坡腳留在原有河道外。
  [[935,645,0,45],[935,715,510,49],[965,765,935,55],[985,805,685,49],[1035,845,305,38],[1045,865,0,25]]
];

/** 按山脊弧段內插，僅在建立高程格網時求值。 */
export function foothills(x:number,y:number){
  let rise=0;
  for(const chain of spurs) for(let i=1;i<chain.length;i++){
    const [a,b,h,r]=chain[i-1]!,[u,v,k,s]=chain[i]!;
    const dx=u-a,dy=v-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
    const dist=((x-a-dx*t)**2+(y-b-dy*t)**2)/(r+(s-r)*t)**2;
    if(dist<1)rise=Math.max(rise,(h+(k-h)*t)*(1-dist)**2);
  }
  return rise;
}

/** 圖上的三角點。印刷位置和觸控讀值必須對應同一個高程樣點。 */
export const benchmarks = [[465,375],[425,1135],[245,595],[385,875],[965,765]] as const;
