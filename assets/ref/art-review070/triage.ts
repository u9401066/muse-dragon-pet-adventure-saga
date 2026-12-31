// 只同步已有人判讀的排程。改過原圖或用途時，不能直接沿用待修分級。
import {readFileSync, renameSync, writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';

type Entry = {file:string, state:string, sha:string, context:string, note:string, reviewer:string};
const read=(file:string)=>readFileSync(file,'utf8').trim().split(/\r?\n/);
const folder=process.argv[2];
if(!folder)throw Error('請指定 review.ts 的輸出資料夾');
const refresh=process.argv.includes('--sync');
// 同步只收現場掃描。既有報表可能來自舊版本或疊過其他分支，不能拿它取消待辦。
if(refresh){
  execFileSync(process.execPath,[join(import.meta.dir,'review.ts'),'--out',folder],{stdio:'inherit'});
  assert(!readFileSync(join(folder,'missing.jsonl'),'utf8').trim(),'清冊缺原圖，請先核對');
}
const current=new Map<string,Entry>();
for(const line of read(join(folder,'all.jsonl'))){
  const entry:Entry=JSON.parse(line);
  assert(entry.file&&!current.has(entry.file),'重複圖檔 '+entry.file);
  current.set(entry.file,entry);
}
// 每筆記錄只佔一行。保留既有人工作成的分級與幕名。
const fields=(line:string)=>line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s=>
  s.startsWith('"')&&s.endsWith('"')?s.slice(1,-1).replaceAll('""','"'):s);
const quoted=(text:string)=>'"'+text.replaceAll('"','""')+'"';
const first=new Set<string>();
for(const line of read(join(import.meta.dir,'first.csv')).slice(1)){
  const [file,sha,,note]=fields(line);
  assert(file&&!first.has(file)&&current.get(file)?.sha===sha&&current.get(file)?.note===note,'首批重複或評語已更新 '+file);
  first.add(file);
}
const totals=new Map<string,number>();
const path=join(import.meta.dir,'triage.csv'), [header,...queue]=read(path);
const output=[header!], stale:string[]=[];
for(const line of queue){
  const row=fields(line);
  const [group,tag,file,,,note,sha,context]=row;
  assert(row.length===12&&group&&file&&['優先','核對','等定稿'].includes(group));
  const item=current.get(file);
  assert.equal(tag==='首批',first.has(file));first.delete(file);
  current.delete(file);
  if(refresh && item?.state==='pass' && !tag)continue;
  if(!item || item.state!=='review' || item.sha!==sha || item.context!==context || (!refresh && item.note!==note)){
    stale.push(file);continue;
  }
  if(refresh){
    assert(item.note?.trim()&&item.reviewer?.trim()&&!/[\r\n]/.test(item.note+item.reviewer),'缺複核紀錄或跨行 '+file);
    row[5]=item.note;row[8]=item.reviewer;
    output.push(row.map((s,i)=>i===5||/[",]/.test(s)?quoted(s):s).join(','));
  }
  totals.set(group,(totals.get(group)??0)+1);
}
assert.equal(first.size,0);
for(const item of current.values())if(item.state!=='pass')stale.push(item.file);
assert(!stale.length,'清冊重複、缺漏或版本變更，請逐項核對，共 '+stale.length+' 筆\n'+stale.slice(0,20).join('\n'));
if(refresh){
  const tmp=path+'.'+process.pid+'.tmp';
  writeFileSync(tmp,'\uFEFF'+output.join('\n')+'\n',{flag:'wx'});
  renameSync(tmp,path);
  console.log('已從待辦移除通過項目',queue.length+1-output.length,'張');
}
console.log(Object.fromEntries(totals));
