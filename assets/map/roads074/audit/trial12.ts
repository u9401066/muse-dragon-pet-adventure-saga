/** 離線重播遊戲的實際按鈕、圖腳和格網，與提案基準對照。 */
import { strict as assert } from 'node:assert';
import { w as r, walls as paths, towns, marks as pages, loadSites, live } from './slots12.ts';
import { SCALE, STROLL, paceOf, type Pt } from '../../../../src/engine/realm.ts';
import { leftRoute } from '../../../../src/engine/kingdom-walk.ts';
import { indexMarks, nearestMark, nearestPlace } from '../../../../src/engine/road-interactions.ts';
import { journeys } from '../journeys.ts';

import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { relative } from 'node:path';
import { dimensions } from '../../../../scripts/webp.ts';
import { vergePages } from '../../../../src/ui/realm.ts';
import { boundsFor } from '../../../../assets/maps/ways085/sheet.ts';

const placed=live;
const candidates=live.filter(p=>p.id.startsWith('verge-'));
const initial=loadSites();
// 同時比對路段代號、存檔代號、原圖尺寸、可見範圍與遊戲比例。清冊不能只對筆數。
function checkLedger() {
  const csv=readFileSync(import.meta.dir+'/ledger12.csv','utf8').trim().split(/\r?\n/).slice(1);
  const expected=new Set(csv);
  assert.equal(csv.length,vergePages.length);
  const files=new Set<string>(), owners=new Map<string,string>();
  for (const p of vergePages) {
    const at=initial.find(q=>q.at[0]===p.at[0]&&q.at[1]===p.at[1]);
    const [x,y,w,h,width,height,foot]=boundsFor.get(p.url)!;
    const path=relative(process.cwd(),p.url);
    const bytes=readFileSync(p.url);
    assert.deepEqual(dimensions(bytes),[width,height],p.id+' 圖片尺寸改變');
    assert(path.startsWith('assets/maps/ways085/'),p.id+' 未使用專屬原圖');
    const digest=createHash('sha256').update(bytes).digest('hex');
    assert(!owners.has(digest),p.id+' 和 '+owners.get(digest)+' 的原圖完全相同');
    owners.set(digest,p.id);
    assert(bytes.toString('ascii',12,16)==='VP8X' && (bytes[20]! & 16),p.id+' 缺少透明圖層');
    const row=[at?.id,p.id,p.kind,p.name,path,width,height,x,y,w,h,foot,p.tall].join(',');
    assert(expected.delete(row),p.id+' 和清冊不符 '+row);
    files.add(path);
  }
  assert.equal(expected.size,0);
  console.log('遊戲與圖冊',csv.length,'處，原圖',files.size,'張');
}
checkLedger();
assert.equal(candidates.length,initial.length);
const nearby=indexMarks(placed);
const before=indexMarks(pages);
assert.equal(new Set(placed.map(s=>s.id)).size,placed.length,'既有與候選點的代號必須各自獨立');
for(const item of candidates){
  const chosen=initial.find(p=>p.at[0]===item.at[0] && p.at[1]===item.at[1]);
  assert.deepEqual(item.view?.at,chosen?.mark,item.id+' 圖腳偏移');
  assert.equal(r.ground(...item.at)==='b',item.sea,item.id+' 水陸錯置');
  assert.ok(!nearestPlace(towns,...item.at,paths)&&nearestMark(placed,...item.at)?.id===item.id,item.id+' 中心被其他按鈕蓋住');
}
const speed=Number(process.argv[2]??1);
assert(speed>0 && Number.isFinite(speed));
type Run={id:string;a:number;b:number};
function sample(line:readonly Pt[],extra:boolean) {
  const rows:Run[]=[];
  let total=0, current:Run|undefined;
  const query=extra?nearby:before;
  for(let k=1;k<line.length;k++){
    const a=line[k-1]!,b=line[k]!,dx=b[0]-a[0],dy=b[1]-a[1];
    const d=Math.hypot(dx,dy),n=Math.ceil(d/.04);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,x=a[0]+t*dx,y=a[1]+t*dy;
      const pace=paceOf(r.ground(x,y));
      assert(pace>0,'路面阻斷 '+x+' '+y);
      const dt=d/n*SCALE/(pace*STROLL*speed);
      const id=nearestPlace(towns,x,y,paths)?.name??nearestMark(query(x,y,r.ground(x,y)==='b'),x,y)?.id;
      if(!id)current=undefined;
      else if(id!==current?.id){current={id,a:total,b:total};rows.push(current)}
      total+=dt;
      if(current)current.b=total;
    }
  }
  // 曲線可能兩次擦過同一個範圍。按鈕一閃又出現時，不可把它當成新見聞。
  const distinct=rows.filter((v,i)=>i===0||v.id!==rows[i-1]!.id);
  const stops=[{id:'起點',a:0,b:0},...distinct,{id:'終點',a:total,b:total}];
  const gaps=stops.slice(1).map((to,i)=>{
    const from=stops[i]!;
    return {from:from.id,to:to.id,mid:(to.a+to.b-from.a-from.b)/2,enter:to.a-from.a,blank:to.a-from.b};
  });
  const max=(key:'mid'|'enter')=>Math.max(...gaps.map(g=>g[key]));
  const blank=Math.max(...rows.map((v,i)=>v.a-(rows[i-1]?.b??0)),total-(rows.at(-1)?.b??0));
  const newRows=rows.filter(v=>candidates.some(c=>c.id===v.id));
  const best=new Map<string,number>();
  for(const row of newRows)best.set(row.id,Math.max(best.get(row.id)??0,row.b-row.a));
  return {offers:rows.map(v=>v.id),rows:[...best.keys()],brief:[...best].filter(([,d])=>d<1),mid:max('mid'),enter:max('enter'),blank,
    min:Math.min(...best.values()),late:gaps.filter(g=>g.mid>12||g.enter+.19>12)};
}
const f=(n:number)=>Number.isFinite(n)?n.toFixed(2):'—';
function compare(name:string,lines:readonly (readonly Pt[])[],baseline=false){
  const reports=lines.map(l=>sample(l,!baseline));
  const seen=new Set(reports.flatMap(s=>s.rows));
  if(name==='遊戲路心'||baseline){
    const offered=new Set(reports.flatMap(s=>s.offers));
    const readings=placed.filter(s=>offered.has(s.id)).length;
    console.log('路心沿線共',offered.size,'處，其中見聞',readings,'處，城站',offered.size-readings,'處');
  }
  const max=(key:'mid'|'enter'|'blank')=>f(Math.max(...reports.map(s=>s[key])));
  console.log([name,seen.size,max('mid'),max('enter'),max('blank'),f(Math.min(...reports.map(x=>x.min)))].join('\t'));
  const brief=reports.flatMap(v=>v.brief);
  if(brief.length)console.log('亮起不到一秒',brief.map(([id,d])=>id+' '+f(d)).join('、'));
  const late=reports.flatMap(v=>v.late);
  if(!baseline&&late.length)console.log('含更新間隔超時',late.length,late.slice(0,12));
  return {seen,late};
}
const roads=r.roads.lines;
console.log('路線\t遇見新點\t亮鈕中點最大間隔\t亮起瞬間最大間隔\t最久無鈕\t新點最短亮鈕');
compare('原路心',roads,true);
const runs=[compare('遊戲路心',roads),compare('正向靠左',roads.map(l=>leftRoute(r,paths,l))),
  compare('反向靠左',roads.map(l=>leftRoute(r,paths,[...l].reverse())))];
for(const [from,to] of [['長明城','石磨鎮'],['石磨鎮','三燈港'],['長明城','三燈港'],...Object.values(journeys)] as [string,string][]){
  const a=towns.find(t=>t.name===from)!.at,b=towns.find(t=>t.name===to)!.at;
  const route=(u:Pt,v:Pt)=>{
    paths.release();
    const l=paths.join(u,[...r.route(u,v).filter((_,i)=>i%2===0),v]);
    assert(l.length,'帶路失敗 '+from+' '+to);
    return [u,...leftRoute(r,paths,l,paths.turns)];
  };
  runs.push(compare(from+'↔'+to,[route(a,b),route(b,a)]));
}
for(const run of runs.slice(0,3))assert.equal(run.seen.size,candidates.length,'漏看候選點');
if(runs.some(q=>q.late.length))process.exitCode=1;
