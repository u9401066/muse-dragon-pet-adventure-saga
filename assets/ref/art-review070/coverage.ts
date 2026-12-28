import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Entry = {
  file:string, sha:string, state:string, reviewer?:string, note?:string, source:string, group:string
};

// 對照已審圖與實際建置內容。檔名可能被打包器改寫，同一張圖也可能只留一份。
export function coverage(web:string, out:string, entries:Entry[], missing:string[]) {
  if (!existsSync(join(web,'index.html'))) throw Error('找不到網頁入口，請先執行 bun run web');
  const files=new Map<string,string[]>();
  for(const file of new Bun.Glob('**/*.{webp,png,jpg,jpeg,avif}').scanSync({cwd:web,onlyFiles:true})){
    const sha=createHash('sha256').update(readFileSync(join(web,file))).digest('hex');
    const paths=files.get(sha)??[];
    paths.push(file);
    files.set(sha,paths);
  }
  const rows=entries.filter(e=>e.reviewer).map(e=>{
    const paths=(files.get(e.sha)??[]).sort();
    const sourceOnly=e.file.startsWith('assets/ref/');
    const bundle=paths.length?(sourceOnly?'參考圖入包':'已入包'):(sourceOnly?'只供參考':'未找到相同圖檔');
    return {...e,bundle,paths};
  });
  const states:Record<string,string>={pass:'通過',screened:'縮圖初篩',review:'待複查','image-changed':'原圖已改','context-changed':'設定已改'};
  const csv=[
    ['群組','圖檔','審查結果','網頁建置','審查意見','審查者','圖檔來源','SHA-256','網頁路徑'],
    ...rows.map(r=>[r.group,r.file,states[r.state]??r.state,r.bundle,r.note??'',r.reviewer!,r.source,r.sha,r.paths.join('、')]),
    ...missing.map(file=>['',file,'缺原圖','無法比對','','','','','']),
  ];
  const quote=(s:string)=>'"'+(/^[=+@\-\t\r]/.test(s)?"'":"")+s.replaceAll('"','""')+'"';
  writeFileSync(join(out,'coverage.csv'),'\ufeff'+csv.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n');
  console.log('已審圖檔與網頁版本比對',rows.length,'筆，缺原圖',missing.length,'張');
  for(const status of new Set(rows.map(e=>e.bundle)))console.log(status,rows.filter(e=>e.bundle===status).length);
}
