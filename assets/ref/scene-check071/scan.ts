/** 從專案根目錄執行。舊清冊管原圖，新清冊管所有圖及每一個擺放位置。 */
import { impact } from './impact.ts';
import { verify, type Decision } from './evidence.ts';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { files } from '../../../src/content/maps/index.ts';
import { files as questFiles } from '../../../src/content/quests/index.ts';
import { files as traces } from '../../../src/content/traces/index.ts';
import { artOf } from '../../../src/engine/trace.ts';
import { SHEETS, settle } from '../../../src/ui/world/props.ts';
import { relative } from 'node:path';
import { texture } from './contract.ts';
import { questSchema, traceFileSchema, zoneSchema } from '../../../src/content/schema.ts';
import { present } from '../../../src/engine/map.ts';
import { dimensions } from '../../../scripts/webp.ts';
import { digest, engineSignature, inspect, ruler } from './contract.ts';

const refs=process.argv.slice(3).filter(s=>s.startsWith('--branch='));
const dest=process.argv[2]||'/tmp/scene-check071';
mkdirSync(dest,{recursive:true});
execFileSync(process.execPath,['assets/ref/art-review070/review.ts','--out',dest,...(refs.length?['--include-open',...refs]:[])],{stdio:'inherit'});
type Row={source?:string,file:string,sha:string,size:number,state:string,dim?:number[]};
const records:Row[]=readFileSync(join(dest,'all.jsonl'),'utf8').trim().split('\n').map(s=>JSON.parse(s));
const index=new Map(records.map(r=>[r.file,r]));
const raw=execFileSync('git',['ls-files','-co','--exclude-standard','-z'],{encoding:'utf8',maxBuffer:32*1024*1024});
for(const file of raw.split('\0').filter(p=>/\.(webp|jpg|jpeg|png|svg|gif|avif|bmp|ico|tiff?)$/i.test(p))) {
  if(index.has(file)||!existsSync(file))continue;
  const data=readFileSync(file);
  const dim=file.endsWith('.webp')?dimensions(data):undefined;
  index.set(file,{file,sha:digest(data),size:data.length,state:'reference',...(dim?{dim}:{})});
}
const list=[...index.values()].sort((a,b)=>a.file.localeCompare(b.file,'en'));
const maps=files.map(f=>zoneSchema.parse(f));
const extras:unknown[][]=[];
const variants:Parameters<typeof impact>[2]=[];
const names=new Map<string,Set<string>>();
function link(file:string|undefined,id:string) {
  if(!file)return;
  const refs=names.get(file)??new Set<string>();
  refs.add(id);names.set(file,refs);
}
for(const f of questFiles) {
  const q=questSchema.parse(f);
  for(const o of q.adds??[]){
    const {file,key}=texture(o,q.zone,!o.room);
    link(file,[q.zone,o.room??'@',q.questId,o.id].join('/'));
    variants.push({scene:[q.zone,o.room??'@','quest',q.questId].join('/'),id:o.id,signature:digest(JSON.stringify(o)),file});
    extras.push([q.zone,o.room??'@',q.questId,o.id,o.name,o.when,o.at,key,file,digest(JSON.stringify(o))]);
  }
}
for(const f of traces) {
  const pack=traceFileSchema.parse(f);
  for(const t of pack.traces){
    const key=t.sprite||t.art?settle(artOf(t)):'', url=SHEETS[key]?.url;
    const file=url?relative(process.cwd(),url):undefined;
    link(file,[pack.zone,t.room??'@',t.from,t.id].join('/'));
    variants.push({scene:[pack.zone,t.room??'@','trace',t.from,t.ending].join('/'),id:t.id,signature:digest(JSON.stringify(t)),file});
    extras.push([pack.zone,t.room??'@',t.from,t.id,t.name,t.ending,t.at??t.on??t.replaces,key,file,digest(JSON.stringify(t))]);
  }
}
const engine=engineSignature();
const cases=maps.flatMap(z=>[null,...(z.rooms??[]).map(r=>r.id)].flatMap(room=>[false,true].map(after=>{
  const data=inspect(present(z,after),room,index);
  const id=data.scene+(after?'/after':'/before');
  return {...data,id,signature:digest(engine+id+data.signature)};
})));
const links=new Map<string,Set<string>>();
const parts=cases.flatMap(s=>s.places.map(p=>{
  if(p.file){
    const group=links.get(p.file)??new Set<string>();
    group.add(s.scene+'/'+p.id);
    links.set(p.file,group);
  }
  return [s.id,s.name,p.id,p.name,p.kind,p.key,p.file,p.at,p.size,p.x,p.base,p.y,p.depth,
    p.rect?.width,p.rect?.height,p.rect?.foot,p.stand??'待查',p.door,s.signature];
}));
function csv(name:string,rows:unknown[][]){
  const quote=(v:unknown)=>{const s=String(v??'');return '"'+(/^[=+@\-]/.test(s)?"'":"")+s.replaceAll('"','""')+'"';};
  writeFileSync(join(dest,name+'.csv'),'\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n');
}
csv('variants',[['地區','室內','任務或條件','代號','物件','出現條件','位置或依附','圖鍵','候選圖檔','設定版本'],...extras]);
csv('images',[['圖檔','SHA-256','容量','原圖狀態','基礎擺位數','對應場景與物件','任務或痕跡','來源'],...list.map(r=>[r.file,r.sha,r.size,r.state,links.get(r.file)?.size??0,[...(links.get(r.file)??[])].join('、'),[...(names.get(r.file)??[])].join('、'),r.source??'local'])]);
csv('placements',[['場景與狀態','場景名','代號','名稱','種類','圖鍵','圖檔','左上格','占格','中心 X','接地線 Y','立繪錨點 Y','深度','寬','高','腳點','可達站位','門格','場景版本'],...parts]);
const reviews=new Map<string,Decision>();
const folder='assets/ref/scene-check071/reviews';
if(existsSync(folder))for(const path of new Bun.Glob('*.jsonl').scanSync(folder)){
  const r:Decision=JSON.parse(readFileSync(join(folder,path),'utf8'));
  if(reviews.has(r.id)||!cases.some(c=>c.id===r.id))throw Error('重複或未知場景 '+r.id);
  reviews.set(r.id,r);
}
function status(s:typeof cases[number]){
  const r=reviews.get(s.id);
  return [verify(s,r,file=>{
    const path=join(folder,file);
    return existsSync(path)?readFileSync(path):undefined;
  }),r?.shots,r?.reviewer,r?.note];
}
const states=new Map(cases.map(s=>[s.id,status(s)]));
csv('scenes',[['場景','名稱','版本','物件數','待查站位','待查門口','實景審核','截圖','審查人','意見'],...cases.map(s=>[s.id,s.name,s.signature,s.places.length,s.places.filter(p=>!p.stand).map(p=>p.id),s.gates.filter(g=>!g.reachable).map(g=>g.id),...states.get(s.id)!])]);
writeFileSync(join(dest,'scenes.json'),JSON.stringify({ruler,cases}));
console.log({images:list.length,variants:extras.length,worlds:maps.length,scenes:cases.length/2,states:cases.length,places:parts.length,unreachable:cases.flatMap(s=>s.gates.filter(g=>!g.reachable).map(g=>s.id+' '+g.id))});

const prior=process.argv.find(x=>x.startsWith('--since='))?.slice(8);
const report=impact(list,cases,variants,new Map([...states].map(([id,row])=>[id,String(row[0])])),prior?JSON.parse(readFileSync(prior,'utf8')):undefined);
writeFileSync(join(dest,'snapshot.json'),JSON.stringify(report.snapshot));
writeFileSync(join(dest,'by-file.json'),JSON.stringify(report.byFile));
writeFileSync(join(dest,'recheck.json'),JSON.stringify(report.queue,null,2));
csv('recheck',[['實景或任務','原因','物件','圖檔'],...report.queue.map(r=>[r.scene,r.why.join('、'),r.objects.join('、'),r.files.join('、')])]);
console.log('連到場景的圖檔',Object.keys(report.byFile).length,'待查場景或條件',report.queue.length);
