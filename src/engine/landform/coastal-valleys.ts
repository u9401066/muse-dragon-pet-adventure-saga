// 沿銀脊、星塔高原、西海岸的集水坡刻出短谷。保留主峰、高原腹地和入海口。
// 控制點從谷頭往海走，第三欄為試挖深度（公尺），谷寬以王國格為單位。
type Node = [number, number, number];
type Valley = { width: number; guide: Node[] };
const north: Valley[] = [
  { width: 13, guide: [[376,334,0],[360,327,124],[350,323,246],[335,316,340],[329,310,325],[318,307,260],[308,297,190],[304,289,0]] },
  { width: 8, guide: [[363,302,0],[352,308,95],[340,308,162],[332,312,236],[329,310,225]] },
  { width: 9, guide: [[337,343,0],[328,334,135],[314,329,212],[307,321,218],[292,314,150],[287,307,0]] },
  { width: 7, guide: [[325,313,0],[315,315,97],[307,321,180]] },
  { width: 11, guide: [[391,312,0],[381,302,91],[372,297,162],[368,286,182],[357,275,80],[354,266,0]] },
];
const stars: Valley[] = [
  { width: 12, guide: [[907,416,0],[895,405,70],[891,390,178],[895,376,241],[892,362,218],[897,348,162],[893,318,60],[892,312,0]] },
  { width: 8, guide: [[871,402,0],[879,387,70],[889,381,152],[895,376,200]] },
  { width: 10, guide: [[944,413,0],[933,401,69],[934,388,114],[925,376,167],[928,365,165],[927,348,70],[926,343,0]] },
  { width: 7, guide: [[908,392,0],[916,382,80],[925,376,140]] },
  { width: 10, guide: [[963,405,0],[970,392,82],[967,385,130],[970,374,170],[966,366,151],[970,348,0]] },
  { width: 7, guide: [[946,391,0],[952,383,60],[961,381,85],[970,374,143]] },
];
const west: Valley[] = [
  { width: 10, guide: [[179,711,0],[171,712,11],[157,717,19],[145,714,26],[137,716,32],[131,730,41],[123,740,48],[114,755,58],[102,762,47],[97,764,0]] },
  { width: 7, guide: [[144,692,0],[141,705,9],[137,716,22]] },
  { width: 8, guide: [[176,754,0],[160,744,13],[149,737,19],[143,739,23],[134,748,31],[119,758,35],[105,765,30],[99,768,0]] },
  { width: 6, guide: [[151,765,0],[139,755,16],[134,748,28]] },
];

// 灰河故道東側的河階有短溝下切，溝底接回舊河床的東岸。北面的堤與東橋不動。
const terrace: Valley[] = [
  { width: 8, guide: [[922,1180,0],[917,1176,7],[911,1174,14],[905,1169,20],[898,1168,28],[887,1164,27]] },
  { width: 5, guide: [[909,1155,0],[904,1154,4],[899,1153,9],[895,1151,13],[885,1147,12]] },
  { width: 6, guide: [[858,1153,0],[865,1147,9],[870,1136,16],[875,1133,10],[883,1131,0]] },
];
// 墨水河西岸兩條支流之間的低支稜。止於沖積地前，兩條溪口各自接回幹流。
const spur: Valley[] = [
  { width: 5, guide: [[310,581,0],[321,593,12],[336,605,25],[342,615,24],[354,623,22],[360,632,12],[366,635,0]] },
];

// 兩次切角後沿折線內插。匯合處只取較深一谷，海邊按原高程收束。
function rounded({ width, guide }: Valley) {
  for (let pass=0; pass<2; pass++) {
    const next: Node[] = [guide[0]!];
    for (let i=1; i<guide.length; i++) {
      const [x,y,z] = guide[i-1]!, [u,v,w] = guide[i]!;
      for (const t of [.25,.75]) next.push([x+t*(u-x),y+t*(v-y),z+t*(w-z)]);
    }
    next.push(guide[guide.length-1]!);
    guide=next;
  }
  const xs=guide.map(p=>p[0]),ys=guide.map(p=>p[1]);
  return {width,guide,left:Math.min(...xs)-width,right:Math.max(...xs)+width,
    top:Math.min(...ys)-width,bottom:Math.max(...ys)+width};
}
const regions = [north,stars,west,terrace,spur].map(list=>list.map(rounded));
export function coastalRelief(x:number,y:number,z:number) {
  if (z<=0) return z;
  const valleys = x>270 && x<410 && y>250 && y<360 ? regions[0]
    : x>850 && x<990 && y>290 && y<435 ? regions[1]
    : x>80 && x<210 && y>680 && y<785 ? regions[2]
    : x>845 && x<935 && y>1115 && y<1195 ? regions[3]
    : x>300 && x<375 && y>570 && y<645 ? regions[4] : undefined;
  if (!valleys) return z;
  let cut=0;
  for (const {width,guide,left,right,top,bottom} of valleys) {
    if (x<left || x>right || y<top || y>bottom) continue;
    for (let i=1; i<guide.length; i++) {
      const [a,b,p]=guide[i-1]!, [u,v,q]=guide[i]!;
      if (Math.max(p,q)<=cut) continue;
      const dx=u-a, dy=v-b;
      const t=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
      const d=((x-a-dx*t)**2+(y-b-dy*t)**2)/(width*width);
      if (d<1) cut=Math.max(cut,(p+t*(q-p))*(1-d)**3);
    }
  }
  if (!cut) return z;
  if (valleys===regions[4]) return z+cut;
  return z-cut*z/Math.hypot(z,cut*2);
}
