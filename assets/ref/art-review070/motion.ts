import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import type { Mark } from './record.ts';

type Source={file:string;sha:string;context:string;dim?:readonly number[] | undefined};
const digest=(a:unknown)=>createHash('sha256').update(JSON.stringify(a)).digest('hex');
const code=(path:string)=>existsSync(path)?readFileSync(path,'utf8'):null;
export function motions(entries: Source[], old: Map<string,Mark>) {
  const shared=['assets/map/scale.md','assets/map/scale.ts','src/ui/world/gait.ts','src/ui/world/walker.ts'].map(code);
  // 隊伍依速度與縱向投影調步幅。鎮民用 folk066/step.ts 換算步距，兩者分開複審。
  const party=['assets/map/party/frames/play.ts','assets/map/party/frames/files.ts','src/ui/world/gait-clock.ts'].map(code);
  const folk=['atlas','originals','step','travel'].map(f=>code('assets/map/folk066/'+f+'.ts'));
  const field=['assets/map/scale.ts','src/ui/world/herd.ts','src/ui/world/roam-walk.ts','src/ui/world/foe-map.ts'].map(code);
  const sheets=code('assets/map/field-motion/sheet.ts')?.split('\n')??[];
  const groups=new Map<string,Source[]>();
  for(const e of entries) {
    const key=/^assets\/map\/party\/frames\/[^/]+\/[^/]+-(front|back|side)\.webp$/.test(e.file)
      ?dirname(e.file):/^assets\/map\/(folk066\/|field-motion\/walk-)[^/]+\.webp$/.test(e.file)?e.file:null;
    if(key) groups.set(key,[...(groups.get(key)??[]),e]);
  }
  return [...groups].map(([file,parts])=>{
    const single=file.endsWith('.webp'),wild=file.startsWith('assets/map/field-motion/');
    const columns=wild?8:single?6:4,rows=single?3:2;
    const sha=digest(parts.map(e=>[e.file,e.sha]));
    const id=basename(file,'.webp').slice(5);
    const spec=sheets.find(s=>s.includes("['"+id+"',"))?.replace(/url: s\d+/, 'url');
    const context=digest([wild?field:shared,wild?spec:single?folk:party,columns,rows,parts.map(e=>e.context)]);
    const last=old.get(file);
    const state=!last?'new':last.sha!==sha?'image-changed':last.context!==context?'context-changed':last.status;
    const paths=['side','front','back'].map(dir=>single?file:parts.find(p=>p.file.endsWith('-'+dir+'.webp'))?.file);
    const alert=paths.some(p=>!p)||parts.some(p=>!p.dim||p.dim[0]!%columns||p.dim[1]!%rows||
      (!single&&(p.dim[0]!==1024||p.dim[1]!==512))||
      (wild&&!spec?.includes('w: '+p.dim[0]!/columns+', h: '+p.dim[1]!/rows+',')))?'方向或分格異常':'';
    return {file,sha,context,state,alert,parts:parts.map(p=>p.file),paths,columns,rows,frames:single?columns:8,name:basename(file,'.webp'),note:last?.note};
  });
}

export function motionBoard(entries:ReturnType<typeof motions>, overlays:Map<string,Buffer>) {
  const files:Record<string,string>={};
  for(const e of entries)for(const file of e.parts)
    files[file]='data:image/webp;base64,'+(overlays.get(file)??readFileSync(file)).toString('base64');
  const data=JSON.stringify({files,entries}).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>洛恩｜步態審查</title><style>
body{background:#eee5d5;color:#312a20;max-width:780px;margin:4vh auto;padding:14px;font:16px/1.6 system-ui}
button,select,textarea{font:inherit;padding:6px;margin:3px;max-width:96%;border:1px solid #856e50;border-radius:5px;background:#fff9eb}
button{cursor:pointer}button:focus,#save{background:#31584b;color:white}canvas{width:100%;background:#d3c6ab;border-radius:9px}
textarea{width:95%}h1{font:700 26px serif}small{display:block;overflow-wrap:anywhere}</style>
<h1>洛恩　行走原畫對照</h1>
<select id="which"></select><button id="next">下一組</button><button id="toggle">暫停</button><button id="step">逐格</button>
<select id="speed"><option value="125">每秒 8 格</option><option value="250">每秒 4 格</option><option value="83">每秒 12 格</option></select>
<canvas id="view" width="780" height="360"></canvas><small id="info"></small>
<p>同時對照側面、正面、背面。橫線是腳底參考，最下排是縮小預覽。請另外核對遊戲中的移動、掛點與遮擋。</p>
<textarea id="note" rows="3" placeholder="分別寫下落腳、轉向、循環的觀察。"></textarea>
<button id="ok">通過</button><button id="fix">待修</button><button id="save">匯出本次紀錄</button><span id="total"></span>
<script>const {entries,files}=${data},$=id=>document.getElementById(id),g=$('view').getContext('2d'),marks=new Map();
let e,images,frame=0,playing=true,time=0;
entries.forEach((p,i)=>$('which').add(new Option((i+1)+' / '+entries.length+'　'+p.name+'　'+p.state,i)));
function change(){e=entries[+$('which').value];if(!e)return;frame=0;$('note').value=marks.get(e.file)?.note||'';
images=e.paths.map(path=>{const im=new Image();if(path)im.src=files[path];return im});}
function draw(t){requestAnimationFrame(draw);if(!e)return;
if(playing&&t-time>=+$('speed').value){frame=(frame+1)%e.frames;time=t}
g.clearRect(0,0,780,360);g.fillStyle='#725d40';g.fillRect(0,257,780,1);g.font='17px system-ui';g.textAlign='center';
images.forEach((im,i)=>{if(!im.naturalWidth)return;
const w=im.naturalWidth/e.columns,h=im.naturalHeight/e.rows,x=frame%e.columns*w,y=(e.rows===3?i:Math.floor(frame/e.columns))*h;
const center=i*260+130,foot=e.rows===3?h-5:228;
g.fillText(['側面','正面','背面'][i],center,24);
for(const [s,b] of [[Math.min(220/h,240/w),257],[Math.min(58/h,90/w),340]])g.drawImage(im,x,y,w,h,center-w*s/2,b-foot*s,w*s,h*s)});
$('info').textContent=e.file+'　'+(frame+1)+' / '+e.frames+'　'+e.alert+'　'+(e.note||'')}
$('which').onchange=change;$('next').onclick=()=>{$('which').selectedIndex=($('which').selectedIndex+1)%entries.length;change()};
function play(p){playing=p;$('toggle').textContent=p?'暫停':'播放'}
$('toggle').onclick=()=>play(!playing);$('step').onclick=()=>{play(false);frame=(frame+1)%e.frames};
function mark(status){const note=$('note').value.trim();if(!note||status==='pass'&&(e.alert||images.some(im=>!im.naturalWidth)||!['落腳','轉向','循環'].every(w=>note.includes(w))))return alert('請核對三視圖並補上具體觀察');
const {file,sha,context}=e;marks.set(file,{file,sha,context,status,note});$('total').textContent='已記 '+marks.size+' 組，離開前請匯出'}
$('ok').onclick=()=>mark('pass');$('fix').onclick=()=>mark('review');$('save').onclick=()=>{if(!marks.size)return;
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify([...marks.values()],null,2)],{type:'application/json'}));a.download='motion-marks.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
change();requestAnimationFrame(draw)</script></html>`;
}
