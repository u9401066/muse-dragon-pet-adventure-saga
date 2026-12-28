// 串接原畫、參考檔與場景掃描。檔案換版便列出缺口，舊評語不得直接沿用。
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
const dest=process.argv[2]
if(!dest)throw Error('請提供 scan.ts 的輸出目錄')
const parse=(path:string)=>readFileSync(path,'utf8').trim().split('\n').filter(Boolean).map(s=>JSON.parse(s))
const files=new Set(execFileSync('git',['ls-files','-z'],{encoding:'utf8',maxBuffer:32*1024*1024}).split('\0').filter(p=>/\.(webp|jpe?g|png|svg|gif|avif|bmp|ico|tiff?)$/i.test(p)))
const rows=[...parse(join(dest,'all.jsonl')),...parse(join(import.meta.dir,'references.ndjson'))]
const bad:string[]=[]
for(const x of rows){
 if(!files.delete(x.file)||!x.note||!['pass','review',undefined].includes(x.state)||(!x.state&&!x.use)||Bun.SHA256.hash(readFileSync(x.file),'hex')!==x.sha)bad.push(x.file)
}
if(files.size||bad.length)throw Error('新增、重列、未審或版本變動，請複核\n'+[...files,...bad].join('\n'))
const quote=(s:string)=>'"'+s.replaceAll('"','""')+'"'
const csv=[['檔案','狀態','顯示另驗','觀察','審查者','SHA-256','用途版本'],...rows.map(r=>[r.file,r.use??(r.state==='pass'?'原圖通過':'待複查'),r.note.includes('僅紙邊')?'紙邊':'',r.note,r.reviewer??'Codex 團隊',r.sha,r.context??''])].map(row=>row.map(quote).join(','))
writeFileSync(join(dest,'complete.csv'),'\ufeff'+csv.join('\r\n')+'\r\n')
console.log('已逐檔核對',rows.length,'張')
