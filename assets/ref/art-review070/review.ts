/** 從專案根目錄執行。只寫報表，不會把機器檢查自動升為人眼通過。 */
import { coverage } from './coverage.ts';
import { board } from './board.ts';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { execFileSync } from 'node:child_process';
const args=process.argv.slice(2);
function option(name:string) {
  const i=args.indexOf(name);
  if(i<0)return '';
  if(!args[i+1]||args[i+1]!.startsWith('--'))throw Error('缺少參數 '+name);
  return args[i+1]!;
}
const base='assets/ref/art-review070/records', out=option('--out')||'/tmp/art-review070';
const hash=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
const read=(p:string)=>existsSync(p)?readFileSync(p,'utf8'):'';
const list=(pattern:string)=>[...new Bun.Glob(pattern).scanSync({onlyFiles:true})].sort();
const style=hash(read('assets/ART-DIRECTION.md')+read('docs/style.md'));
const scale=hash(read('assets/map/scale.md'));
function rows(text:string){
  const m=new Map<string,string>();
  for(const line of text.split('\n')) {
    const id=line.match(/^\|\s*\x60([\w-]+)\x60/)?.[1];
    if(id)m.set(id,(m.get(id)||'')+line.replaceAll('✅','').replace(/\s+/g,' '));
  }
  return m;
}
const goods=rows(list('docs/art-goods-*.md').map(read).join('\n')), scenes=rows(read('docs/scene-list.md'));
const streets=rows(read('docs/street-art-list.md'));
const landmarkSpecs=read("docs/town-renewal.md").split("\n").filter(row=>row.startsWith("|"));
const actors=new Map<string,string>();
for(const block of read('docs/npc-list.md').split(/^### /m)){
  const id=block.split('\n')[0]?.match(/\x60([\w-]+)\x60/)?.[1];
  if(id)actors.set(id,(actors.get(id)||'')+block.trim());
}
const scripts=new Map<string,Record<string,unknown>>();
for(const folder of ['quests','roads','story']){
  for(const path of list('src/content/'+folder+'/*.json')){
    const story=JSON.parse(read(path));
    scripts.set(basename(path,'.json'),story.nodes||{});
  }
}
type Mark={file:string,sha:string,status:'pass'|'review',note:string,context:string,reviewer:string};
const known=new Map<string,Mark>();
for(const p of list(base+'/*.jsonl')){
  for(const line of read(p).trim().split('\n').filter(Boolean)){
    const mark:Mark=JSON.parse(line);
    if(known.has(mark.file))throw Error('重複紀錄 '+mark.file);
    known.set(mark.file,mark);
  }
}
function identity(file:string) {
  const id=basename(file).replace(/\.[^.]+$/,'');
  if(file.includes('/portraits/')||file.includes('/map/npc-')){
    const actor=file.includes('/portraits/')?id.replace(/-[^-]+$/,''):id.slice(4).replace(/-(side|back)$/,'');
    return {group:'cast/'+actor,ref:[scale,actors.get(actor==='ollie-boy'?'ollie':actor)]};
  }
  if(file.startsWith('assets/scenes/')){
    const [chapter,node]=id.split('--');
    return {group:'pages/'+chapter,ref:[scenes.get(id),scripts.get(chapter!)?.[node!]]};
  }
  if(file.startsWith('assets/battle/worn/')){
    const gear=id.replace(/^detail-/,'');
    return {group:'goods/'+gear,ref:[scale,goods.get(gear)]};
  }
  if(file.startsWith('assets/items/item-'))return {group:'goods/'+id.slice(5),ref:[goods.get(id.slice(5))]};
  if(file.startsWith('assets/map/streets/')){
    const area=file.split('/')[3]!;
    if(area==="landmark")return {group:"streets/landmark",ref:[scale,landmarkSpecs.filter(row=>row.includes("\x60"+id+"\x60"))]};
    return {group:'streets/'+area,ref:[scale,streets.get(area),streets.get(id.replace(/-snow$/,'').replace(/-([b-d])$/,'-a'))]};
  }
  return {group:file.split('/').slice(1,3).join('/'),ref:[]};
}
// 常用 WebP 檔頭。這是尺寸篩查，完整解碼仍交給遊戲測試。
function dimensions(data:Buffer){
  if(data.length<30||data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WEBP')return;
  switch(data.toString('ascii',12,16)){
    case 'VP8X':return [1+data.readUIntLE(24,3),1+data.readUIntLE(27,3)];
    case 'VP8 ':return [data.readUInt16LE(26)&16383,data.readUInt16LE(28)&16383];
    case 'VP8L':return [1+(data.readUInt16LE(21)&16383),1+((data.readUInt32LE(21)>>>14)&16383)];
  }
}
const bySha=new Map<string,string[]>(), byFamily=new Map<string,string[]>();
const git=(...a:string[])=>execFileSync('git',a,{encoding:'utf8',maxBuffer:64*1024*1024}).trim().split('\n').filter(Boolean);
const owners=new Map<string,string[]>();
for(const ref of new Set(args.filter(a=>a.startsWith('--branch=')).map(a=>a.slice(9)))){
  if(!/^[\w./-]+$/.test(ref)||ref.startsWith('-'))throw Error('分支格式 '+ref);
  for(const file of git('diff','--no-renames','--diff-filter=AM','--name-only','origin/main...'+ref,'--','assets')){
    if(!/\.(webp|png|jpe?g|avif)$/i.test(file))continue;
    const b=owners.get(file)||[];b.push(ref);owners.set(file,b);
  }
}
// 把每個分支獨有的圖讀進記憶體，不改工作樹。同一路徑衝突就留給人判讀。
const overlays=new Map<string,Buffer>();
const include=(f:string)=>!f.startsWith('assets/ref/')||f.startsWith('assets/ref/cast070/');
if(args.includes('--include-open')){
  if(option('--decisions')) throw Error('簽核請到實際圖檔所在的工作樹執行');
  const local=new Set([...git('diff','--name-only','origin/main','--','assets'),...git('ls-files','--others','--exclude-standard','--','assets')]);
  const chosen=[...owners].filter(([file,refs])=>refs.length===1&&include(file)&&!local.has(file));
  for(let start=0;start<chosen.length;start+=32){
    const batch=chosen.slice(start,start+32);
    const input=batch.map(([file,refs])=>refs[0]+':'+file+'\n').join('');
    const buf=execFileSync('git',['cat-file','--batch'],{input,maxBuffer:128*1024*1024});
    let pos=0;
    for(const [file] of batch){
      const end=buf.indexOf(10,pos);
      const [,kind,size]=buf.toString('ascii',pos,end).split(' ');
      if(kind!=='blob'||!size)throw Error('讀不到分支原圖 '+file);
      pos=end+1;
      // 保留本機未追蹤的新圖。
      const data=buf.subarray(pos,pos+Number(size));
      if(!existsSync(file)||hash(readFileSync(file))!==hash(data))overlays.set(file,data);
      pos+=Number(size)+1;
    }
  }
}
const files=[...new Set([...list('assets/**/*.{webp,png,jpg,jpeg,avif}').filter(include),...overlays.keys()])].sort();
const inventory=files.map(file=>{
  const {group,ref}=identity(file), bytes=overlays.get(file)??readFileSync(file), sha=hash(bytes);
  const bucket=bySha.get(sha)||[];bucket.push(file);bySha.set(sha,bucket);
  if(group.startsWith('cast/')||group.startsWith('goods/')){
    const family=byFamily.get(group)||[];family.push(file+' '+sha);byFamily.set(group,family);
  }
  const dim=file.endsWith('.webp')?dimensions(bytes):undefined;
  let alert='';
  if(file.endsWith('.webp')&&!dim)alert='檔頭異常';
  if(group.startsWith('pages/')&&dim&&(dim[0]!==1080||dim[1]!==720||bytes.length>220000))alert='檢查插圖尺寸或容量';
  if(file.startsWith('assets/items/item-')&&dim){
    const side=dim[0]!;
    if(![256,512].includes(side)||side!==dim[1]||bytes.length>(side===512?80000:25000))alert='檢查物品尺寸或容量';
  }
  return {file,group,sha,ref,size:bytes.length,dim,alert};
});
const entries=inventory.map(({file,group,sha,ref,size,dim,alert})=>{
  const context=hash(JSON.stringify([style,group,ref,byFamily.get(group)]));
  const old=known.get(file);
  const state=!old?'new':old.sha!==sha?'image-changed':old.context!==context?'context-changed':old.status;
  const same=bySha.get(sha)!;
  return {file,group,sha,context,state,size,dim,alert,source:overlays.has(file)?owners.get(file)?.[0]:'local',identical:same.length>1?same.filter(x=>x!==file):[],reviewer:old?.reviewer,note:old?.note};
});
const current=new Map(entries.map(e=>[e.file,e]));
const missing=[...known.keys()].filter(file=>!current.has(file));
const report=(name:string,rows:unknown[])=>writeFileSync(join(out,name+'.jsonl'),rows.map(r=>JSON.stringify(r)+'\n').join(''));
mkdirSync(out,{recursive:true});
report('all',entries);
report('spec',entries.filter(e=>e.alert));
report('changes',entries.filter(e=>e.state==='context-changed'||e.state==='image-changed'||e.state==='review'));
report('missing',missing);report('duplicates',[...bySha].filter(([,v])=>v.length>1).map(([sha,paths])=>({sha,paths})));
report('queue',entries.filter(e=>e.state!=='pass').map(e=>({...e,branches:owners.get(e.file)||[]})).sort((a,b)=>a.group.localeCompare(b.group)||a.file.localeCompare(b.file)));
report('claimed',[...owners].sort().map(([file,refs])=>({file,refs,collision:refs.length>1,inWorkspace:existsSync(file)})));
console.log('張數',entries.length,'舊紀錄缺圖',missing.length,'同內容組數',[...bySha.values()].filter(v=>v.length>1).length,'分支領件',owners.size);
console.log(Object.fromEntries([...new Set(entries.map(e=>e.state))].map(k=>[k,entries.filter(e=>e.state===k).length])));
const input=option('--decisions');
if(input){
  const reviewer=option('--reviewer');
  if(!reviewer)throw Error('請指定 --reviewer');
  const seen=new Set<string>();
  const marks:Mark[]=JSON.parse(read(input));
  for(const m of marks){
    const e=current.get(m.file);
    if(!e||e.sha!==m.sha||e.context!==m.context||!['pass','review'].includes(m.status)||!m.note?.trim()||seen.has(m.file))throw Error('缺圖、版本變更、未填判斷或重複 '+m.file);
    seen.add(m.file);
  }
  report('verified',marks.sort((a,b)=>a.file.localeCompare(b.file)).map(({file,sha,context,status,note})=>({file,sha,context,status,note,reviewer})));
}
if(option('--board'))board(out,option('--board'),entries,overlays,Number(option('--page')||1));
if(option('--web'))coverage(option('--web'),out,entries,missing);
