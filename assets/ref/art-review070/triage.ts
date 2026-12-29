// 檢查既有人工結論是否仍對應這個版本，絕不以關鍵字替作品評分。
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {join} from 'node:path';
const read=(file:string)=>readFileSync(file,'utf8').trim().split(/\r?\n/);
const folder=process.argv[2];
if(!folder)throw Error('請指定 review.ts 的輸出資料夾');
const current=new Map<string,{state:string,sha:string,context:string,note:string}>();
for(const line of read(join(folder,'all.jsonl'))){
 const entry=JSON.parse(line);
 if(entry.state!=='pass')current.set(entry.file,entry);
}
// 每筆記錄只佔一行。原圖與用途相同時，也要讓核對原因跟上最新評語。
const fields=(line:string)=>line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s=>
 s.startsWith('"')&&s.endsWith('"')?s.slice(1,-1).replaceAll('""','"'):s);
const first=new Set<string>();
for(const line of read(join(import.meta.dir,'first.csv')).slice(1)){
 const [file,sha,,note]=fields(line);
 assert(file&&!first.has(file)&&current.get(file)?.sha===sha&&current.get(file)?.note===note,'首批重複或評語已更新 '+file);
 first.add(file);
}
const totals=new Map<string,number>();
const stale:string[]=[];
for(const line of read(join(import.meta.dir,'triage.csv')).slice(1)){
 const [group,tag,file,,,note,sha,context]=fields(line);
 assert(group&&file&&['優先','核對','等定稿'].includes(group));
 const item=current.get(file);
 if(!item||item.state!=='review'||item.sha!==sha||item.context!==context||item.note!==note)stale.push(file);
 assert.equal(tag==='首批',first.has(file));first.delete(file);
 totals.set(group,(totals.get(group)??0)+1);
 current.delete(file);
}
assert.equal(first.size,0);
assert.deepEqual([...current.keys(),...stale],[],'清冊重複、缺漏或版本變更，請更新對應列');
console.log(Object.fromEntries(totals));
