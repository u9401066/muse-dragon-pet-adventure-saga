import type { inspect } from './catalog.ts';
import type { habitats } from './habitats.ts';

/** 自包含的交班頁。資料先跳脫成純文字，離線閱讀不會要求網路、字型或 GitHub 登入。 */
const escape = (value: string) => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function render({rows,stats,problems}: ReturnType<typeof inspect>, points: ReturnType<typeof habitats>) {
  const groups = [...new Set(rows.map(row => row.group))], flagged = points.filter(p => p.review);
  const lines = (files:readonly string[]) => files.map(file => '<code>'+escape(file)+'</code>').join('');
  const metrics = [[stats.entries,'遊戲入口檔'],[stats.checks,'相關測試檔'],[stats.tools,'開發工具']];
  return `<!doctype html><html lang="zh-Hant-TW"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>歸名物語｜開發清冊</title><style>
*{box-sizing:border-box}body{margin:0;background:#f6f3eb;color:#213d38;font:16px/1.65 system-ui,sans-serif}
main,header>div{width:min(1080px,91%);margin:auto}header{background:#113934;color:#fffcf2;border-bottom:4px solid #c79759}
header>div{padding:38px 0 32px;display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap}
small{letter-spacing:.14em;color:#e7c591}h1,h2,b{font-family:serif}h1{font-size:clamp(29px,4.6vw,45px);margin:5px 0;letter-spacing:.06em;line-height:1.3}p{margin:6px 0}
aside{display:flex;gap:clamp(15px,4vw,46px)}aside span{font-size:14px;color:#c7e2d8}b{display:block;font-size:29px;line-height:1.4;color:white}
main{padding:18px 0 50px}input,button{font:inherit;color:inherit;border:1px solid #bfcac0;background:#fffdf7;border-radius:6px;padding:9px 15px}
input{display:block;width:100%;margin:20px 0 12px}button,summary{cursor:pointer}button[aria-pressed=true]{background:#20564d;color:white;border-color:#20564d}
nav{display:flex;flex-wrap:wrap;gap:7px}summary{font-weight:600;letter-spacing:.02em}details{border-block-start:1px solid #dcd7c9;padding:12px 1px}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(425px,100%),1fr));gap:16px;align-items:start}
article{border:1px solid #ded7c6;border-top:3px solid #638978;background:#fffefa;border-radius:4px;padding:20px 22px 5px}
article small{font-size:13px;color:#617771;letter-spacing:.04em}h2{font-size:23px;margin:7px 0}article p{min-height:3.3em}
.next{background:#f6f1e7;border-left:3px solid #bc9259;padding:8px 11px;color:#684727;margin:15px 0 18px;font-size:15px}
code{font-size:13px;display:block;overflow-wrap:anywhere;color:#375753}code.cmd{padding:8px 12px;border-radius:3px;background:#153c36;color:white;margin:12px 0}
strong{display:block;font-size:14px;margin-top:9px}.alerts{background:#efe8d8;border:0;padding:14px 17px;color:#60472c}.alerts p{border-top:1px solid #d9c8aa;padding-top:8px}
output{display:block;margin:15px 0;font-size:15px}footer{margin-top:22px;color:#49625b;font-size:14px}
@media(max-width:600px){header>div{padding:25px 0}article{padding:16px 15px 3px}button{padding:8px 10px;font-size:14px}aside{width:100%;justify-content:space-between}}
</style><header><div><div><small>歸名物語　／　開發清冊</small><h1>王國的 ${stats.modules} 組分工</h1>從玩家看到的問題，找到程式與驗收方式。</div><aside>${metrics.map(([n,k])=>'<span><b>'+n+'</b>'+k+'</span>').join('')}</aside></div></header>
<main><details class="alerts"><summary>路邊生態巡查　${points.length} 處中有 ${flagged.length} 處待看實景</summary>
<p>依物件圖腳比對水文、海拔與植被。局部小水窪、遮蔭或人工栽植仍須回到現地確認。</p>
${flagged.map(p=>'<p><strong>'+escape(p.name)+'</strong>'+escape(p.need)+'　／　'+escape(p.actual)+'<code>'+escape(p.id)+'</code></p>').join('')}</details>
${problems.map(p=>'<p class="next">'+escape(p)+'</p>').join('')}
<input type="search" aria-label="搜尋清冊" placeholder="搜尋模組、檔名或待驗項目，例如「河岸」">
<nav aria-label="依領域篩選">${['全部',...groups].map((g,i)=>'<button type="button" aria-pressed="'+(!i)+'">'+escape(g)+'</button>').join('')}</nav>
<output aria-live="polite"></output><section>
${rows.map((r,i)=>`<article data-group="${escape(r.group)}"><small>${String(i+1).padStart(2,'0')}　${escape(r.group)}　／　${escape(r.id)}</small><h2>${escape(r.name)}</h2><p>${escape(r.role)}</p><p class="next">待驗　${escape(r.next)}</p>
<details><summary>查程式與驗收　${r.entries.length} 個入口 · ${r.checks.length} 份測試</summary>
<code class="cmd">bun run kit --test ${escape(r.id)}</code><strong>遊戲入口</strong>${lines(r.entries)}
<strong>相關測試</strong>${lines(r.checks)}${r.tools.length ? '<strong>工具路徑</strong>'+lines(r.tools) : ''}</details></article>`).join('')}
</section><footer>掃描 ${stats.files} 個程式與樣式檔。遊戲入口可連到 ${stats.game} 個檔案，共 ${stats.links} 組執行期引用。清冊記錄查核位置，未代替試玩、畫風簽核或實機驗收。</footer></main>
<script>
const field=document.querySelector('input'), buttons=[...document.querySelectorAll('button')], cards=[...document.querySelectorAll('article')];
function filter(){
  const term=field.value.trim().toLowerCase(), group=buttons.find(b=>b.getAttribute('aria-pressed')==='true').textContent;
  let count=0;
  for(const card of cards){card.hidden=(group!=='全部'&&group!==card.dataset.group)||!card.textContent.toLowerCase().includes(term);if(!card.hidden)count++}
  document.querySelector('output').textContent=count?'顯示 '+count+' ／ '+cards.length+' 組':'這個分類沒有符合的項目，請換個關鍵字或切回全部。'
}
buttons.forEach(b=>b.onclick=()=>{for(const item of buttons)item.setAttribute('aria-pressed',String(item===b));filter()});
field.oninput=filter;filter();
</script></html>`;
}
