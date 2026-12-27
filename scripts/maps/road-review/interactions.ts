// 把遊戲現用的每個落腳點對回候選線。新線還未寫入尋路，不可將垂足直接當作存檔位置。
import { Lines, SCALE, STROLL, paceOf, type Pt } from '../../../src/engine/realm.ts';
import { roadPages, roadTraces, travelMarks } from '../../../src/ui/realm.ts';
import { world, distance, unit, write } from '../../../assets/map/roads074/audit/routes.ts';
import { namedBridges, scan } from '../../../assets/map/roads074/audit/water.ts';
import { flagOf } from '../../../assets/map/crossings070/bridges.ts';
import { nearestMark, nearestPlace, nearestSpot } from '../../../src/engine/road-interactions.ts';
import { waterAt } from '../../../assets/map/banks054/channel.ts';
const wet=waterAt(world);
type Route={id:number;name:string;path:Pt[]};
const drafts:Route[]=await Bun.file(import.meta.dir+'/draft.json').json();
const open=drafts.filter(d=>d.id!==32&&d.id!==100&&(d.id<=40||d.id>90));
const roads=new Lines(open.map(d=>d.path));
const anchors=travelMarks(world,roadTraces,t=>t.sprite??'');
const rows:(number|string)[][]=[];
const pair=([a,b]:Pt)=>[a.toFixed(3),b.toFixed(3)];
function row(kind:string,id:string,name:string,at:Pt,art:Pt,reach:number,reason=''){
  const p=roads.near(...at,180);
  if(!p)throw Error('離道路超過 45 公里 '+id);
  const route=open[p.line]!;
  const n=Math.max(1,Math.ceil(10*p.d));
  let blocked='';
  for(let i=0;i<=n;i++){
    const x=at[0]+i*(p.at[0]-at[0])/n,y=at[1]+i*(p.at[1]-at[1])/n;
    if(world.isLand(x,y)!==world.isLand(...at)){blocked='隔岸';break;}
    if(world.isLake(x,y)){blocked='跨湖';break;}
    if(p.d>.1&&(world.rivers.near(x,y,.5)||wet(x,y))){blocked='查橋頭';break;}
  }
  let action=reason||blocked||(p.d>=reach?'需移接':'落在範圍');
  if(kind==='見聞'&&!reason&&action==='落在範圍'&&nearestMark(anchors,...p.at)?.id!==id)action='查按鈕競爭';
  rows.push([kind,id,name,...pair(at),...pair(art),route.id,route.name,...pair(p.at),(p.d*unit).toFixed(3),action]);
}
for(const page of roadPages)row('見聞',page.id,page.name,page.at,page.art,page.reach??1.5,page.id.startsWith('bank-')?'保留野外踏查':'');
for(const t of roadTraces){
  const m=anchors.find(a=>a.id===t.id)!;
  row('痕跡',t.id,t.name,m.roadside??t.at,t.at,1.5,m.roadside?'':'保留港島原位');
}
for(const [i,s] of world.spots.entries()){
  const trail=drafts.find(d=>d.id===41+i)!;
  row('路口',world.k.regions[s.region]!.id+'/'+s.fork,trail.name,s.mouth,s.at,1.6,
      distance(trail.path.at(-1)!,s.at)>2?'改共用橋頭':'');
}
for(const s of world.stations)row('小站',s.id,s.name,s.at,s.isle??s.at,3.6);
for(const s of world.stops)row('聚落',s.name,s.name,s.at,s.at,3.6);
for(const {b,h} of namedBridges()){
  const flag=flagOf(b.gate);
  if(flag==='bridge:tea'){
    // 最近路面會落在西岸陸地。這處要用新線與王城河的交點，不讓喚名落在引道外。
    const route=open.find(r=>r.id===95)!;
    const hits=scan(route.path).filter(p=>p.seg.water.key===h.seg.water.key&&p.p[1]>757&&p.p[1]<765);
    if(hits.length!==1)throw Error('無法確認奉茶橋新位置');
    const target=hits[0]!.p;
    rows.push(['喚名橋',flag,b.gate.name,...pair(h.p),...pair(h.p),route.id,route.name,...pair(target),
      (distance(h.p,target)*unit).toFixed(3),'移至石磨溪口下游，沿用旗標']);
  }else row('喚名橋',flag,b.gate.name,h.p,h.p,.08);
}
if(new Set(rows.map(r=>r[0]+'/'+r[1])).size!==rows.length)throw Error('重複代號');
write('draft-interactions','類別,代號,名稱,現行路口X,現行路口Y,現行物件X,現行物件Y,候選線序,候選線名,最近點X,最近點Y,橫距公里,初查',rows);
console.log(rows.length,Object.fromEntries([...new Set(rows.map(r=>r.at(-1)))].map(k=>[String(k),rows.filter(r=>r.at(-1)===k).length])));

// 主線最長空白。取退霧後常設按鈕，不把遇敵、任務痕跡、一次性橋關或故事指示牌算成互動。
// 依道路及船速沿候選路線中心每 0.14 秒抽樣，不呼叫舊地形的碰撞或修正落點。
const marks=travelMarks(world,[],()=>''), stops=[...world.stops,...world.stations];
const gapRows:(string|number)[][]=[],playRows:(string|number)[][]=[];
function gaps({id,name,path}:Route){
  const interval=.14;
  let time=0,km=0,tick=0;
  let longest=0,shortage=0,over=0,last=0,fromKm=0,from='起點',active='';
  const seen=new Set<string>();
  function finish(t:number,d:number,to:string){
    const duration=t-last, need=Math.max(0,Math.ceil(duration/40)-1);
    longest=Math.max(longest,duration);
    const playNeed=Math.max(0,Math.ceil(duration/30)-1);
    if(playNeed)playRows.push([id,name,from,to,fromKm.toFixed(3),d.toFixed(3),duration.toFixed(2),playNeed,need]);
    if(!need)return;
    over++;shortage+=need;
    gapRows.push([id,name,from,to,fromKm.toFixed(3),d.toFixed(3),duration.toFixed(2),need]);
  }
  for(let j=1;j<path.length;j++){
    const [x,y]=path[j-1]!,[u,v]=path[j]!,length=distance(path[j-1]!,path[j]!);
    const n=Math.ceil(length); // 直線船程可能經過陸地，至少每 250 公尺重查水陸速度。
    for(let k=0;k<n;k++){
      const at=(f:number):Pt=>[x+(u-x)*f,y+(v-y)*f];
      const dt=length/n*SCALE/STROLL/paceOf(world.isLand(...at((k+.5)/n))?'=':'b');
      while(tick*interval<time+dt){
        const t=tick++*interval, f=(t-time)/dt;
        const [a,b]=at((k+f)/n), d=km+length*unit*f/n;
        const place=nearestPlace(stops,a,b), story=world.spots[nearestSpot(world.spots,a,b)];
        const page=place?undefined:nearestMark(marks,a,b);
        const action=place?.name??page?.id??(story?world.k.regions[story.region]!.id+'/'+story.fork:'');
        if(action){
          if(!active)finish(t,d,action);
          last=t;from=action;fromKm=d;
          seen.add(action);
        }
        active=action;
      }
      time+=dt;km+=length*unit/n;
    }
  }
  finish(time,km,'終點');
  return [id,name,time.toFixed(2),seen.size,longest.toFixed(2),over,shortage];
}
const intervals=open.map(gaps);
write('draft-density','故事序,道路,行走秒數,常設互動數,最長無按鈕秒數,逾40秒段數,補點估計',intervals);
write('draft-gaps','故事序,道路,前一按鈕,後一按鈕,起點公里,終點公里,無按鈕秒數,補點估計',gapRows);
write('draft-play','故事序,道路,前一按鈕,後一按鈕,起點公里,終點公里,無按鈕秒數,按30秒估補點,按40秒估補點',playRows);
console.log('逾30秒',playRows.length,'段');
console.log('檢查路線',open.length,'逾40秒',gapRows.length,'段，共用段尚未扣除');
