import { taiwan } from '../../assets/map/height074/atlas/sheet.ts';
import { heights } from '../engine/landform/index.ts';
import { ranges, type Summit } from '../engine/landform/mountains.ts';
import { terraces } from '../engine/landform/settlements.ts';
import type { Pt, Realm } from '../engine/realm.ts';
import { kingdom } from './content.ts';

export const examples=[
  ['北倉鎮','武陵農場','高山河谷',
    '北倉鎮在山谷裡。從鎮上往西走，沿途是上坡還是下坡？在溪的兩岸各量一次高度看看。',
    '沿著七家灣溪一帶的谷地找找看。哪裡有一小塊緩坡，能讓人搭屋、種菜？再遠一點，山坡就陡起來了。'],
  ['石磨鎮','鹿野高台','河階',
    '鎮上的磨坊蓋在溪邊高一階的地方。從鎮上走到溪邊，哪一段最陡？',
    '在鹿野高台附近，找一片線很少的地方。手指滑向河谷，忽然要跨過好幾條線。河流往下切，從前的谷底就留在高處了。'],
  ['七井礦場','苗栗出磺坑','礦區丘陵',
    '七井的礦工得把礦石搬到車上。你會把車停在坡上，還是停在山腳那片緩地？',
    '出磺坑在後龍溪旁，當地採的是石油。沿著山腳找找看，哪裡容得下車道？光看等高線，能猜出地下藏著什麼嗎？'],
  ['雲上牧場','台北盆地','高原與盆地',
    '牧場在風切高原上。站在牧場，北邊的山還比你高。往西南量幾次，看看哪裡能走到比較低的地方。',
    '淡水河在關渡一帶穿過山間的缺口。從平地往西北找找看。兩地都有山圍著，平地的海拔差多少？'],
] as const;

const unit=kingdom.geo.kmPerUnit;
export const edge=128, side=edge+1;
export type Sheet={name:string;center:Pt;km:number;peaks:Summit[];reference?:number;spacing?:number};
export function overview(group:typeof ranges[number],peaks=group.peaks):Sheet{
  const x=peaks.map(p=>p.at[0]),y=peaks.map(p=>p.at[1]);
  const w=Math.max(...x)-Math.min(...x),h=Math.max(...y)-Math.min(...y);
  return {name:group.name,peaks,center:[Math.min(...x)+w/2,Math.min(...y)+h/2],
    km:Math.max(8,Math.ceil(Math.max(w,h)*unit*1.2/4)*4)};
}
export function localSheet(p:Summit,km=8):Sheet{
  return {name:p.label,center:p.at,km,peaks:[p]};
}
export function exampleSheet(i:number,tw:boolean):Sheet{
  const [name,ref]=examples[i]!;
  const at=terraces.find(t=>t.name===name)!.at;
  const [km,spacing]=([[8,50],[8,25],[8,50],[20,50]] as const)[i]!;
  return tw?{name:ref,km,center:[0,0],peaks:[],reference:i,spacing}:{name,km,center:at,peaks:[],spacing};
}
export function decode(i:number){
  const bytes=atob(taiwan[i]!);
  const values=new Float32Array(side*side);
  let h=0,k=0;
  for(let j=0;j<values.length;j++){
    const d=bytes.charCodeAt(k++);
    h=d===255?((bytes.charCodeAt(k++)*256+bytes.charCodeAt(k++))<<16)>>16:h+d-127;
    if(!Number.isFinite(h)||h< -30||h>4000)throw Error('地形資料有誤');
    values[j]=h;
  }
  if(k!==bytes.length)throw Error('地形資料長度不符');
  return values;
}
export const project=(s:Sheet,[x,y]:Pt):Pt=>[edge*(.5+(x-s.center[0])*unit/s.km),edge*(.5+(y-s.center[1])*unit/s.km)];
// 預留每幀的工作量，UI 可在切換圖幅時取消，平常行走不會執行。
export function* survey(s:Sheet,r:Realm){
  const z=s.reference===undefined?new Float32Array(side*side):decode(s.reference);
  const mask=new Uint8Array(z.length);
  const step=s.km/unit/edge;
  if(s.reference===undefined){
    const {elevation}=heights();
    for(let j=0;j<side;j++){
      const y=s.center[1]+(j-edge/2)*step;
      for(let i=0;i<side;i++){
        const x=s.center[0]+(i-edge/2)*step,k=j*side+i;
        if(r.fade(x,y))mask[k]=2;
        z[k]=elevation(x,y);
        if(!mask[k]&&(r.isLake(x,y)||z[k]===0))mask[k]=1;
      }
      yield j;
    }
  }
  let lo=Infinity,hi=-Infinity;
  for(let k=0;k<z.length;k++)if(!mask[k]){lo=Math.min(lo,z[k]!);hi=Math.max(hi,z[k]!);}
  if(!Number.isFinite(lo))throw Error('請選有陸地的圖幅');
  const steps=[5,10,20,25,50,100,200,250,500];
  const intervals=steps.filter(n=>Math.floor(hi/n)-Math.floor(lo/n)>0&&(hi-lo)/n<=48);
  const auto=s.spacing&&intervals.includes(s.spacing)?s.spacing:
    intervals.find(n=>(hi-lo)/n<=15)??intervals.at(-1)??5;
  return {s,z,mask,lo,hi,auto,intervals:intervals.length?intervals:[auto]};
}
export type SheetData=ReturnType<typeof survey> extends Generator<number,infer T,unknown>?T:never;
