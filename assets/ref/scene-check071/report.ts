/** 把巡檢結果帶到同一頁。只讀已產生的報告及清冊上的本機圖檔，不回寫任何簽核。 */
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';

const root=process.argv[2];
if(!root)throw Error('請指定 scan.ts 的輸出資料夾');
const option=(k:string)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
const read=(file:string)=>readFileSync(file,'utf8');
const json=(file:string)=>JSON.parse(read(file));
const lines=(name:string)=>read(join(root,name+'.jsonl')).split('\n').filter(Boolean).map(t=>JSON.parse(t));
const escape=(s:unknown)=>Bun.escapeHTML(String(s??'—'));
const images=lines('all'), motion=lines('motion');
const refs:Record<string,string[]>=json(join(root,'by-file.json'));
const pending=images.filter(r=>r.state!=='pass'), used=pending.filter(r=>refs[r.file]);
const queue=json(join(root,'recheck.json')), snapshot=json(join(root,'snapshot.json'));
const scenes=json(join(root,'scenes.json')).cases;
const placeNames=new Map(scenes.map(s=>[s.scene,s.name]));
const show=(id:string)=>String(placeNames.get(id.split('/').slice(0,2).join('/'))??'')+' '+id;
const table=(labels:string[],rows:unknown[][])=>'<div class="wide"><table><thead><tr>'+labels.map(t=>'<th>'+escape(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+escape(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const stats=(n:number,title:string)=>'<article><b>'+n.toLocaleString('en-US')+'</b>'+title+'</article>';
function thumbnail(file:string,sha:string){
  if(!file.startsWith('assets/')||!file.endsWith('.webp')||!resolve(file).startsWith(resolve('assets')+'/'))return '';
  try{
    const b=readFileSync(file);
    if(createHash('sha256').update(b).digest('hex')!==sha)return '圖已更新，請重新掃描';
    return '<img alt="" loading="lazy" src="data:image/webp;base64,'+b.toString('base64')+'">';
  }catch{return '本機沒有相符的圖';}
}
const play=option('play'), roads=option('roads');
function performancePage(file:string){
  const {complete,config,rows,pending,failures}=json(file);
  const failed=rows.flatMap(r=>r.failed.map(f=>[r.name,f.status,f.file,(refs[f.file.replace(/^img\//,'assets/')]??[]).map(show).join('、')||'需查圖包或雜湊檔名']));
  return '<h2>試玩與素材載入</h2><p>Chromium 模擬 390 × 844，像素比 '+escape(config.dpr)+'。'+
    (config.slow===1?'未降速。':'CPU 降速 '+escape(config.slow)+' 倍。')+(complete?'已走完流程。':'流程中斷。')+
    '失敗 '+escape(failures)+' 筆，未完成 '+escape(pending)+' 筆。'+(config.readyLimit?'本次試設 '+escape(config.readyLimit)+' 毫秒為等候提醒。':'未設等候上限。')+'</p>'+
    table(['步驟','可操作 ms','等候','長幀數','最長幀 ms','最長工作 ms','全黑 ms','貼圖 MiB','請求','重複','取消','失敗','工作／黑幕／貼圖'],rows.map(r=>[r.name,r.readyMs,r.readyMs==null||!config.readyLimit?null:r.readyMs>config.readyLimit?'超標':'通過',r.longFrames,r.worstFrameMs,r.longestTaskMs,r.blackMs,r.peakMiB,r.files,r.repeats,r.cancelled,r.failed.length,r.ok===null?null:r.ok?'通過':'超標']))+
    '<small>未量測欄位以破折號標示。長幀、主執行緒長工作各以 50 ms 為門檻。重複網址可能命中快取，無法據此認定重複下載。自動操作和測試機負載也會影響時間。圖包內缺檔及解碼另驗。</small>'+
    (failed.length?table(['階段','錯誤','檔案','影響場景'],failed):'');
}
const report=`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>歸名物語｜開發巡檢</title><style>
*{box-sizing:border-box}body{margin:auto;max-width:1180px;background:#f6f3eb;color:#203e38;font:16px/1.6 system-ui;padding:24px}h1{margin:.2em 0;font-family:serif}h2{margin-top:1.6em}header{border-top:5px solid #20635a;padding:12px 0}section{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(148px,1fr))}article,details,.wide{background:#fffdfa;border:1px solid #dad7ca;border-radius:9px;padding:13px}article b{display:block;font-size:28px}small{display:block;margin-top:.8em;color:#566660}input{width:100%;padding:13px;font-size:16px;border:1px solid #9eaa98;border-radius:7px}summary{cursor:pointer;font-weight:600}details{margin:9px 0;overflow-wrap:anywhere}img{max-width:125px;max-height:145px;float:left;margin:8px 18px 8px 0}details:after{content:"";display:block;clear:both}.wide,pre{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px}td,th{text-align:left;vertical-align:top;min-width:65px;padding:8px;border-bottom:1px solid #eee6d6}th{background:#e1ebe1}td:first-child{min-width:165px}pre{font-size:14px;line-height:1.7}a{color:#935010}nav{display:flex;flex-wrap:wrap;gap:15px} @media(max-width:540px){body{padding:14px}h1{font-size:23px}}
</style><header><small>歸名物語　／　開發用</small><h1>城鎮、道路與素材巡檢</h1>
<nav><a href="#pictures">查原圖與場景</a><a href="#play">試玩</a><a href="#road">試鋪</a><a href="#list">複驗清單</a></nav></header>
<section>${stats(images.length,'列管原圖')}${stats(images.length-pending.length,'原圖通過')}${stats(pending.length,'未通過或待查')}${stats(motion.filter(r=>r.state==='pass').length,'已審步態，共 '+motion.length+' 組')}${stats(Object.keys(refs).length,'連到城鎮的圖')}${stats(used.length,'其中須回看的原圖')}</section>
<p>盤點 ${scenes.length} 個室內外前後狀態、${Object.keys(snapshot.variants).length} 筆任務與痕跡。從出生點無法走到的出口共 ${scenes.flatMap(s=>s.gates.filter(g=>!g.reachable)).length} 處。走得通仍須看實景。</p>
<h2 id="pictures">查原圖與場景</h2><p>一張原圖只列一次，展開可查所有使用位置。輸入圖名、地區或任務代號會一併篩選下方複驗清單。</p>
<input type="search" aria-label="搜尋圖檔或場景" placeholder="例如三燈港、two-cups、田地">
${used.map(r=>'<details data-filter><summary>'+escape(r.file.split('/').pop())+'　'+refs[r.file]!.length+' 處</summary>'+thumbnail(r.file,r.sha)+'<p>'+escape(r.note||r.state)+'</p><small>'+escape(r.file)+'</small><ul>'+refs[r.file]!.map(s=>'<li>'+escape(show(s))+'</li>').join('')+'</ul></details>').join('')}
<div id="play">${play?performancePage(play):'未附試玩紀錄。'}</div>
<h2 id="road">路網試鋪</h2>${roads?'<details><summary>旅程與原故事里程</summary><pre>'+escape(read(roads))+'</pre></details>':'未附試鋪紀錄。'}
<h2 id="list">待複驗的場景與任務（${queue.length}）</h2>
${table(['地點與狀態','原因','物件','圖檔'],queue.map(r=>[show(r.scene),r.why.join('、'),r.objects.join('、'),r.files.join('、')]))}
<script>document.querySelector('input').oninput=e=>{const q=e.target.value.toLowerCase().trim();for(const row of document.querySelectorAll('[data-filter],#list+.wide tbody tr'))row.hidden=!row.textContent.toLowerCase().includes(q)}</script></html>`;
writeFileSync(join(root,'desk.html'),report);
console.log('報告已寫入',join(root,'desk.html'));
