/** 正式地圖退霧後，以每段連續亮起的按鈕之時間中點量間隔。 */
import { strict as assert } from 'node:assert';
import { writeFileSync } from 'node:fs';
import { inspect } from '../../../ref/resolution083/wild/survey.ts';
import { routes, distance } from './routes.ts';
import { journeys } from '../journeys.ts';
import { SCALE, STROLL, paceOf, length, type Pt } from '../../../../src/engine/realm.ts';
import { nearestMark, nearestPlace, nearestSpot } from '../../../../src/engine/road-interactions.ts';
import { TownPaths } from '../../../../src/engine/walls.ts';
import { defaultSave } from '../../../../src/save/types.ts';
import { travelMarks, roadPages, taleAt } from '../../../../src/ui/realm.ts';
import { townsOn } from '../../../../src/ui/useWalk.ts';
import { FAR } from '../../../../src/ui/content.ts';
import { roadTrigger } from '../../../../src/ui/nature/observations.ts';
import { fieldAt } from '../../../../src/ui/world/exploration.ts';

const { world, plan } = inspect(), unit = world.k.geo.kmPerUnit;
const paths = new TownPaths(world);
for (const [gate, dx] of plan.walls) paths.add(gate, dx);
const sites = [...townsOn(world), ...FAR.filter(s => s.step <= 4)];
const oldSites = [...world.stops, ...world.stations];
// 保留 0.8.4 基準以便比較，現行落點由 trial12.ts 重播。
const marks = travelMarks(world, [], () => '').filter(m=>!m.id.startsWith('verge-'));
const titles = new Map(roadPages.map(m => [m.id,m.name]));
const save = defaultSave();
const step = Number(process.argv[2] ?? .1), limit = 12;
assert(step > 0 && step <= .1);
const modes = ['帶路重訪', '手動重訪', '手動初訪', '帶路初訪', '舊版'] as const;
type Mode = typeof modes[number];
type Path = {id:string; name:string; path:readonly Pt[]};
const links:Path[] = world.crossroads.map(({id,name}) => {
  const [a,b] = journeys[id]!.map(label => sites.find(s => s.name === label)!.at);
  return {id,name,path:world.route(a!,b!)};
});
function label(id:string) {
  return titles.get(id) ?? id;
}
const shown = new Map<string,boolean>();
function readable(id?:string) {
  if (!id) return '';
  if (!shown.has(id)) shown.set(id,roadTrigger({where:'kingdom',wayside:id,place:null,chasing:false},save)?.kind==='read');
  return shown.get(id) ? id : '';
}
const tales = world.spots.map(s => taleAt(s)?.title ?? '');
function buttons([x,y]:Pt, afloat:boolean):Record<Mode,string> {
  const place = nearestPlace(sites,x,y,paths)?.name;
  const former = nearestPlace(oldSites,x,y)?.name;
  const index = nearestSpot(world.spots,x,y), fork = world.spots[index];
  const mark = nearestMark(marks,x,y);
  const manual = fork ? nearestMark(marks,x,y,fork.at) : mark;
  const guide = place ?? readable(mark?.id);
  const walk = place ?? (readable(manual?.id) || tales[index] || '');
  const field = !guide && !afloat && !fork ? readable(fieldAt(world,x,y,[])) : '';
  return {帶路重訪:guide, 手動重訪:walk, 手動初訪:walk || field, 帶路初訪:guide || field, 舊版:former ?? manual?.id ?? tales[index] ?? ''};
}
type Point = {sec:number;km:number;boat:number;at:Pt};
type Run = {id:string;a:Point;b:Point};
function measure({id,name,path}:Path) {
  const runs:Record<Mode,Run[]> = {帶路重訪:[],手動重訪:[],帶路初訪:[],手動初訪:[],舊版:[]};
  const points:Point[] = [{sec:0,km:0,boat:0,at:path[0]!}];
  const stages:{sea:boolean;a:Point;b:Point}[] = [];
  for(let i=1;i<path.length;i++){
    const a=path[i-1]!,b=path[i]!,span=distance(a,b),n=Math.ceil(span/step);
    const point=(t:number):Pt=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    for(let j=0;j<n;j++){
      const p=point((j+.5)/n), g=world.ground(...p), pace=paceOf(g), sea=g==='b';
      assert(pace>0,id+' 阻斷 '+p);
      const dt=span/n*SCALE/STROLL/pace, start=points.at(-1)!;
      const end={sec:start.sec+dt,km:start.km+span/n*unit,boat:start.boat+(sea?dt:0),at:point((j+1)/n)};
      points.push(end);
      const last=stages.at(-1);
      if(last && last.sea===sea) last.b=end;
      else stages.push({sea,a:start,b:end});
      const found=buttons(p,sea);
      for(const mode of modes){
        const key=found[mode], prev=runs[mode].at(-1);
        if(prev && prev.id===key) prev.b=end;
        else runs[mode].push({id:key,a:start,b:end});
      }
    }
  }
  const finish=points.at(-1)!;
  assert(Math.abs(finish.km-length(path)*unit)<1e-6);
  function at(sec:number):Point {
    let lo=0,hi=points.length-1;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(points[mid]!.sec<=sec) lo=mid;
      else hi=mid;
    }
    const a=points[lo]!,b=points[hi]!,t=(sec-a.sec)/(b.sec-a.sec);
    return {sec,km:a.km+(b.km-a.km)*t,boat:a.boat+(b.boat-a.boat)*t,at:[a.at[0]+(b.at[0]-a.at[0])*t,a.at[1]+(b.at[1]-a.at[1])*t]};
  }
  return {id,name,runs,finish,stages,at};
}
type Survey=ReturnType<typeof measure>;
function scan(s:Survey,mode:Mode,land?:boolean) {
  const {id,name,at,runs}=s;
  const selected = land===undefined ? [{a:at(0),b:s.finish}] : s.stages.filter(p=>p.sea!==land);
  const gap = (a:Point,b:Point,from:string,to:string) => {
    const seconds=b.sec-a.sec,boat=b.boat-a.boat;
    return {id,name,from:label(from),to:label(to),a,b,seconds,boat,need:Math.max(0,Math.ceil(seconds/limit)-1)};
  };
  const windows:Run[]=[],centers:ReturnType<typeof gap>[]=[],blanks:ReturnType<typeof gap>[]=[];
  let km=0,sec=0,boat=0;
  for(const part of selected){
    km+=part.b.km-part.a.km;sec+=part.b.sec-part.a.sec;boat+=part.b.boat-part.a.boat;
    let prev=part.a, edge=part.a, last='起點';
    for(const w of runs[mode]){
      if(!w.id || w.a.sec>=part.b.sec || w.b.sec<=part.a.sec) continue;
      const a=w.a.sec<part.a.sec ? part.a : w.a, b=w.b.sec>part.b.sec ? part.b : w.b;
      windows.push({id:w.id,a,b});
      const center=at((a.sec+b.sec)/2);
      centers.push(gap(prev,center,last,w.id));
      if(a.sec>edge.sec) blanks.push(gap(edge,a,last,w.id));
      prev=center;edge=b;last=w.id;
    }
    centers.push(gap(prev,part.b,last,'終點'));
    if(part.b.sec>edge.sec) blanks.push(gap(edge,part.b,last,'終點'));
  }
  return {id,name,km,sec,boat,windows,centers,blanks};
}
const sum=(values:number[])=>values.reduce((a,b)=>a+b,0);
function stats(rows:ReturnType<typeof scan>[]){
  function gaps(field:'centers'|'blanks'){
    const all=rows.flatMap(r=>r[field]).sort((a,b)=>b.seconds-a.seconds);
    const over=all.filter(g=>g.seconds>limit);
    return {max:all[0]?.seconds ?? 0,long:over.length,need:sum(over.map(g=>g.need)),routes:new Set(over.map(g=>g.id)).size};
  }
  const windows=rows.flatMap(r=>r.windows),keys=[...new Set(windows.map(w=>w.id))];
  return {km:sum(rows.map(r=>r.km)),sec:sum(rows.map(r=>r.sec)),boat:sum(rows.map(r=>r.boat)),
    distinct:keys.length,pages:keys.filter(k=>titles.has(k)).length,places:keys.filter(k=>sites.some(s=>s.name===k)).length,
    windows:windows.length,brief:windows.filter(w=>w.b.sec-w.a.sec<.14).length,centers:gaps('centers'),blanks:gaps('blanks')};
}
const main=routes.filter(r=>r.id.startsWith('路')).map(measure);
const trails=routes.filter(r=>r.id.startsWith('徑')).map(measure);
const all=[...main,...trails], travel=links.map(measure);
const rows=(surveys:Survey[],mode:Mode='帶路重訪',land?:boolean)=>surveys.map(s=>scan(s,mode,land));
const primary=rows(all);
const f=(x:number)=>x.toFixed(2);
const fmt=(xs:(string|number)[])=>'| '+xs.join(' | ')+' |';
const want=(seconds:number,target:number)=>Math.max(0,Math.ceil(seconds/target)-1);
function compare(name:string,group:ReturnType<typeof scan>[]){
  const s=stats(group), c=s.centers,b=s.blanks;
  return fmt([name,f(s.km),f(s.sec),s.distinct,s.windows,f(c.max),c.long,c.need,
    sum(group.flatMap(r=>r.centers.map(g=>want(g.seconds,11.5)))),f(b.max),b.long,b.need]);
}
const header=[
  '| 路線或條件 | 公里 | 秒 | 不同按鈕 | 亮鈕段 | 中心最長秒 | 中心超標段 | 中心補點 | 11.5 秒補點 | 空白最長秒 | 空白超標段 | 空白補點 |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
];
const core=rows(main),s=stats(core),worst=core.flatMap(r=>r.centers).sort((a,b)=>b.seconds-a.seconds)[0]!;
const hidden=marks.filter(m=>!primary.some(r=>r.windows.some(w=>w.id===m.id)));
const old=stats(rows(main,'舊版'));
const text=[
  '# 正式路網的 12 秒互動間距','',
  '在專案根目錄執行 `bun assets/map/roads074/audit/pace12.ts` 重建本表與 [逐段座標表](pace12.csv)。可在最後加 `0.025` 提高取樣密度。','',
  '## 帶路重走','',
  `- ${main.length} 條大路共 ${f(s.km)} 公里，沿路走完 ${f(s.sec)} 秒，含船程 ${f(s.boat)} 秒。路心碰到 ${s.places} 處城站與 ${s.pages} 則可重讀見聞，跨路去重共 ${s.distinct} 個按鈕。相鄰亮鈕區段的時間中點相隔超過 ${limit} 秒的有 ${s.centers.long} 段，分布在 ${s.centers.routes} 條路，按原位置逐段等分至少需 ${s.centers.need} 個新中心。`,
  `- 最長 ${f(worst.seconds)} 秒在${worst.id}「${worst.name}」，從「${worst.from}」到「${worst.to}」，距線頭 ${f(worst.a.km)} 至 ${f(worst.b.km)} 公里。`,
  `- 正式見聞 ${marks.length} 則，沿大路與小徑中央線未碰到的有 ${hidden.length} 則，包括${hidden.map(m=>label(m.id)).join('、') || '無'}。離開路心仍可能讀到。`,'',
  ...header,...core.map(r=>compare(r.id+' '+r.name,[r])),
  compare('大路合計',core),compare('小徑單程',rows(trails)),compare('全線合計',primary),'',
  '## 哪些互動計入','',
  '- 帶路重訪採城站優先，其次為可重讀見聞。手動重訪另計小徑故事，假設旅伴同行且可閱讀。略去追逐、遇敵、強制提示、任務限定痕跡和只在首次出現的岔口提示。',
  '- 初訪比較以各次取樣時尚未記錄的野外觀察為上限。依 fieldAt 找地點，再用 roadTrigger 核對可讀性。不同位置若共用紀錄，讀完後其餘位置的按鈕可能消失。初訪並未模擬逐一讀完後的存檔。',
  '- 下表前五列只計大路，小徑另列。海陸拆開時把每次上下船處當作線端，跨界的長空檔會切開。補點總數應採上表連續路線。','',
  ...header,...modes.map(m=>compare(m,rows(main,m))),
  compare('小徑手動重訪',rows(trails,'手動重訪')),
  compare('大路陸段',rows(main,'帶路重訪',true)),compare('大路船段',rows(main,'帶路重訪',false)),'',
  '## 聯絡道兩端的完整帶路','',
  '按 journeys 指定的城站，用 Realm.route 納入兩側引道。與其他路線重疊，不重複加總。','',
  ...header,...rows(travel).map(r=>compare(r.name+' '+journeys[r.id]!.join(' → '),[r])),'',
  '## 如何解讀','',
  `- 正式地圖退霧到第 4 步。城站依 useTravel 取 townsOn 與已開放的 FAR，共 ${sites.length} 處，依實際建物重建 ${plan.walls.length} 組城門。沿每段折線切成不超過 ${step} 格的子段，在子段中點檢查地面和按鈕。每格 ${unit} 公里、${SCALE} 像素，基準每秒 ${STROLL} 像素，陸路 ${paceOf('=')} 倍、航線 ${paceOf('b')} 倍。12 秒陸路行進 ${limit*STROLL*paceOf('=')/SCALE} 格。`,
  '- 同一按鈕連續可讀算一段，以開始和結束時間的平均值定位。空白只計完全無鈕時間。線首與線尾是邊界，未當成按鈕。沒有按鈕的整條小徑也計時。表中不同按鈕依內容識別碼或地名去重。',
  '- 每段以未捨入秒數除以目標秒數，無條件進位再減一，最低取零。固定既有中心、允許任意選址時，得到每段所需新中心的下限。未扣共線共用，未驗新點會否移動既有亮鈕中點。空白欄也照此估算，尚未扣新鈕涵蓋範圍。',
  `- [原盤點](live-gaps.md)以 30 秒無鈕空白為準。上表「舊版」用現有路線重跑舊觸發方式，採 stops 加 stations、手動故事和見聞，略去城門與野外觀察。最長空白 ${f(old.blanks.max)} 秒。舊表路6 記載 207.06 秒，目前同線 ${f(core.find(r=>r.id==='路6')!.sec)} 秒。`,
  '- 這是沿正式折線的行進時間投影。未加裝備、登船停頓、轉向偏移、繞障、手機更新延遲及對話時間。分線量測不保證跨路轉入支線或折返也合格。11.5 秒欄供預留操作時間時比較。'
];
const table=[['路線','名稱','前一按鈕或線端','下一按鈕或線端','起公里','終公里','起秒','終秒','起X','起Y','終X','終Y','中心間秒','含船秒','超12秒','估補12秒','估補11.5秒','無鈕秒','無鈕估補12秒']];
for(const r of primary){
  for(const [i,g] of r.centers.entries()){
    const blank=(r.windows[i]?.a.sec??r.sec)-(r.windows[i-1]?.b.sec??0);
    assert(blank>=0 && blank<=g.seconds+1e-8);
    table.push([r.id,r.name,g.from,g.to,...[g.a.km,g.b.km,g.a.sec,g.b.sec,...g.a.at,...g.b.at,g.seconds,g.boat].map(v=>v.toFixed(5)),
      g.seconds>limit?'是':'否',String(g.need),String(want(g.seconds,11.5)),blank.toFixed(5),String(want(blank,limit))]);
  }
}
assert.equal(table.length-1,stats(primary).windows+primary.length);
assert.equal(sum(table.slice(1).map(row=>Number(row[15]))),stats(primary).centers.need);
assert.equal(sum(table.slice(1).map(row=>Number(row[18]))),stats(primary).blanks.need);
const csv=table.map(row=>row.map(x=>/[\n",]/.test(x)?'"'+x.replaceAll('"','""')+'"':x).join(',')).join('\n');
writeFileSync(import.meta.dir+'/pace12.csv','\ufeff'+csv+'\n');
writeFileSync(import.meta.dir+'/pace12.md',text.join('\n')+'\n');
console.log(text.slice(6,9).join('\n'));
