// 不內嵌原畫，供製作、劇本、美術共用同一份可離線查詢的清冊。
type Entry={file:string;state:string;group:string;sha:string;context:string;alert:string;reviewer?:string|undefined;note?:string|undefined};
export function indexPage(rows:Entry[],walks:number,checked:number) {
  const data=JSON.stringify(rows.map(r=>[r.file,r.state,r.group,r.reviewer??'',r.note??'',r.alert,r.sha,r.context])).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>洛恩王國｜美術清冊</title><style>
body{max-width:1080px;margin:0 auto;padding:4vw;color:#302c21;background:#f5f0e5;font:16px/1.6 system-ui}
header{border-top:6px solid #334f46;padding-top:16px}h1{font:700 28px serif;margin:3px 0}small,summary{font-size:14px;color:#5e5848;overflow-wrap:anywhere}
button,select,input{padding:8px 10px;font:inherit;border:1px solid #a6997b;background:#fffaf0;color:inherit;border-radius:5px;max-width:100%;box-sizing:border-box}
button,select,summary{cursor:pointer}button:disabled{opacity:.5}nav,#stats{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0}
.active{color:#fffaf0;background:#334f46}article{border-top:1px solid #c1b8a4;padding:12px 0;overflow-wrap:anywhere}strong{font-weight:600}
b{color:#30534a}b[data-state=review]{color:#963c24}p{margin:4px 0}input{flex-grow:1}#msg{align-self:center}code{font-size:13px}
</style><header><small>洛恩王國　／　開發紀錄</small><h1>美術清冊</h1>
<p>原畫共 ${rows.length} 張。行走動畫另按角色與造型計算，${walks} 組中有 ${checked} 組完成播放審查。實景擺位另見場景表。</p>
<small>「初篩」只核對縮圖風格。通過原畫後，動作、穿戴、遮擋及實際入包仍要分開驗證。版本有變時，舊評語只供對照。</small></header>
<div id="stats"></div><nav><select id="group" aria-label="素材目錄"></select><input id="find" type="search" aria-label="搜尋" placeholder="檔名、角色代號、審查人或意見"></nav>
<nav><button id="prev">上一頁</button><button id="next">下一頁</button><span id="msg"></span></nav>
<main id="list"></main>
<script>const rows=${data},$=id=>document.getElementById(id);
const labels={review:'待複查',screened:'初篩',new:'未審','image-changed':'原畫有改','context-changed':'設定有改',pass:'通過'};
const section=r=>r[0].split('/')[1],buttons=new Map;
let state=rows.some(r=>r[1]==='review')?'review':'',page=0;
for(const key of ['',...Object.keys(labels)]){const count=key?rows.filter(r=>r[1]===key).length:rows.length;
if(!count)continue;const button=document.createElement('button');button.textContent=(labels[key]||'全部')+' '+count;
button.onclick=()=>{state=key;reset()};buttons.set(key,button);$('stats').append(button)}
$('group').add(new Option('全部目錄',''));for(const v of [...new Set(rows.map(section))].sort())$('group').add(new Option(v,v));
function reset(){page=0;draw()}
function draw(){const term=$('find').value.toLowerCase().trim(),group=$('group').value;
const filtered=rows.filter(r=>(!state||r[1]===state)&&(!group||section(r)===group)&&(!term||r.join(' ').toLowerCase().includes(term)));
for(const [k,b] of buttons)b.classList.toggle('active',k===state);
$('list').replaceChildren();$('msg').textContent=filtered.length+' 筆　'+(page+1)+' / '+Math.max(1,Math.ceil(filtered.length/40))+' 頁';
$('prev').disabled=page===0;$('next').disabled=(page+1)*40>=filtered.length;
function line(el,tag,value){const child=document.createElement(tag);child.textContent=value;el.append(child);return child}
for(const [file,s,g,by,note,alert,sha,context] of filtered.slice(page*40,(page+1)*40)){
const card=line($('list'),'article','');line(card,'b',labels[s]+'　').dataset.state=s;
line(card,'strong',file);line(card,'p',note||'尚無評語');if(alert)line(card,'p',alert);
const detail=line(card,'details','');line(detail,'summary',[by||'尚未登錄',g,sha.slice(0,10)].join('　'));
line(detail,'code','原圖 '+sha+'　設定 '+context)}}
$('group').onchange=reset;$('find').oninput=reset;$('prev').onclick=()=>{--page;draw()};$('next').onclick=()=>{++page;draw()};draw()</script></html>`;
}
