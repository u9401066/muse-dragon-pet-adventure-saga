/** 離線製表。通行與畫面使用同一份地圖格折線，原始任務點與存檔位置不變。 */
import {readFileSync, writeFileSync} from 'node:fs';
import {Lines, HALF, SCALE as S, type Pt} from '../../../src/engine/realm.ts';
import {world, z, distance} from '../../map/roads074/audit/routes.ts';
import {courses,courseNames} from '../../../src/engine/landform/hydrograph.ts';
import {outletHalf} from '../../../src/engine/landform/outlet.ts';
import {brooks} from '../../../src/engine/landform/brooks.ts';
import {tributaries} from '../../../src/engine/landform/tributaries.ts';
import {inCreek} from '../../../src/engine/landform/streams.ts';
import {roads, bridges, culverts, forks, stations} from './plan082.ts';
import {measure} from './runoff.ts';

const grid:ReturnType<typeof measure>=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):measure();
const water=[...courses(world).map((path,i)=>({name:courseNames[i]!,half:i===4?outletHalf:HALF.river,path})),...brooks,...tributaries];
const {round,sin,cos,atan2,abs,max,min,PI}=Math;
const pt=(p:number[])=>p as [number,number];
const fixed=(x:number)=>round(x*1000)/1000;
const paths=new Map(roads.map(r=>[r.id,new Lines([r.pts.map(pt)])]));
const table=[['編號','道路','指定水名','畫法','橫向路心差公尺','水位依據','現有河線或格網差公尺','局部流向角','原表河寬公尺','畫面水寬px','橋面長px','路面寬px','中心線最大偏差px','說明','做法','水面','溝代號','半寬格','溝首高程公尺','橋心高程公尺','溝尾高程公尺']];
const methods={span:'橋',broken:'斷橋與踏石',ferry:'渡口',ford:'踏石',culvert:'涵洞',slab:'路肩石板'};
// 只有 build=span 需再選橋材，沿用各座原有的石拱、木樁或長橋。決不解析可改寫的說明文字。
const spans={
  causeway:'bay-mouth study tea rain bell pear-gate ferry',
  stone:'arch twelfth small-06 small-08 small-09 small-10 small-12 small-13 small-14 rice-husk stele story-stone second-arch pear-stone',
  pile:'gale-span reed confluence paper reed-isle ridge-ford grain-cart upper-royal west-fork valley-east banyan post-gate store-south harbor-east oyster harbor-north long-bend',
  wood:'south-inn fourth-4 persimmon wheel coal-brook fourth-2 fourth-1 fourth-3',
};
const material=new Map(Object.entries(spans).flatMap(([kind,ids])=>ids.split(' ').map(id=>[id,kind] as const)));
const notes:Record<string,string>={
  'story-stone':'第二村溪在北方約 2.37 公里。橋下只鋪一小段乾石床，無水面碰撞',
  'stele':'護城溝通過橋下，北端避讓往石磨鎮的路',
  'pear-stone':'關前排水溝，兩側各四格，北端坡頂留礫石',
  'fourth-2':'順斜坡落水，路邊留短溝',
  'small-09':'溝尾接墨水河近岸',
  'north-brook':'溝尾接王城河近岸',
  'small-12':'與 small-13 共溝，兩座橋共用中線與半寬',
  'small-13':'與 small-12 共溝，兩座橋共用中線與半寬',
  'post-gate':'試鋪於分水格網和道路交會處',
  'oyster':'試鋪於分水格網和道路交會處，溝尾接海岸',
  'banyan':'西側欄杆留出口。故事支路從橋面經短棧道接回地面，通行須留出支路寬度',
};
const records=[...bridges,...culverts].flatMap((b,j)=>{
  const di=j-bridges.length, row=bridges[j], id=row?.id??'drain-'+String(di+1).padStart(2,'0');
  const {build,water:source}=b;
  if(build==='none'||id==='reed-isle')return [];
  const at=pt(b.at),[x,y]=at,r=roads.find(t=>t.id===b.road)!;
  const axis=paths.get(r.id)!,p=axis.near(x,y,1);
  if(!p)throw Error(id+' 離路超過一格');
  const previous=id==='story-stone'?paths.get('village-bridge'):null;
  const near=(x:number,y:number)=>{const a=axis.near(x,y,4),z=previous?.near(x,y,4);return z&&(!a||z.d<a.d)?z:a!};
  const endpoint=(d:number)=>near(x+cos(p.angle)*d,y+sin(p.angle)*d).at;
  const L=endpoint(-1),R=endpoint(1);
  const dir=atan2(R[1]-L[1],R[0]-L[0]);
  const angle=atan2(sin(dir)*Math.sign(cos(dir)),abs(cos(dir)));
  const lane=r.level==='大道'?79:r.level==='小徑'?48:63;
  const kind=build==='span'?material.get(id):build==='culvert'?'drain':build;
  if(!kind)throw Error(id+' 缺少橋材');
  const run=grid[j]!,branch=water.find(q=>q.name===b.river);
  if(run.at.join()!==at.join())throw Error(id+' 分水格網與路位版本不符');
  const bank=branch&&new Lines([branch.path]).near(x,y,15);
  const main=source==='game'?branch:undefined;
  if(source==='game'&&(!main||!bank||bank.d>main.half))throw Error(id+' 指定河線未過橋心');
  const ditch=id==='stele'||id==='pear-stone';
  const a=run.pts[max(0,run.index-3)]!,c=run.pts[min(run.pts.length-1,run.index+4)]!;
  let flow=main?bank!.angle:atan2(c[1]-a[1],c[0]-a[0]);
  if(!main){
    const corner=atan2(sin(flow-angle),cos(flow-angle));
    const cross=row?.angleDeg?row.angleDeg*PI/180:max(PI*40/180,Math.asin(abs(sin(corner))));
    flow=angle+(sin(corner)<0?-1:1)*(cos(corner)<0?PI-cross:cross);
    if(id==='stele')flow=-PI/2+.08;
    if(id==='pear-stone')flow=PI/2;
    if(id==='story-stone')flow=angle-PI/2;
    if(id==='small-12'||id==='small-13')flow=PI*.75;
    if(id==='post-gate'||id==='oyster'){
      const a=run.pts[run.index]!,c=run.pts[run.index+1]!;
      flow=atan2(c[1]-a[1],c[0]-a[0]);
    }
  }
  const width=main?round(main.half*S*2):source!=='gully'?0:round(di>=0?8+b.widthM*1.45:ditch?b.widthM*3.7:16+1.38*b.widthM);
  const skew=max(.32,abs(sin(flow-angle)));
  const shoulder=build==='culvert'||build==='slab';
  const beam=shoulder?0:build==='ferry'?round(width/skew+94):round(max(lane*1.28,(width+abs(cos(flow-angle))*lane*.82)/skew+42));
  let off=0;
  for(let d=-beam/2;d<=beam/2;d+=2)off=max(off,S*near(x+d*cos(angle)/S,y+d*sin(angle)/S).d);
  const offsets=Array.from({length:9},(_,i)=>{
    const d=(i-4)*beam/(8*S),[u,v]=near(x+d*cos(angle),y+d*sin(angle)).at;
    return round(((v-y)*cos(angle)-(u-x)*sin(angle))*S);
  });
  const note=notes[id]??(build==='ferry'?'兩岸各留渡頭':build==='broken'?'殘墩與路心錯開，走踏石':'');
  const gully=source==='gully'?(id==='small-13'?'small-12':id):undefined;
  const basis=main?'遊戲河線':ditch?'人工溝':gully?'125 公尺分水格網':id==='story-stone'?'乾石床':'無水';
  table.push([id,b.road,b.river,methods[build],fixed(p.d*250),basis,bank?fixed(bank.d*250):gully&&!ditch?fixed(run.meters):'',round(flow*180/PI),b.widthM,width,beam,lane,fixed(off),note,build,source,gully??''].map(String));
  return [{id,road:b.road,at,build,water:source,kind,lane,width,beam,angle:fixed(angle),...(off>2&&!shoulder?{offsets}:{}),flow:fixed(flow),...(gully?{gully}:{}),...(shoulder?{drain:di}:{}),run}];
});

type Site=typeof records[number];
const obstacles=[
  ...roads.filter(r=>r.level!=='水路').map(r=>({id:r.id,line:paths.get(r.id)!,half:r.level==='小徑'?HALF.trail:HALF.road})),
  ...forks.map(f=>({id:f.id,line:new Lines([[pt(f.mouth),pt(f.at)]]),half:HALF.trail})),
];
const stops=[...world.stops.map(t=>({at:t.at,r:2.8})),...[...stations,...forks].map(t=>({at:pt(t.at),r:1.5}))];
const wet=([x,y]:Pt)=>!world.dryGround(x,y)||inCreek(x,y);

// 過橋處順溪軸，離開路肩才漸接回分水格網。每 1/8 格查道路、城鎮、站點與真河岸。
// 顯示與通行共用取樣結果，兩座相鄰的橋只延長最外側的兩段。
function arm(b:Site, sign:number) {
  const {id,at:[x,y],run,flow}=b, half=b.width/(2*S);
  const artificial=id==='stele'||id==='pear-stone';
  const maxRun=artificial||id==='fourth-2'||b.drain!==undefined?4:id==='twelfth'?7.25:6.5;
  // 上游讓開山腳運糧道的構樹牌，青竹筏前已有一段溪水。大彎下游在故事桌前收岸。
  const limit=id==='west-fork'&&sign<0?3.125:id==='small-09'&&sign<0?3.875:id==='long-bend'&&sign>0?5:maxRun;
  const others=obstacles.filter(o=>o.id!==b.road);
  const q=run.pts[min(run.pts.length-1,max(0,run.index+sign*12))]!;
  const along=((q[0]-x)*cos(flow)+(q[1]-y)*sin(flow))*sign;
  const bend=artificial?0:max(-1.55,min(1.55,((q[1]-y)*cos(flow)-(q[0]-x)*sin(flow))*maxRun/max(maxRun,along)));
  const seed=round(x*29+y*39);
  const points:Pt[]=[];
  let mouth=false;
  for(let n=1;n<=limit*8;n++){
    const d=n/8, u=d*sign;
    const s=max(0,(d-1.4)/(maxRun-1.4));
    const v=bend*s*s+(artificial?0:min(1,s*3)*(.14*sin(seed+1.36*u)+.047*sin(seed+3.8*u)));
    const p:Pt=[fixed(x+u*cos(flow)-v*sin(flow)),fixed(y+u*sin(flow)+v*cos(flow))];
    if(wet(p)){
      let a=points.at(-1)??b.at,c=p;
      for(let i=0;i<10;i++){
        const mid:Pt=[(a[0]+c[0])/2,(a[1]+c[1])/2];
        if(wet(mid))c=mid;else a=mid;
      }
      points.push([fixed(a[0]),fixed(a[1])]);mouth=true;break;
    }
    if(stops.some(t=>distance(t.at,p)<t.r+half))break;
    if(others.some(o=>!(id==='banyan'&&o.id==='w3-village-with-two-stories'&&d<3)&&o.line.near(...p,o.half+half+.16)))break;
    points.push(p);
  }
  if(!points.length)throw Error(id+' 溝身被遮住');
  return {path:points.filter((p,i)=>i%3===2||i===points.length-1),mouth};
}
const gullies=records.filter(b=>b.gully===b.id).map(b=>{
  const upstream=b.id==='small-12'?records.find(p=>p.id==='small-13')!:b;
  const left=arm(upstream,-1),right=arm(b,1);
  const sites=upstream===b?[b.id]:[upstream.id,b.id];
  const path=[...left.path.reverse(),...(upstream===b?[]:[upstream.at]),b.at,...right.path];
  return {id:b.id,sites,path,half:b.width/(2*S),...(right.mouth?{mouth:true}:{})};
});
for(const [i,b] of records.entries()){
  const line=gullies.find(g=>g.id===b.gully);
  const height=(p:Pt)=>String(fixed(z(...p)));
  table[i+1]!.push(line?String(line.half):'',line?height(line.path[0]!):'',height(b.at),line?height(line.path.at(-1)!):'');
}
const dest=import.meta.dir;
writeFileSync(dest+'/survey.csv','\ufeff'+table.map(r=>r.join(',')).join('\n')+'\n');
writeFileSync(dest+'/../../map/span080/sheet.ts',`// 由 assets/ref/span080/survey.ts 重建。at 沿用原定座標，方向為弧度，橋面與路寬為世界像素。
export interface Reach {
  id:string; road:string; at:readonly [number,number];
  build:'span'|'broken'|'ferry'|'ford'|'culvert'|'slab'; water:'game'|'gully'|'';
  kind:'drain'|'slab'|'broken'|'ferry'|'ford'|'causeway'|'stone'|'pile'|'wood';
  lane:number; width:number; beam:number; angle:number; flow:number;
  offsets?:readonly number[]; drain?:number; gully?:string;
}
export const reaches:readonly Reach[] = [
${records.map(({run,...r})=>'  '+JSON.stringify(r)+',').join('\n')}
];
// path 與 half 同為地圖格，交給 Lines.near 可直接使用。sites 列出要讓橋面／踏石通行的地點。
// mouth 表示尾端接入既有水面。乾石床和路肩石板不列入碰撞。
export interface Gully {
  id:string; sites:readonly string[]; path:readonly (readonly [number,number])[]; half:number; mouth?:boolean;
}
export const gullies:readonly Gully[] = [
${gullies.map(r=>'  '+JSON.stringify(r)+',').join('\n')}
];
`);
console.log('製表',records.length,'處，溪溝',gullies.length,'條');
