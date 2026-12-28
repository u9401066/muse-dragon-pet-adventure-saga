import type { Pt } from '../realm.ts';


// 海角獨立於內陸路塔。旗臺立在岬頂東南側，俯看近礁。
export const headland:Pt=[1048,1297];
const ease=(x:number)=>x<=0?0:x>=1?1:x*x*(3-2*x);
const bell=(t:number)=>Math.max(0,1-t*t)**2;
type Section=[number,number,number,number]; // 沿稜距離、橫向偏移、稜高、半寬
function ridge(u:number,v:number,path:Section[]){
  if(u<path[0]![0])return 0;
  for(let i=1;i<path.length;i++){
    const [a,b,h,w]=path[i-1]!,[c,d,k,r]=path[i]!;
    if(u>c)continue;
    const t=ease((u-a)/(c-a)), offset=v-b-(d-b)*t;
    const gully=Math.sin(.26*u+.09*offset)+.48*Math.sin(.58*u-.12*offset);
    const width=(w+(r-w)*t)*(1+.085*gully*ease(Math.abs(offset)/8));
    return (h+(k-h)*t)*bell(offset/width);
  }
  return 0;
}

// 舊河原南側的海岸低山。主稜往東北東延伸，海岬支稜和舊河原間留一道鞍部。
const main:Section[]=[[969,1241,0,9],[998,1237,110,17],[1016,1231,310,21],
  [1027,1231,225,18],[1043,1224,647,23],[1054,1219,350,18],[1063,1220,425,18],
  [1079,1215,187,14],[1098,1226,0,8]];
const east:Section[]=[[1221,1044,0,10],[1237,1053,205,13],[1252,1059,118,13],
  [1264,1062,154,12],[1289,1072,0,8]];
// 以岬頂為起點，沿山肩往西北量。末段進入舊河原前降回原坡。
const arm:Section[]=[[-16,0,0,12],[0,0,421,12],[6,0,375,13],[16,0,339,13],[36,2,250,15],
  [56,0,294,16],[70,-2,233,15],[82,0,253,18],[110,0,0,10]];

/** 用實際岸線控制海崖。只索引這段岸，遠離海角不做距離運算。 */
export function promontory(coast:Pt[]){
  const segments=coast.flatMap(([x,y],i)=>{
    const [a,b]=coast[(i+1)%coast.length]!;
    if(Math.max(x,a)<935||Math.max(y,b)<1170)return [];
    const dx=a-x,dy=b-y;
    return [{x,y,dx,dy,sq:dx*dx+dy*dy||1}];
  });
  return (x:number,y:number,base:number)=>{
    base=lowland(x,y,base);
    if(x<944||x>1100||y<1190||y>1320)return base;
    const dx=headland[0]-x,dy=headland[1]-y;
    const u=.8*dx+.6*dy,v=.8*dy-.6*dx;
    const spur=ridge(u,v,arm);
    const summit=ridge(x,y,main), wing=ridge(y,x,east);
    // 東側支稜被短溪切穿。谷底往東緩降，兩側的山肩往溪口收低。
    const stream=1249+.23*(x-1044)+Math.sin(.29*x);
    const notch=ease(Math.abs(y-stream)/9);
    const hill=Math.hypot(summit,wing*notch);
    // 山麓沖積扇往海側展寬，讓支溝之間的緩坡也能往溪口排水。
    const front=1238+.49*(x-988)+2*Math.sin(.13*x);
    const radius=Math.hypot((x-1025)/64,(y-front)/36);
    const fan=(183-1.2*(x-1000)+.75*Math.hypot(y-stream,2)+1.2*Math.sin(.11*x))*ease((1-radius)/.4);
    if(!hill&&Math.max(fan,spur)<=base)return base;
    let dist=2.3**2;
    for(const s of segments){
      const a=x-s.x,b=y-s.y;
      if(Math.abs(a)>6||Math.abs(b)>6)continue;
      const t=Math.min(1,Math.max(0,(a*s.dx+b*s.dy)/s.sq));
      dist=Math.min(dist,(a-t*s.dx)**2+(b-t*s.dy)**2);
    }
    const apron=Math.max(base,fan), slope=base+hill;
    const foot=Math.max(apron,slope)+Math.min(1,hill/16)*Math.max(0,16-Math.abs(apron-slope))**2/64;
    const head=base+Math.max(foot-base,spur-base)*ease(Math.sqrt(dist)/2.3);
    const crown=ease((2-Math.hypot(dx,dy))/1.5);
    return head+(421-head)*crown;
  };
}

// 舊河原東南的低地延續到旗臺北方的海灣。原本海岸前有一條約 25 公尺高的砂脊，
// 會把路塔大道旁的淺窪地封住。沿低地留一道緩降的洩水槽，接到原有海岸坡。
// 只削低，兩側以半公尺寬的高差圓順接回原坡，不移道路、不強制指定排水終點。
function lowland(x:number,y:number,z:number) {
  // 西南側支谷經過原有的沿路見聞，往東與主槽相接。先讓水有自然出口，維持見聞的位置。
  if(x>966 && x<1009 && y>1136 && y<1184) {
    const v=x-991.5, slope=y-1164.5+.11*v+.022*v*v;
    const branch=z-(21.84-.105*v+.13*slope*slope);
    if(branch>-.5)z-=(branch>=.5?branch:(branch+.5)**2/2)*ease((x-966)/10)*ease((1009-x)/6)*ease((12-Math.abs(slope))/4);
  }
  if(x<=975 || x>=1084 || y<1120 || y>1214) return z;
  const u=x-995;
  const axis=1156+.52*u+1.6*Math.sin(u/7);
  const d=y-axis;
  const bed=22.15-.085*u+.071*d*d;
  const cut=z-bed;
  if(cut<=-.5) return z;
  const depth=cut>=.5 ? cut : (cut+.5)**2/2;
  return z-depth*ease((x-975)/11)*ease((1084-x)/8)*ease((18-Math.abs(d))/6);
}
