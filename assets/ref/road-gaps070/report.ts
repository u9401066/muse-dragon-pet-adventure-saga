import cards from './sources.ts';
/** 單檔試讀，瀏覽器不用連網，不寫入遊戲存檔。 */
import { routes, all, sum } from './audit.ts';
import { proposed } from './plan.ts';

const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const stats = sum(all.帶路可點);
function note(site:number) {
  const c=cards.find(x=>x.site===site);
  return c ? `<aside><strong>手札小註</strong>　${esc(c.fact)}<br>${esc(c.story)}<br><a href="${c.url.replaceAll('&','&amp;')}" target="_blank" rel="noopener noreferrer">${esc(c.institution)}〈${esc(c.title)}〉 ↗</a></aside>` : '';
}
const sections = routes
  .map(({ name }, i) => {
    const gaps = all.帶路可點.filter((g) => g.road === i),
      sites = proposed.filter((p) => p.road === i);
    return (
      `<section id="r${i}"><h2>${name} <small>試排 ${sites.length} 處</small></h2>` +
      gaps
        .map((g) => {
          const ps = sites.filter((p) => p.from === g.from);
          const stops = [g.start, ...ps.map((p) => p.t), g.end];
          const spans = stops.slice(1).map((x, j) => x - stops[j]!);
          return `<article><header><strong>${g.from} → ${g.to}</strong><b class="${g.n ? 'warn' : ''}">${g.sec.toFixed(1)} 秒</b></header>
    <div class="bar">${spans.map((s) => `<span style="flex:${s}" class="${s < 15 ? 'close' : ''}">${s.toFixed(1)}</span>`).join('')}</div>
    ${ps.map((p) => `<details><summary><time>+${p.after.toFixed(1)} 秒</time>${esc(p.theme)}</summary><p>${esc(p.note)}</p>${note(proposed.indexOf(p)+1)}<small>王國座標 ${p.at.map((x) => x.toFixed(1)).join('，')}　${p.water ? '航線' : '陸路'}${p.near ? '　鄰近〈' + esc(p.near) + '〉' : ''}</small></details>`).join('')}</article>`;
        })
        .join('') +
      '</section>'
    );
  })
  .join('');
const html = `<!doctype html><html lang="zh-Hant-TW"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>洛恩王國｜沿途見聞試讀</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#faf5e9;color:#382817;font:16px/1.6 system-ui,sans-serif}main{max-width:760px;padding:18px;margin:auto}h1,h2{font-family:serif;margin:.25em 0}h1{font-size:30px}h2{font-size:24px;border-bottom:2px solid #ad8551;padding-bottom:6px}h2 small{float:right;margin-top:9px}small,time{color:#735836;font:14px/1.55 system-ui}nav{display:flex;flex-wrap:wrap;gap:6px}a{padding:5px 10px;border:1px solid #af956d;border-radius:6px;color:#583318;text-decoration:none;font-size:14px}article{margin:14px 0;background:#fffdf6;padding:14px;border:1px solid #ddceb5;border-radius:9px}section{padding-top:24px}header{display:flex;justify-content:space-between;gap:6px}b{white-space:nowrap;font-variant-numeric:tabular-nums}.warn{color:#a73817}.bar{display:flex;gap:3px;margin:10px 0;font-size:13px;text-align:center;color:white}.bar span{background:#256357;border-radius:3px}.bar .close{background:#856022}summary{padding:10px 0;cursor:pointer;color:#742a14;font-weight:bold}time{display:inline-block;min-width:79px}details{border-top:1px solid #e8dfca}details p{font:19px/1.8 serif;margin:4px 0}details[open]{padding-bottom:12px}footer{margin-top:30px;padding-bottom:42px}
aside{background:#eef2e5;padding:10px;margin:8px 0;color:#274d38}aside a{display:inline-block;margin-top:6px;overflow-wrap:anywhere}</style><main><small>洛恩王國　／　0.7.0 平衡試排</small><h1>沿途見聞試讀</h1>
<p>按「沿路走」時，現有 ${stats.間隔} 段有 ${stats.超過30} 段超過 30 秒。這裡試排 ${proposed.length} 個可略過的互動，點開名稱就能讀。其中 12 處附有臺灣資料與來源。尚未實裝。</p>
<p>右方是原本的秒數。綠條是試排後每段的秒數，黃褐色標出原本就太近的兩段。每個「＋」從該段起點算起。</p>
<nav>${routes.map((r, i) => `<a href="#r${i}">${r.name}</a>`).join('')}</nav>
${sections}<footer><a href="#">回到路線清單</a>　<small>以全境開放、無加速裝備的路線中心估算</small></footer></main></html>`;
await Bun.write(import.meta.dir + '/read.html', html);
