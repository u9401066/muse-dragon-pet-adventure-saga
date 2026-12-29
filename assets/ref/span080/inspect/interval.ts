/** 只算實際能從路心讀到的內容。任務後才會有的痕跡、遇敵、強制喚名、遠處景物一概不算。 */
import { strict as assert } from 'node:assert';
import { writeFileSync,readFileSync } from 'node:fs';
import { preview,marks082 } from '../preview.ts';
import { halts } from '../../../map/road051/walk-sites.ts';
import { walkOf } from '../../../map/road051/observations.ts';
import { lines } from '../../../../src/ui/nature/walk-lines.ts';
import { segments } from './travel.ts';
import { roads,journeys } from '../plan082.ts';
import { SCALE, STROLL, paceOf } from '../../../../src/engine/realm.ts';
import { nearestMark,nearestPlace,nearestSpot } from '../../../../src/engine/road-interactions.ts';
import { fieldAt } from '../../../../src/ui/world/exploration.ts';
import { surveyor,type Sample } from './shoulders.ts';
const world=preview(),marks=marks082(world).filter(m=>m.view),towns=[...world.stops,...world.stations];
const tool=surveyor(world);
const readings=['類別,起點,終點,原最長空白秒,沿路實測最長空白秒'];
const read=new Set<string>();
function record(kind:string,a:string,b:string,previous:number,now:number){
  assert(now<=30 && now<=previous,kind+a+'→'+b+' '+now);
  readings.push([kind,a,b,previous.toFixed(1),now.toFixed(1)].join(','));
}
const table=['路段,起點,終點,步行秒,最長空白秒,超過30秒的區間數,最長區間開始公里,最長區間結束公里,開始至結束可讀點數,路肩候選,試放最長秒'];
const times=new Map<string,{duration:number,actual:number[],events:number[],proposed:number[],points:Sample[]}>();
function longest(events:number[],duration:number){
  let prev=0,peak=0;
  for(const t of events.sort((a,b)=>a-b)){peak=Math.max(peak,t-prev);prev=t}
  return Math.max(peak,duration-prev);
}
let gaps=0,worst=0,empty=0,seconds=0;
for(const r of roads.filter(r=>r.openKey!=='NEVER'&&r.level!=='水路')){
  let elapsed=0,miles=0,last=0,from=0,peak=0,start=0,end=0,n=0;
  const points:Sample[]=[],actual:number[]=[],events:number[]=[],count=tool.list.length;
  const seen=new Set<string>();
  function next(){
    if(elapsed-last>30){n++;tool.pick(r,points,last,elapsed)}
    if(elapsed-last>peak){peak=elapsed-last;start=from;end=miles}
    last=elapsed;from=miles;
  }
  for(let i=1;i<r.pts.length;i++){
    const [a,b]=r.pts[i-1] as [number,number],[c,d]=r.pts[i] as [number,number];
    const span=Math.hypot(c-a,d-b),steps=Math.ceil(span/.1);
    for(let j=0;j<steps;j++){
      const x=a+(c-a)*j/steps,y=b+(d-b)*j/steps;
      points.push({x,y,at:elapsed,km:miles});
      const speed=paceOf(world.ground(x,y));
      assert(speed>0,r.id);
      const t=nearestPlace(towns,x,y),s=nearestSpot(world.spots,x,y);
      const result=t?'城站'+t.at.join('/'):s>=0?'支線'+s:nearestMark(marks,x,y)?.id??fieldAt(world,x,y,[]);
      if(result?.startsWith('field-walk-')){read.add(result);actual.push(elapsed)}
      // 重建試放前的基準時，排除這一批新增的見聞。
      if(result&&!result.startsWith('field-walk-')){seen.add(result);events.push(elapsed);next()}
      elapsed+=span/steps*SCALE/(STROLL*speed);miles+=span/steps*.25;
    }
  }
  next();gaps+=n;worst=Math.max(worst,peak);if(n)empty++;seconds+=elapsed;
  const proposed=tool.stops.slice(count);
  times.set(r.id,{duration:elapsed,actual,events,proposed,points});
  assert.equal(longest(events,elapsed),peak);
  record(r.id,r.from,r.to,peak,longest([...events,...actual],elapsed));
  table.push([r.id,r.from,r.to,elapsed.toFixed(1),peak.toFixed(1),n,start.toFixed(2),end.toFixed(2),seen.size].join(','));
}
function check(name:string,rows:string[]){
  const path=import.meta.dir+'/'+name+'.csv',csv='\uFEFF'+rows.join('\n')+'\n';
  if(process.argv.includes('--write'))writeFileSync(path,csv);
  else assert.equal(readFileSync(path,'utf8'),csv);
}
// 岔路不算觀察點，將整趟路的首尾空白接起來。搭船、雪地隨車另計。
const trips=['起點,終點,年級,步行秒,最長空白秒,試放最長秒'];
let before=0,after=0;
for(const link of [true,false])for(const j of journeys){
  const ids=segments(j);
  if(ids.some(id=>!times.has(id))){
    assert(ids.every(id=>times.has(id)||id==='雪地（不畫線）'||roads.find(r=>r.id===id)?.level==='水路'));
    continue;
  }
  let here=j.from,elapsed=0;
  const legs:{id:string;at:number;dir:number}[]=[];
  const actual:number[]=[],events:number[]=[],proposed:number[]=[];
  for(const id of ids){
    const r=roads.find(r=>r.id===id)!,timespan=times.get(id)!;
    assert(r.from===here||r.to===here,id);
    const at=(t:number)=>elapsed+(here===r.from?t:timespan.duration-t);
    legs.push({id,at:at(0),dir:r.from===here?1:-1});
    actual.push(...timespan.actual.map(at));
    events.push(...timespan.events.map(at));proposed.push(...timespan.proposed.map(at));
    elapsed+=timespan.duration;here=here===r.from?r.to:r.from;
  }
  assert.equal(here,j.to);
  if(link){
    let last=0;
    for(const stop of [...events,...proposed,elapsed].sort((a,b)=>a-b)){
      if(stop-last>30){
        // 優先靠近空檔中間，但保留前後一公里的完整剖面。採用後讓後續旅程共用。
        const mid=(last+stop)/2;
        for(const leg of legs.slice().sort((a,b)=>Math.abs(a.at-mid)-Math.abs(b.at-mid))){
          const route=roads.find(r=>r.id===leg.id)!,s=times.get(leg.id)!;
          const a=(last-leg.at)*leg.dir,b=(stop-leg.at)*leg.dir;
          if(Math.min(a,b)>s.duration||Math.max(a,b)<0)continue;
          const k=tool.list.length;
          tool.pick(route,s.points,Math.min(a,b),Math.max(a,b),true);
          if(tool.list.length>k){s.proposed.push(tool.stops[k]!);break}
        }
      }
      last=stop;
    }
    continue;
  }
  const old=longest(events,elapsed),trial=longest([...events,...proposed],elapsed);
  if(old>30)before++;if(trial>30)after++;
  assert(trial<=old);
  record('全程',j.from,j.to,old,longest([...events,...actual],elapsed));
  trips.push([j.from,j.to,j.grade,elapsed.toFixed(1),old.toFixed(1),trial.toFixed(1)].join(','));
}
check('journeys',trips);
console.log('步行旅程',trips.length-1,'超過30秒',before,'試放後仍超過',after);

for(const [i,s] of Array.from(times.values()).entries()){
  table[i+1]+=','+s.proposed.length+','+longest([...s.events,...s.proposed],s.duration).toFixed(1);
}
check('interval',table);
check('proposed',['道路,距起點百公尺,路心X,路心Y,路肩X,路肩Y,圖鍵,前1000,前750,前500,前250,所在高程,後250,後500,後750,後1000',...tool.list.map(a=>a.join(','))]);
console.log('段',table.length-1,'秒',seconds.toFixed(1),'超時段數',empty,'空白區間',gaps,'最久秒',worst.toFixed(1),'候選',tool.list.length);

assert.equal(halts.length,117);
assert.equal(tool.list.length,halts.length);
assert.equal(Object.keys(lines).length,halts.length);
assert.equal(walkOf(world).stops.length,halts.length);
assert.equal(read.size,halts.length);
assert.equal(new Set(Object.values(lines).map(l=>l.name)).size,halts.length);
for(const h of halts){
  assert(read.has(h.id),h.id);
  assert.equal(fieldAt(world,...h.at,[]),h.id);
  const row=tool.list.find(a=>a[0]===h.road&&a[2]===h.at[0])!,l=lines[h.id]!,r=roads.find(s=>s.id===h.road)!;
  assert.equal(h.id,'field-walk-'+row[0]+'-'+row[1]);
  assert.deepEqual([r.from,r.to],[l.from,l.to]);
  assert.deepEqual([...h.at,...h.mark,h.key,...l.z],row.slice(2));
}
check('readings',readings);
console.log('可讀故事',read.size,'最久秒',Math.max(...readings.slice(1).map(row=>Number(row.split(',').at(-1)))));
// 任務只開一部分道路或退霧更新原物件，快取都不能洩漏尚未開放的路。
const closed=preview(4,()=>false);
assert.equal(walkOf(closed).stops.length,0);
const fresh=preview(0);
for(const s of walkOf(fresh).stops)assert(!fresh.fade(...s.at)&&!fresh.fade(...s.mark));
fresh.retreat(4);
assert.equal(walkOf(fresh).stops.length,halts.length);
