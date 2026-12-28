// 從玩家實際章回順序找要回讀的段落。詞頻只用來找線索，不評文筆。
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const read=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
const root='src/content'
export function source(id:string){
 const files=['quests','story','roads'].map(dir=>join(root,dir,id+'.json')).filter(existsSync)
 if(files.length!==1)throw Error('缺幕或撞名 '+id)
 return files[0]!
}
export function run(){
 const seen=new Set<string>(), out:string[][]=[['年級','章','次序','幕','標題','敘事節點','帳務','核對動作','同段出現','回讀節點','節錄']]
 for(const v of read(root+'/novel.json'))for(const c of v.main)for(const [i,l] of c.leaves.entries()){
  if(seen.has(l.id))throw Error('重列 '+l.id)
  seen.add(l.id)
  const nodes=Object.entries<any>(read(source(l.id)).nodes).filter(([,n])=>['line','narration','tale'].includes(n.type)&&n.text)
  if(!nodes.length)throw Error(l.id)
  const ledger=/(?<!蚊)帳(?!篷|幕|棚|房裡睡)|簿|名冊|清冊|收據|支出|存糧|進貨|欠條|總數|收支|對單|單據|庫存/
  const check=/核對|對一對|對不起來|對得起來|對不上|對不對得上|對照|再算|重算|算出|加起來|算一算|算了算|算錯|算過|數一數|數了數|數過|清點|點收|簽名|代簽|登記|逐筆|逐項|查一查|一筆一筆|一行一行|一張一張|一頁一頁/
  const a=nodes.filter(([,n])=>ledger.test(n.text)), b=nodes.filter(([,n])=>check.test(n.text))
  const both=a.filter(([,n])=>check.test(n.text))
  const sample=(both[0]||a[0]||b[0])?.[1]?.text||''
  out.push([v.volume,c.title,i+1,l.id,l.title,nodes.length,a.length,b.length,both.length,both.map(([k])=>k).join('、'),sample.replace(/\s+/g,' ').slice(0,84)].map(String))
 }
 return out
}
if(import.meta.main){
 const out=run()
 const records=readFileSync(join(import.meta.dir,'edits.jsonl'),'utf8').trim().split('\n').map(s=>JSON.parse(s))
 const notes=new Map<string,any>(records.map(r=>[r.id,r]))
 if(notes.size!==records.length)throw Error('有重複紀錄')
 out[0]!.splice(5,0,'抽掉奇幻是否成立','關鍵節點','判斷依據')
 const counts:Record<string,number>={}
 for(const row of out.slice(1)){
   const id=row[3]!,r=notes.get(id),path=source(id)
   const ok=r&&Bun.SHA256.hash(readFileSync(path),'hex')===r.sha
   const state=ok?r.verdict:'待重讀'
   if(ok&&(!['成立','不成立','部分成立'].includes(state)||!read(path).nodes[r.node]||!r.reason))throw Error('請核對 '+id)
   row.splice(5,0,state,ok?r.node:'',ok?r.reason:'')
   counts[state]=(counts[state]??0)+1
   notes.delete(id)
 }
 console.log(counts,'已移出主線',[...notes.keys()])
 const csv=out.map(row=>row.map(x=>'"'+x.replaceAll('"','""')+'"').join(',')).join('\n')
 writeFileSync(process.argv[2]||join(import.meta.dir,'acts.csv'),'\ufeff'+csv+'\n')
 console.log('已讀',out.length-1,'幕')
}
