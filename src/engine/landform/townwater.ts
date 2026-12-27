import geography from '../../content/maps/kingdom-shape.json';
import type { Pt, Shape } from '../realm.ts';
import { watercourses } from './wind.ts';
import { bands, greyBed } from './valleys.ts';

// 河床控制點依序記錄投影座標與公尺數。用王城河的真實河心收尾，末端接回原河床。
type Level=[number,number,number];
const {rivers}=watercourses(geography as unknown as Shape);
const crown=rivers[2]!, grey=rivers[1]!;
function mouth(x:number,y:number,z:number):Level {
  const d=([a,b]:Pt)=>(x-a)**2+(y-b)**2;
  return [...crown.reduce((best,p)=>d(p)<d(best)?p:best),z];
}

// 磨坊的上、下游沿用石磨鎮河階的泉溝。過水車後繞過山腳再向東。
const mill:Level[]=[];
for(let a=-18;a<=10;a+=2){
  const b=-6.5+1.1*Math.sin(a/6);
  mill.push([575-(a+2*b)/Math.sqrt(5),632+(2*a-b)/Math.sqrt(5),446-1.7*a]);
}
mill.push([574,650,409],[580,661,375],[582,671,337],[576,684,290],[569,692,259],
  [570,701,237],[579,710,224],[590,715,211],[599,725,202],[612,734,193],
  [623,746,182],[637,751,179],[650,749,178],[668,751,176.5],mouth(681,757,173.5));

// 岔路旅店西南側的窪地。南溪順著南嶺以北的緩坡，從長明城南面繞出。
const south:Level[]=[[424,783,184],[435,784,181],[447,786,179],[455,792,177],
  [468,798,175],[477,807,171],[481,824,167],[502,846,161],[507,858,154],
  [522,866,148],[538,881,141],[557,896,136],[576,900,132],[592,908,128],
  [610,922,122],[624,936,115],[639,944,99],[649,938,62],mouth(659,942,54)];

// 灰河北支流從主河的河心分出，經過灰渡東側的碼頭，再從河口灣出海。
const fork=grey.find(([x,y])=>x>=995 && y>1050)!;
const estuary:Level[]=[[...fork,7.18],[1000,1043,6.8],[1005,1031,6.3],
  [1002.8,1020,6],[1003,1010,5.8],[1011,1004,5],[1023,987,3.6],[1035,989,2.4],
  [1051,999,1.4],[1060,1000,.7],[1069,1002,0]];
// 北海谷東支流穿過北口，南側鞍部留作王城河分水嶺。
const northGate=valley([[675,407,1677],[668,409,1676],[661,408.75,1674],
  [652.6,412.6,1660],[646.6,411.6,1622]],6,.8);
function watershed(x:number,y:number,z:number){
  if(y<399 || y>428 || x<640 || x>690)return z;
  const rise=20*Math.max(0,1-((x-683)**2+(y-420.5)**2)/49)**2;
  // 谷口落在原來下降的北海谷側坡，逐漸收束侵蝕深度，避免谷尾多出橫切斷面。
  const t=Math.max(0,Math.min(1,(x-647)/5.6));
  return z+rise+(northGate.cut(x,y,z+rise)-z-rise)*t*t*(3-2*t);
}

// 哨站西側流入灰河，石磨鎮西南的平原溪匯入石磨溪。
const east=valley([[755.5,820.5,152.6],[768.5,826.5,151.6],[779.5,835.5,150.5],
  [792.5,847.5,149.5],[808.5,853.5,148.5],[824.5,864.5,147.4],[831,869,146.9]],7,.8);
const west=valley([[519.5,688.5,235.4],[535.5,695.5,234.1],[551.5,703.5,232.7],
  [567.5,710.5,231.5],[573,708,231]],7,.8);
// 東橋上游改從南側出水，老河床留在橋下。
const bend=valley([[829,1055,52.5],[840,1072,45],[852,1090,33],[866,1106,18],[878,1116,11.15]],7,.8);
// 港邊溪往東繞過街面，在碼頭下游出海。
const quay:Level[]=[[584,1078,34],[588,1088,24],[594,1096,12],[597,1104,6],[599,1111,2.5],[599.5,1119,0]];

// 轉角對座標和高程一起切角，保留溪源、河口；窄平底讓格心略偏離時也排得出去。
function valley(pins:Level[],width:number,shelf=1) {
  const field=bands(width,shelf,false,0,.005);
  let line=pins;
  for(let k=0;k<2;k++){
    const next=[line[0]!];
    for(let i=1;i<line.length;i++){
      const [x,y,z]=line[i-1]!, [u,v,w]=line[i]!;
      for(const t of [.25,.75]) next.push([x+t*(u-x),y+t*(v-y),z+t*(w-z)]);
    }
    line=[...next,line.at(-1)!];
  }
  const distances=[0];
  for(let i=1;i<line.length;i++){
    const [x,y]=line[i]!,[u,v]=line[i-1]!;
    distances.push(distances[i-1]!+Math.hypot(u-x,v-y));
  }
  const path=line.map(([x,y]):Pt=>[x,y]);
  field.add(path,t=>{
    const d=t*distances.at(-1)!;
    const i=distances.findIndex(s=>s>=d-.000001);
    return line[i]![2];
  });
  const xs=path.map(p=>p[0]),ys=path.map(p=>p[1]);
  const left=Math.min(...xs)-width, right=Math.max(...xs)+width;
  const top=Math.min(...ys)-width, bottom=Math.max(...ys)+width;
  return {path,cut:(x:number,y:number,z:number)=>
    x<left || x>right || y<top || y>bottom ? z : Math.min(z,field.carve(x,y,z))};
}
const wheel=valley(mill,8), inn=valley(south,10), bay=valley(estuary,6,.5), port=valley(quay,34,0);

// 北岸先整片降成緩坡河階，再刻出河道。西北側收坡，留下較高的避難地。
const plain=bands(41,16,false,.22), floor=bands(9,6.1);
plain.add(bay.path,t=>20-12*t);
floor.add(grey,greyBed);
function greyPlain(x:number,y:number,z:number){
  if(x<950 || x>1112 || y<944 || y>1095) return z;
  const shelf=plain.carve(x,y,z);
  const low=bay.cut(x,y,shelf);
  return Math.min(z,Math.max(low,floor.carve(x,y,0)));
}

// 先以水文圖標示。現有路線通過的交點留待逐處決定淺灘、涵洞或小橋。
export const townStreams=[
  {name:'石磨溪',path:wheel.path},{name:'南溪',path:inn.path},{name:'灰渡河口灣',path:bay.path},
];

export function townwater(x:number,y:number,z:number) {
  if(y<430)return watershed(x,y,z);
  // 東橋故道上口的天然堤沿舊岸斜伸，普通漲水先留在現河槽。
  if(x>874 && x<886 && y>1057 && y<1064){
    const u=x-879.75,v=y-1060.5;
    z+=3.6*Math.max(0,1-((u+.35*v)/1.9)**2-((v-.35*u)/3.5)**2)**2;
  }
  z=east.cut(x,y,west.cut(x,y,bend.cut(x,y,z)));
  return wheel.cut(x,y,inn.cut(x,y,greyPlain(x,y,port.cut(x,y,z))));
}
