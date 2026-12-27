// 把遊戲現用的每個落腳點對回候選線。新線還未寫入尋路，不可將垂足直接當作存檔位置。
import { Lines, type Pt } from '../../../src/engine/realm.ts';
import { roadPages, roadTraces, travelMarks } from '../../../src/ui/realm.ts';
import { world, distance, unit, write } from '../../../assets/map/roads074/audit/routes.ts';
import { namedBridges } from '../../../assets/map/roads074/audit/water.ts';
import { flagOf } from '../../../assets/map/crossings070/bridges.ts';
import { nearestMark } from '../../../src/engine/road-interactions.ts';
import { waterAt } from '../../../assets/map/banks054/channel.ts';
const wet=waterAt(world);
type Route={id:number;name:string;path:Pt[]};
const drafts:Route[]=await Bun.file(import.meta.dir+'/draft.json').json();
const open=drafts.filter(d=>d.id!==32&&(d.id<=40||d.id>90));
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
for(const {b,h} of namedBridges())row('喚名橋',flagOf(b.gate),b.gate.name,h.p,h.p,.08);
if(new Set(rows.map(r=>r[0]+'/'+r[1])).size!==rows.length)throw Error('重複代號');
write('draft-interactions','類別,代號,名稱,現行路口X,現行路口Y,現行物件X,現行物件Y,候選線序,候選線名,最近點X,最近點Y,橫距公里,初查',rows);
console.log(rows.length,Object.fromEntries([...new Set(rows.map(r=>r.at(-1)))].map(k=>[String(k),rows.filter(r=>r.at(-1)===k).length])));
