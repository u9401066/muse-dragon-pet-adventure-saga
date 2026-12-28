import { readFileSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Entry={file:string,group:string,sha:string,context:string,source:string,state:string,alert:string,note?:string};
const esc=(t:string)=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const state:Record<string,string>={new:'未查',screened:'縮圖初篩',pass:'已查',review:'待修','image-changed':'原畫已改','context-changed':'設定已改'};
export function board(out:string,select:string,entries:Entry[],overlays:Map<string,Buffer>,page:number){
  if(!Number.isInteger(page)||page<1) throw Error('頁碼從 1 開始');
  const match=entries.filter(e=>select==='pending'?e.state!=='pass':select==='screen'?!!['new','context-changed','image-changed'].includes(e.state):select==='changes'?!['pass','new','screened'].includes(e.state):select==='spec'?!!e.alert:e.group.startsWith(select));
  match.sort((a,b)=>a.group.localeCompare(b.group)||a.file.localeCompare(b.file));
  const cards=match.slice(32*(page-1),32*page).map(e=>{
    const image=overlays.get(e.file)??readFileSync(e.file);
    const ext=e.file.split('.').pop()!.replace(/^jpg$/,'jpeg');
    return '<article><a download="'+esc(e.file.split('/').pop()!)+'" href="data:image/'+ext+';base64,'+image.toString('base64')+'"><img alt="'+esc(e.file)+'"></a><h2>'+esc(e.group)+'</h2><div>'+esc(e.file)+'</div><small>'+esc(state[e.state]+' ・ '+e.source+' ・ '+e.sha.slice(0,10))+'</small><p>'+esc([e.alert,e.note].filter(Boolean).join('。'))+'</p></article>';
  });
  const header='<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>洛恩的美術對照表</title><style>body{font:16px/1.5 system-ui;background:#f5eddd;color:#352516;margin:3vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:1rem}article{background:#fffaf0;border:1px solid #baa582;padding:14px;overflow-wrap:anywhere}img{width:100%;height:260px;object-fit:contain;background:#d6c4a1}small{color:#705131}h2{font-size:1.1rem;margin:10px 0 3px}p{margin:8px 0}h1{font-size:1.5rem}</style><h1>洛恩的美術對照表</h1>';
  writeFileSync(join(out,'board-'+page+'.html'),header+'<p>'+esc(select)+' ・ 共 '+match.length+' 張 ・ 第 '+page+' 頁，點圖可下載原檔。舊評語僅供比對。</p><main>'+cards.join('')+'</main><script>for(const a of document.links)a.firstElementChild.src=a.href</script></html>');
}
