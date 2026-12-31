import { renderToStaticMarkup } from 'react-dom/server';
import { sceneInk } from '../../../src/ui/scene-ink.ts';
import { indexPage } from './index-page.ts';
import { dimensions } from '../../../scripts/webp.ts';
import { roadVisits } from '../../../src/content/road-visits.ts';
import { roadNotes } from '../../../src/content/road-notes.ts';
import { choices } from '../../../src/ui/road/Explore.tsx';
import { imageFor, boundsFor } from '../../maps/ways085/sheet.ts';
import { motions, motionBoard } from './motion.ts';
import { apply, section, verify, type Mark } from './record.ts';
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
// 55e4bd76 只取消了敘事字數上限。沿用舊清冊這一條的比對字串，不改寫規則本身，
// 其他美術、聲音、敘事設定或圖對應的原文有變，仍照常複驗。
const visualRules=read('docs/style.md').replace(
  '保留 WORLD §6 的分級與閱讀題規則；故事沒有字數上限。',
  '保留 WORLD §6 的字數、分級與閱讀題規則。');
const style=hash(read('assets/ART-DIRECTION.md')+visualRules);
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
const origin=new Map<string,string>(),snapshots=new Map<string,string>();
const known=new Map<string,Mark>();
for(const p of list(base+'/*.jsonl')){
  snapshots.set(p,read(p));
  for(const line of snapshots.get(p)!.trim().split('\n').filter(Boolean)){
    const mark:Mark=JSON.parse(line);
    if(known.has(mark.file))throw Error('重複紀錄 '+mark.file);
    known.set(mark.file,mark);origin.set(mark.file,p);
  }
}
// 路上的物件、翻開後的圖、手札共用同一張原圖。只重審線索或配置變動的站。
const wayArt = new Map(roadVisits.map(stop => {
  const url = imageFor.get(stop.id)!;
  return [basename(url), {
    group: 'ways085/' + stop.region,
    ref: [scale, stop, roadNotes.get(stop.id), choices[stop.id], boundsFor.get(url)],
  }] as const;
}));
// 只讓靠正文暈邊驗收的圖跟著樣式重驗。原圖及刻字仍各自核對。
const paperEdge=read('assets/ui/kit.css').match(/\/\* 正文紙緣。[^]*?正文紙緣結束 \*\//)?.[0] ?? '';
function identity(file:string) {
  const id=basename(file).replace(/\.[^.]+$/,'');
  if(file.startsWith('assets/maps/ways085/'))
    return wayArt.get(basename(file)) ?? {group:'ways085/未配置',ref:[]};
  if(file.includes('/portraits/')||file.includes('/map/npc-')){
    const actor=file.includes('/portraits/')?id.replace(/-[^-]+$/,''):id.slice(4).replace(/-(side|back|left)$/,'');
    return {group:'cast/'+actor,ref:[scale,actors.get(actor==='ollie-boy'?'ollie':actor)]};
  }
  if(file.startsWith('assets/scenes/')){
    const [chapter,node]=id.split('--');
    // 題圖由底圖與對應的圖層組成。動到一題的數字或圖形，只重驗這張。
    const ink=sceneInk(file,(source,at)=>{
      const node=scripts.get(source)?.[at] as {type:string;prompt?:string;text?:string}|undefined;
      return node?.type==='choice'?node.prompt:node?.type==='passage'?node.text:undefined;
    });
    const layer=ink ? [ink.alt, renderToStaticMarkup(ink.ink)] : [];
    if(known.get(file)?.paperEdge)layer.push(hash(paperEdge));
    return {group:'pages/'+chapter,ref:[scenes.get(id),scripts.get(chapter!)?.[node!],...layer]};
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
// 同一路徑可能只是前一批圖被後續分支帶入。比對 blob 後才分派，不重審相同版本。
const variants=new Map<string,Map<string,string[]>>();
const shared=[...owners].filter(([,refs])=>refs.length>1);
for(const ref of new Set(shared.flatMap(([,refs])=>refs))){
  const paths=shared.filter(([,refs])=>refs.includes(ref)).map(([file])=>file);
  for(let i=0;i<paths.length;i+=100){
    for(const line of git('ls-tree','-r',ref,'--',...paths.slice(i,i+100))){
      const [meta,file]=line.split('\t'),blob=meta?.split(' ')[2];
      if(!file||!blob)throw Error('無法比對分支圖檔 '+line);
      const versions=variants.get(file)??new Map<string,string[]>();
      versions.set(blob,[...(versions.get(blob)??[]),ref]);variants.set(file,versions);
    }
  }
}
const sameBranchArt=(file:string,refs:string[])=>{
  const versions=variants.get(file);
  return refs.length===1||!!versions&&versions.size===1&&[...versions.values()][0]?.length===refs.length;
};
// 把每個分支獨有的圖讀進記憶體，不改工作樹。同一路徑衝突就留給人判讀。
const overlays=new Map<string,Buffer>();
const include=(f:string)=>!f.startsWith('assets/ref/')||f.startsWith('assets/ref/cast070/');
if(args.includes('--include-open')){
  if(option('--decisions') || option('--motion-decisions') || args.includes('--apply')) throw Error('簽核請到實際圖檔所在的工作樹執行');
  const local=new Set([...git('diff','--name-only','origin/main','--','assets'),...git('ls-files','--others','--exclude-standard','--','assets')]);
  const chosen=[...owners].filter(([file,refs])=>sameBranchArt(file,refs)&&include(file)&&!local.has(file));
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
report('claimed',[...owners].sort().map(([file,refs])=>({file,refs,collision:!sameBranchArt(file,refs),shared:refs.length>1&&sameBranchArt(file,refs),inWorkspace:existsSync(file)})));
console.log('張數',entries.length,'舊紀錄缺圖',missing.length,'同內容組數',[...bySha.values()].filter(v=>v.length>1).length,'分支領件',owners.size);
console.log(Object.fromEntries([...new Set(entries.map(e=>e.state))].map(k=>[k,entries.filter(e=>e.state===k).length])));
const motionFile='assets/ref/art-review070/motion.jsonl', motionKnown=new Map<string,Mark>();
snapshots.set(motionFile,read(motionFile));
for(const line of snapshots.get(motionFile)!.split('\n').filter(Boolean)){
  const mark:Mark=JSON.parse(line);
  if(motionKnown.has(mark.file))throw Error('重複動態紀錄 '+mark.file);
  motionKnown.set(mark.file,mark);
}
const anim=motions(entries,motionKnown);
report('motion',anim);
writeFileSync(join(out,'index.html'),indexPage(entries,anim.length,anim.filter(e=>e.state==='pass').length));
report('motion-queue',anim.filter(e=>e.state!=='pass'));
report('motion-missing',[...motionKnown.keys()].filter(file=>!anim.some(e=>e.file===file)));
report('screen-queue',entries.filter(e=>!['pass','review','screened'].includes(e.state)));
console.log('行走組數',anim.length,'播放已審',anim.filter(e=>e.state==='pass').length);
if(args.includes('--motion-board'))writeFileSync(join(out,'motion.html'),motionBoard(anim,overlays));
const input=option('--decisions'), play=option('--motion-decisions');
if(input&&play)throw Error('原圖及播放請分開登錄');
if(args.includes('--apply')&&!input&&!play)throw Error('請先提供本批審查清單');
if(input||play){
  const marks=verify(read(input||play),option('--reviewer'),play?anim:entries,!!play,args.includes('--reopen'));
  if(!play)for(const mark of marks)if(known.get(mark.file)?.paperEdge)mark.paperEdge=true;
  if(play&&marks.some(m=>m.status==='pass'&&anim.some(e=>e.file===m.file&&e.alert)))throw Error('分格錯誤不能通過');
  report(play?'motion-verified':'verified',marks);
  if(args.includes('--apply')){
    apply(marks,file=>play?motionFile:origin.get(file)??join(base,section(file)+'.jsonl'),snapshots);
    console.log('已登錄',marks.length,'筆。請再執行一次以更新報表。');
  }
}
if(option('--board'))board(out,option('--board'),entries,overlays,Number(option('--page')||1));
if(option('--web'))coverage(option('--web'),out,entries,missing);
