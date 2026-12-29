/** 0.8.2 獨立驗算。只接同座標的端點，拒絕把近岸、平行道路或隔水的兩個端點自動焊接。 */
import { strict as assert } from 'node:assert';
import { writeFileSync } from 'node:fs';
import { length, paceOf, SCALE, type Pt } from '../../../../src/engine/realm.ts';
import { roads, journeys, oldSaves, moveSights, moveTraces } from '../plan082.ts';
import { banks, preview, marks082 } from '../preview.ts';
import { gullies, reaches } from '../../../map/span080/sheet.ts';
import { Lines } from '../../../../src/engine/realm.ts';

const grades=['一開始','三年級','四年級','五年級','六年級','國一'];
const phases=['START','g3','g4','g5','g6','g7'];
type Road=typeof roads[number];
const active=roads.filter(r=>r.openKey!=='NEVER'),land=active.filter(s=>s.level!=='水路');
const find=(id:string)=>active.find(s=>s.id===id)!;
const pair=(p:number[])=>p as [number,number];
const dist=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const path=(r:Road)=>r.pts as [number,number][];
const km=(r:Road)=>length(path(r))*.25;
const open=(s:Road,i:number)=>phases.includes(s.openKey)&&phases.indexOf(s.openKey)<=i;
const node=new Map<string,Pt>();
for(const s of active)for(const [key,p] of [[s.from,path(s)[0]!],[s.to,path(s).at(-1)!]] as const){
  assert(!node.has(key)||dist(node.get(key)!,p)<.0001,'分岔座標有兩個 '+key);
  node.set(key,p);
}
function shortest(from:string,to:string,links:Road[]){
  const left=new Set(node.keys()),d=new Map([[from,0]]);
  while(left.size){
    let best=Infinity,p='';
    for(const k of left)if((d.get(k)??Infinity)<best){best=d.get(k)!;p=k}
    if(!p||p===to)return best;
    left.delete(p);
    for(const r of links){
      const q=r.from===p?r.to:r.to===p?r.from:'';
      if(q&&left.has(q)&&best+km(r)<(d.get(q)??Infinity))d.set(q,best+km(r));
    }
  }
  return Infinity;
}
const all=preview(),contexts=new Map<string,ReturnType<typeof preview>>();
function stage(i:number,step:number){
  const key=i+'/'+step;
  if(!contexts.has(key))contexts.set(key,preview(step,s=>open(s,i)));
  return contexts.get(key)!;
}
let steps=0;
function walk(w:typeof all,pts:readonly Pt[]){
  let at=pts[0]!;
  for(let k=1;k<pts.length;k++){
    const p=pts[k-1]!,q=pts[k]!,n=Math.ceil(dist(p,q)*SCALE);
    for(let i=1;i<=n;i++){
      const x=p[0]+(q[0]-p[0])*i/n,y=p[1]+(q[1]-p[1])*i/n;
      const v=paceOf(w.ground(...at));
      if(!v)return at;
      const next=w.step(...at,(x-at[0])/v,(y-at[1])/v);
      if(Math.hypot(next.x-x,next.y-y)>1e-7)return [x,y];
      at=[next.x,next.y];steps++;
    }
  }
}
const trouble:string[]=[],facts=[],trips=[];
for(const r of land){
  const i=phases.indexOf(r.openKey);
  // 白霧是第二道限制。清單中三段灰渡附近的路要到國一才會全部露出。
  const mist=[0,1,2,3,4].find(t=>path(r).every(p=>stage(5,t).fade(...p)<.55))!;
  const w=stage(i,mist);
  const bad=walk(w,path(r))??walk(w,path(r).slice().reverse());
  if(bad)trouble.push(r.id+' '+bad.join('/'));
  const eligible=land.filter(s=>open(s,i)&&path(s).every(p=>w.fade(...p)<.55));
  const there=shortest(r.from,r.to,eligible),back=shortest(r.to,r.from,eligible);
  assert(isFinite(there)&&Math.abs(there-back)<1e-5,r.id);
  facts.push({road:r.id,mist,km:km(r),shortest:there});
}
for(const j of journeys){
  const i=grades.indexOf(j.grade),ids=j.segments.slice();
  if(j.from==='梨坡關' && ['pass-bridge','pass-gate'].includes(ids[0]!))ids.unshift('pass-spur');
  if(j.to==='梨坡關' && ['ferry-pass-2','pass-gate'].includes(ids.at(-1)!))ids.push('pass-spur');
  let here=j.from,total=0,kind='陸路';
  for(const id of ids){
    if(id==='雪地（不畫線）'){
      assert(here==='雪路岔口'&&j.to==='星塔');
      kind='雪地隨車，末段不畫路';here=j.to;break;
    }
    const s=find(id);
    assert(s&&open(s,i)&&[s.from,s.to].includes(here),j.from+'→'+j.to+' '+here+' '+id);
    if(s.level==='水路')kind='搭船';
    here=here===s.from?s.to:s.from;total+=km(s);
  }
  assert.equal(here,j.to);
  trips.push({from:j.from,to:j.to,grade:j.grade,kind,km:total,ids});
}
// 分段線性對應，保留原先兩個停靠點之間的進度。被拆除的路在分界採下一段，最後端點仍歸該路。
function restore(line:number,at:number,old:number[],target:number[],pts:Pt[]){
  const s=oldSaves.stretches.filter(s=>s.line===line&&s.fromKm<=at&&at<=s.toKm).at(-1);
  if(s)return all.settle(...pair(s.sendAt));
  assert.equal(old.length,target.length);
  const k=old.findIndex((d,i)=>i>0&&at<=d);
  assert(k>0 && at>=old[k-1]! && old[k]!>old[k-1]!);
  let left=(target[k-1]!+(target[k]!-target[k-1]!)*(at-old[k-1]!)/(old[k]!-old[k-1]!)) * 4;
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1]!,b=pts[i]!,d=dist(a,b);
    if(d&&left<=d+1e-7)return all.settle(a[0]+(b[0]-a[0])*left/d,a[1]+(b[1]-a[1])*left/d);
    left-=d;
  }
  throw Error('舊存檔映射超出新段');
}
for(const s of oldSaves.stretches)for(const km of [s.fromKm,(s.fromKm+s.toKm)/2,s.toKm-.00001]){
  const p=restore(s.line,km,[],[],[]);
  assert.deepEqual(p,pair(s.sendAt));
  assert(paceOf(all.ground(...p))>0);
}
const spur=find('pass-spur');
assert(dist(restore(-1,5,[0,10],[0,km(spur)],path(spur)),[874.3,1000])<.0001);
const marks=marks082(all);
for(const s of [...moveSights,...moveTraces])assert.deepEqual(marks.find(m=>m.id===s.id)?.at,s.to);
const shortcut=find('haul-road-2');
const short=shortest(shortcut.from,shortcut.to,land);
assert(short<km(shortcut));
assert.equal(land.length,81);assert.equal(trips.length,44);
assert(!active.find(r=>r.id==='old-straight-1'));
assert(!walk(all,[...path(find('village-bridge')),...path(find('cape-path'))]));
const mid:Pt=[(banks[0][0]+banks[1][0])/2,(banks[0][1]+banks[1][1])/2];
assert(!paceOf(all.ground(...mid)),'灰渡不能直接走過去');
for(const [i,b] of banks.entries()){
  const p=path(find('grey-ferry'));
  const lane=i?[b,...p.slice(7)]:[...p.slice(0,7),b];
  assert(!walk(all,lane)&&!walk(all,lane.slice().reverse()),'岸上斷路');
}
// 只驗碰撞幾何。橋面在溝上優先通行，離開橋面要有可擋的水帶。
const defects=[];
for(const g of gullies){
  const path=new Lines([g.path]);
  assert(g.half>0&&g.path.length>1);
  for(const id of g.sites){
    const b=reaches.find(b=>b.id===id)!;
    if(!path.near(...b.at,g.half))defects.push(id);
  }
}
console.log('路段',facts.length,'真實步進',steps,'偏離',trouble,'溝未穿橋心',defects,'旅程',trips.length,'運糧捷徑',short.toFixed(2),'舊存檔',oldSaves.stretches.length);
console.log('需等霧退',facts.filter(s=>s.mist>0).map(s=>[s.road,s.mist]));
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({facts,trips,trouble,steps,defects}));
assert.deepEqual(trouble,[]);assert.deepEqual(defects,[]);
