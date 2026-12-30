import {writeFileSync} from 'node:fs';
export function runAudit(scans:{url:string, run:(a:Buffer,w:number,h:number)=>void}[], image:(url:string)=>{w:number,h:number},
  magick:string, rows:string[][], bad:string[]) {
  for(let i=0;i<scans.length;i+=12) {
    const work=scans.slice(i,i+12);
    const {exitCode,stdout}=Bun.spawnSync([magick,'-limit','thread','1',...work.map(s=>s.url),'-alpha','extract','-depth','8','gray:-']);
    if(exitCode)throw Error('透明度讀取失敗 '+work[0]!.url);
    let p=0;
    for(const {url,run} of work) {
      const {w,h}=image(url);
      run(stdout.subarray(p,p+w*h),w,h);
      p+=w*h;
    }
    if(p!==stdout.length)throw Error('透明度資料長度不符');
  }
  rows.sort((a,b)=>Number(b[7])-Number(a[7]) || (a[1]!<b[1]!?-1:a[1]===b[1]?0:1));
  const header=['分類','角色或圖格','來源','整張原圖','格數或掛點數','取樣區或可見範圍','圖格或中間畫布','兩倍畫素需求比'];
  writeFileSync(import.meta.dir+'/actors.tsv',[header,...rows].map(r=>r.join('\t')+'\n').join(''));
  console.log(new Set(rows.map(r=>r[2])).size+' 張圖，'+rows.length+' 筆，最高需求比 '+rows[0]![7]+'，需複查 '+bad.length+' 筆');
  if(bad.length){console.error(bad.join('\n'));process.exitCode=1;}
}
