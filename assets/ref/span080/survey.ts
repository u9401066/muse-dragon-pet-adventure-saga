/** 離線製表。只輸出畫面使用的量測值，原始任務點與存檔位置不變。 */
import {readFileSync, writeFileSync} from 'node:fs';
import {Lines, HALF, SCALE as S, type Pt} from '../../../src/engine/realm.ts';
import {world} from '../../map/roads074/audit/routes.ts';
import {courses,courseNames} from '../../../src/engine/landform/hydrograph.ts';
import {brooks} from '../../../src/engine/landform/brooks.ts';
import {tributaries} from '../../../src/engine/landform/tributaries.ts';
import {roads} from '../../../docs/roads080/routes.json';
import {bridges,culverts} from '../../../docs/roads080/bridges.json';
import {measure} from './runoff.ts';

const grid:ReturnType<typeof measure>=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):measure();
const water=[...courses(world).map((path,i)=>({name:courseNames[i]!,half:HALF.river,path})),...brooks,...tributaries];
const {round,sin,cos,hypot,atan2,abs,max,min,PI}=Math;
const path=(p:number[][])=>p as [number,number][];
const fixed=(x:number)=>round(x*1000)/1000;
const pts=(r:typeof roads[number])=>new Lines([path(r.pts)]);
const table=[['編號','道路','指定水名','畫法','橫向路心差公尺','水位依據','現有河線或格網差公尺','局部流向角','原表河寬公尺','畫面水寬px','橋面長px','路面寬px','中心線最大偏差px','說明']];
const records=[...bridges,...culverts].map((b,j)=>{
 const di=j-bridges.length, row=bridges[j], id=row?.id??'drain-'+String(di+1).padStart(2,'0');
 const [x,y]=b.at as [number,number],r=roads.find(t=>t.id===b.road)!;
 const axis=pts(r),p=axis.near(x,y,1);
 if(!p)throw Error(id+' 離路超過一格');
 // 路口石橋接前一段的終點。渡船只畫在跨灰渡河口灣的水段，往渡頭的陸段另處理。
 const previous=id==='story-stone'?pts(roads.find(t=>t.id==='village-bridge')!):null;
 const near=(x:number,y:number)=>{const a=axis.near(x,y,4),z=previous?.near(x,y,4);return z&&(!a||z.d<a.d)?z:a!};
 const endpoint=(d:number)=>near(x+cos(p.angle)*d,y+sin(p.angle)*d).at;
 const L=endpoint(-1),R=endpoint(1);
 const dir=atan2(R[1]-L[1],R[0]-L[0]);
 const angle=atan2(sin(dir)*Math.sign(cos(dir)),abs(cos(dir)));
 const lane=r.level==='大道'?79:r.level==='小徑'?48:63;
 const type=row?.type??'涵洞';
 const kind=di>=0?'drain':type.includes('斷橋')?'broken':id==='grey-rope'?'ferry':type.startsWith('踏石')?'ford':
  type.includes('石墩')?'causeway':type.includes('石')||type.includes('拱')?'stone':type.includes('多墩')?'pile':'wood';
 const run=grid[j]!,branch=water.find(q=>q.name===b.river);
 const bank=branch&&new Lines([branch.path]).near(x,y,15);
 const main=branch&&bank&&bank.d<.22?branch:undefined;
 const story=['stele','pear-stone','story-stone'].includes(id);
 const a=run.pts[max(0,run.index-3)]!,c=run.pts[min(run.pts.length-1,run.index+4)]!;
 let flow=main?bank!.angle:atan2(c[1]-a[1],c[0]-a[0]);
 if(!main){
   const corner=atan2(sin(flow-angle),cos(flow-angle));
   const cross=story?PI/2:row?.angleDeg?row.angleDeg*PI/180:max(PI*40/180,Math.asin(abs(sin(corner))));
   flow=angle+(sin(corner)<0?-1:1)*(cos(corner)<0?PI-cross:cross);
 }
 const width=main?round(main.half*S*2):round(di>=0?8+b.widthM*1.45:story?b.widthM*3.7:16+1.38*b.widthM);
 const skew=max(.32,abs(sin(flow-angle)));
 const beam=kind==='ferry'?round(width/skew+94):round(max(lane*1.28,(width+abs(cos(flow-angle))*lane*.82)/skew+42));
 // 局部溝床沿格網流向取樣。穿路段保持一條直溝，上下游逐步接回坡向。
 const bend:number[]=[];
 if(!main){
   for(const sign of [-1,1]){
    const q=run.pts[min(run.pts.length-1,max(0,run.index+sign*12))]!;
    const along=((q[0]-x)*cos(flow)+(q[1]-y)*sin(flow))*sign;
    bend.push(story?sign*18:round(max(-78,min(78,((q[1]-y)*cos(flow)-(q[0]-x)*sin(flow))*S*6/max(6,along)))));
   }
 }
 let off=0;
 for(let d=-beam/2;d<=beam/2;d+=2)off=max(off,S*near(x+d*cos(angle)/S,y+d*sin(angle)/S).d);
 const offsets=Array.from({length:9},(_,i)=>{
   const d=(i-4)*beam/(8*S),[u,v]=near(x+d*cos(angle),y+d*sin(angle)).at;
   return round(((v-y)*cos(angle)-(u-x)*sin(angle))*S);
 });
 const note=id==='story-stone'?'離第二村溪約 2.37 公里，僅補局部石床，待確認水名':id==='stele'?'以引道接原標記，補局部護城溝':id==='pear-stone'?'只補關前排水溝':kind==='ferry'?'兩岸各留渡頭，非道路':kind==='broken'?'殘墩與路心錯開，走踏石':!main&&run.meters>=125?'偏差超一格網，僅作景觀示意，須複核':'';
 table.push([id,b.road,b.river,type,fixed(p.d*250),main?'遊戲河線':story?'故事局部水景':'125 公尺分水格網',story&& !bank?'':fixed(bank?.d!=null?bank.d*250:run.meters),round(flow*180/PI),b.widthM,width,beam,lane,fixed(off),note].map(String));
 return {id,road:b.road,at:b.at,kind,lane,width,beam,angle:fixed(angle),...(off>2&&di<0?{offsets}:{}),flow:fixed(flow),...(bend.length?{bend}:{}),...(di>=0?{drain:di}:{})};
});
const dest=import.meta.dir;
writeFileSync(dest+'/survey.csv','\ufeff'+table.map(r=>r.join(',')).join('\n')+'\n');
writeFileSync(dest+'/../../map/span080/sheet.ts',`// 由 assets/ref/span080/survey.ts 重建。at 沿用原定座標，方向為弧度，其餘長度為世界像素。
export interface Reach {
  id:string; road:string; at:readonly [number,number];
  kind:'drain'|'broken'|'ferry'|'ford'|'causeway'|'stone'|'pile'|'wood';
  lane:number; width:number; beam:number; angle:number; flow:number;
  offsets?:readonly number[]; bend?:readonly [number,number]; drain?:number;
}
export const reaches:readonly Reach[] = [
${records.map(r=>'  '+JSON.stringify(r)+',').join('\n')}
];
`);
console.log('製表',records.length,'處');
