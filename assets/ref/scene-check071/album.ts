/** 打開地圖時可用同一清冊比對實景。只輸出本機單一 HTML，不需要網站或登入。 */
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import type {inspect} from './contract.ts';
const [, ,dir,pics]=process.argv;
if(!dir||!pics)throw Error('請給掃描結果與實景截圖資料夾');
const {cases}=JSON.parse(readFileSync(join(dir,'scenes.json'),'utf8')) as {cases: ReturnType<typeof inspect>[]};
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pages=cases.filter((_,i)=>i%2===0).map(s=>{
  const name=esc(s.name),id=esc(s.scene),shot=join(pics,s.scene.replace('/','_')+'.jpg');
  const img=existsSync(shot)?'<img loading="lazy" alt="'+name+'" src="data:image/jpeg;base64,'+readFileSync(shot).toString('base64')+'">':'<p>未拍攝</p>';
  const rows=s.places.map(p=>'<tr><td>'+esc(p.name)+'<br><small>'+esc(p.id)+'</small></td><td>'+p.at.join(', ')+'</td><td>'+p.base+'</td><td>'+(p.stand?.join(', ')??'待查')+'</td></tr>').join('');
  return '<article><h2>'+name+'</h2><small>'+id+'</small>'+img+'<details><summary>初始擺位 · '+s.places.length+' 件</summary><table><tr><th>物件</th><th>格位</th><th>基線</th><th>可站點</th></tr>'+rows+'</table></details></article>';
});
writeFileSync(join(dir,'album.html'),`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>歸名物語 ‧ 場景審查</title>
<style>body{margin:4%;background:#f5efdd;color:#332414;font:16px/1.6 system-ui}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,350px),1fr));gap:22px;align-items:start}article{padding:16px;border:1px solid #cebe9f;border-radius:12px;background:#fffaf1}h2{margin:0}img{display:block;width:100%;max-width:390px;margin:12px auto;border-radius:6px}input{padding:12px;width:min(85%,350px);font:inherit}summary{cursor:pointer;color:#862e19}small{overflow-wrap:anywhere}table{width:100%;font-size:13px;text-align:left}td{border-top:1px solid #cebe9f}header{position:sticky;top:0;background:#f5efdd;padding:10px 0}</style>
<h1>歸名物語 ‧ 場景審查</h1><p>引擎測試畫面，390 × 760。每張取進場視角，不含操作介面與任務進度。點開擺位表可核對基礎配置。格位為欄、列，基線與可站點以世界像素表示。截圖不代表已驗收。</p>
<header><input type="search" placeholder="找場景、人物、物件或代號" aria-label="搜尋"><span></span></header><main>${pages.join('')}</main>
<script>const input=document.querySelector('input');function update(){let n=0;for(const a of document.querySelectorAll('article')){a.hidden=!a.textContent.toLowerCase().includes(input.value.trim().toLowerCase());if(!a.hidden)n++}document.querySelector('span').textContent='　'+n+' 處'}input.oninput=update;update()</script></html>`);
