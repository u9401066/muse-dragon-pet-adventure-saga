// bun assets/map/roads074/audit/forks12.ts [--write]
// 從主路兩側各走到一次支線終點，再反向量。岔口提示、清怪與記滿即隱藏的觀察不算常駐。
// 量的是沿路心經過按鈕觸發邊界的時刻，另列一次 UI 更新的餘裕，未模擬停頓、繞屋與追逐。
import { strict as assert } from 'node:assert';
import { writeFileSync } from 'node:fs';
import { paceOf, SCALE, STROLL, type Pt } from '../../../../src/engine/realm.ts';
import { indexMarks, forkRange, nearestMark, nearestPlace, nearestSpot } from '../../../../src/engine/road-interactions.ts';
import { defaultSave } from '../../../../src/save/types.ts';
import { roadTrigger } from '../../../../src/ui/nature/observations.ts';
import { lookedAt, roadPages, taleAt } from '../../../../src/ui/realm.ts';
import { w, marks, towns, walls, live } from './slots12.ts';

const placed=live;
const nearby=indexMarks(placed);
const labels=new Map(roadPages.map(p=>[p.id,p.name]));
const modes=['常駐','手動','試放常駐','試放手動','試放觀察'] as const;
type Mode=typeof modes[number];
type Run={id:string;start:number;end:number};
const label=(id:string)=>labels.get(id)??id;
const limit=12, tick=.14, step=.025;

// 先核對看過牌子後還有按鈕。只驗自由走動，不把追逐或旅伴離隊當作可讀故事的狀態。
const seen=defaultSave();
seen.progress.flags.push(...placed.map(p=>lookedAt(p.id)));
for(const m of placed){
  const offer=roadTrigger({where:'kingdom',wayside:m.id,place:null,chasing:false},seen);
  assert.equal(offer?.kind,'read','已讀見聞無法再開 '+m.id);
}

// 保留表格中的試放欄名，資料改用接入後的見聞與現行互動判定。
// 試放觀察假設故事無法開啟，僅在轉入這條支線後，沿用原故事物件補上觀察。
function buttons(x:number,y:number,end?:Pt):Record<Mode,string>{
  const town=nearestPlace(towns,x,y,walls);
  if(town)return {常駐:town.name,手動:town.name,試放常駐:town.name,試放手動:town.name,試放觀察:town.name};
  const spot=w.spots[nearestSpot(w.spots,x,y)];
  const tale=spot?taleAt(spot)?.title??'':'';
  const guide=nearestMark(marks,x,y)?.id??'';
  const walk=spot?nearestMark(marks,x,y,spot.at)?.id??tale:guide;
  const current=nearby(x,y,w.ground(x,y)==='b');
  const trial=nearestMark(current,x,y)?.id??'';
  const manual=spot?nearestMark(current,x,y,spot.at)?.id??tale:trial;
  const observe=end&&forkRange([{at:end}],x,y).near>=0?'觀察':'';
  return {常駐:guide,手動:walk,試放常駐:trial,試放手動:manual,試放觀察:trial||observe};
}

function append(runs:Run[],id:string,start:number,end:number){
  if(!id)return;
  const previous=runs.at(-1);
  if(previous?.id===id && previous.end===start)previous.end=end;
  else runs.push({id,start,end});
}

function scan(line:readonly Pt[],end?:Pt){
  const runs:Record<Mode,Run[]>={常駐:[],手動:[],試放常駐:[],試放手動:[],試放觀察:[]};
  const times=[0];
  let time=0;
  for(let k=1;k<line.length;k++){
    const [x,y]=line[k-1]!,[u,v]=line[k]!,d=Math.hypot(u-x,v-y),n=Math.ceil(d/step);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,a=x+t*(u-x),b=y+t*(v-y),pace=paceOf(w.ground(a,b));
      assert(pace>0,'支線或主路不通 '+a+','+b);
      const next=time+d/n*SCALE/(STROLL*pace),ids=buttons(a,b,end);
      for(const mode of modes)append(runs[mode],ids[mode],time,next);
      time=next;
    }
    times.push(time);
  }
  return {times,runs,time};
}

// 以岔口為零秒，主路上最近一次可以按的時間設為負數，再接上整條支線。
// 反向走，原本按鈕消失的時刻就變成亮起的時刻。無鈕的終點另算尾段。
function connect(main:Run[],trail:Run[],gate:number,duration:number,front:boolean){
  const near=front?[...main].reverse().find(p=>p.start<gate):main.find(p=>p.end>gate);
  assert(near,'主路一側無常駐點，請接到相鄰路線再量');
  const runs:Run[]=[];
  const a=front?near.start-gate:gate-near.end, b=front?near.end-gate:gate-near.start;
  append(runs,near.id,a,Math.min(0,b));
  for(const p of trail)append(runs,p.id,p.start,p.end);
  if(runs.at(-1)!.end<duration)runs.push({id:'無鈕終點',start:duration,end:duration});
  let blank=0,center=0,enter=0,leave=0;
  for(let i=1;i<runs.length;i++){
    const p=runs[i-1]!,q=runs[i]!;
    blank=Math.max(blank,q.start-p.end);
    center=Math.max(center,(q.start+q.end-p.start-p.end)/2);
    enter=Math.max(enter,q.start-p.start);
    leave=Math.max(leave,q.end-p.end);
  }
  return {from:label(near.id),to:label(runs.at(-1)!.id),blank,center,enter,leave};
}

const main=new Map<number,ReturnType<typeof scan>>();
assert.equal(w.spots.length,50,'故事支線數量改變，請核對路網');
const rows=w.spots.flatMap((s,i)=>{
  const id='r'+(s.region+1)+'-'+String(s.fork+1).padStart(2,'0'),title=taleAt(s)?.title;
  assert(title,'找不到故事 '+id);
  const index=s.region===4?w.shore:s.region,line=w.roads.lines[index]!;
  const k=line.findIndex(([x,y])=>x===s.mouth[0]&&y===s.mouth[1]);
  assert(k>0 && k+1<line.length,id+' 岔口未接到主路兩側');
  if(!main.has(index))main.set(index,scan(line));
  const road=main.get(index)!,gate=road.times[k]!,trail=w.trails.lines[i]!;
  assert.deepEqual(trail[0],s.mouth,id+' 支線起點不符');
  assert.deepEqual(trail.at(-1),s.at,id+' 支線終點不符');
  const path=scan(trail,s.at);
  return [true,false].flatMap(front=>modes.map(mode=>{
    const side=front?'起點側':'終點側';
    const span=connect(road.runs[mode],path.runs[mode],gate,path.time,front);
    if(mode.endsWith('手動'))assert.equal(span.to,title,id+' 故事圈被蓋住');
    if(mode==='試放觀察')assert.notEqual(span.to,'無鈕終點',id+' 缺少觀察或常駐按鈕');
    return {id,title,road:w.roadIds[index]!,side,mode,gate,time:path.time,...span};
  }));
});

const f=(v:number)=>v.toFixed(3);
console.log('退霧後',w.spots.length,'條故事支線，沿主路兩側各查一次，新增見聞',placed.length-marks.length,'處。');
for(const mode of modes)for(const tail of [false,true]){
  const set=rows.filter(p=>p.mode===mode&&(p.to==='無鈕終點')===tail);
  if(!set.length)continue;
  console.log(mode,set.length,'組，超過',limit,'秒的組數及最長秒數',tail?'（包含無鈕尾段）':'');
  for(const [key,name] of [['blank','無按鈕'],['center',tail?'中點到終點':'亮起中點'],
    ['enter',tail?'初亮到無鈕終點':'轉入支線初亮'],['leave',tail?'自終點走回初亮':'走回主路初亮']] as const){
    const bad=set.filter(v=>v[key]>limit),worst=set.reduce((p,q)=>p[key]>q[key]?p:q);
    console.log(name,bad.length,f(worst[key]),worst.id,worst.side,worst.from,'↔',worst.to);
    if(mode.startsWith('試放')&&bad.length)console.log('待查',bad.map(v=>v.id+v.side+' '+f(v[key])).join('、'));
    if(!tail&&mode.startsWith('試放')&&(key==='enter'||key==='leave')){
      const tight=set.filter(v=>v[key]+tick>limit);
      console.log('加計 140ms',tight.length,f(worst[key]+tick),tight.map(v=>v.id+v.side).join('、'));
    }
  }
}
if(process.argv.includes('--write')){
  const lines=['圖號,故事,主線,接入方向,條件,相鄰主路入口,支線末端,路口里程秒,支線步行秒,無按鈕最長秒,中點間隔含尾段秒,轉入初亮或抵達終點秒,走回初亮秒,轉入加計140ms,走回加計140ms'];
  for(const r of rows)lines.push([r.id,r.title,r.road,r.side,r.mode,r.from,r.to,...[r.gate,r.time,r.blank,r.center,r.enter,r.leave].map(f),
    r.to==='無鈕終點'?'':f(r.enter+tick),f(r.leave+tick)].join(','));
  writeFileSync(import.meta.dir+'/forks12.csv','\uFEFF'+lines.join('\n')+'\n');
}

// KingdomScene 每次累積滿 140 毫秒更新，最慢再等一幀（模擬步長上限 50 毫秒）。
// 對照模式保留原本預期會超時的路段，候選模式才執行門檻檢查。
const observed=rows.filter(row=>row.mode==='試放觀察');
assert.equal(observed.length,100);
const longest=Math.max(...observed.map(row=>Math.max(row.enter,row.leave)));
console.log('轉入與折返最長秒數，含更新及一幀',f(longest+tick+.05));
assert(longest+tick+.05<=limit,'試放後仍有支路超過十二秒');
