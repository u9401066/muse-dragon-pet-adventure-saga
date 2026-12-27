import { fitting } from '../../battle/worn/templates.ts';
import { setupTools } from "./tools.ts";
import { limits,neutral,validate,type Adjustment,type Fittings } from '../../battle/worn/armor/fitting.ts';
import saved from '../../battle/worn/armor/fittings.ts';
import { anchors,canvas,frames,image,inspect,labels,original,pose,ready,render,title,type State } from './render.ts';

const el=<T extends HTMLElement=HTMLButtonElement>(id:string)=>document.getElementById(id) as T;
const input=(id:string)=>el<HTMLInputElement>(id);
const hero=el<HTMLCanvasElement>('hero'), atlas=el<HTMLCanvasElement>('atlas');
const {names}=window.studio, ids=Object.keys(names);
const base:Fittings=saved;
let draft=structuredClone(base);
let art:Record<string,HTMLImageElement>={};
let id=ids[0]!, compare=false, playing=0, zoom=1, panX=0, panY=0;
const s:State={mode:0,at:0,hat:false};
const part=(state=s)=>pose(state).part;
const values=(state=s)=>fitting(draft,id,part(state)) ?? neutral;
const cloth=()=>art[id] ?? original(id);
const note=(text='')=>el('status').textContent=text;
const pressed=(b:HTMLElement,selected:boolean)=>b.setAttribute('aria-pressed',String(selected));
const button=(container:string,text:string,click:()=>void)=>{
  const b=document.createElement('button'); b.textContent=text; b.onclick=click;
  el(container).append(b); return b;
};
const history:{id:string;state:State;draft:Fittings;art:typeof art}[]=[];
function remember(){
  history.push({id,state:{...s},draft:structuredClone(draft),art:{...art}});
  if(history.length>40)history.shift();
  el('undo').disabled=false;
}
function change(patch:Partial<Adjustment>) {
  (draft[id]??={})[part()]={...values(),...patch};
  compare=false; note(); refresh();
}
function stop(){
  clearInterval(playing);playing=0;el('play').textContent='▶ 播放';
}
function home(){ zoom=1;panX=panY=0; }
function focus(){
  stop();home();compare=false;note();refresh();
}
el('undo').onclick=()=>{
  const entry=history.pop(); if(!entry)return;
  id=entry.id; Object.assign(s,entry.state); draft=entry.draft;art=entry.art;
  el('undo').disabled=!history.length;focus();
};
el('reset').onclick=()=>{
  stop(); remember();
  const old=base[id]?.[part()];
  if(old)(draft[id]??={})[part()]=old;
  else delete draft[id]?.[part()];
  compare=false;note();refresh();
};
const rows:Record<keyof Adjustment,string>={x:'水平',y:'垂直',width:'甲寬 ％',length:'衣長 ％',drift:'襬偏移',slope:'肩斜 ％'};
const fields=Object.keys(rows) as (keyof Adjustment)[];
const clamp=(key:keyof Adjustment,n:number)=>Math.max(limits[key][0],Math.min(limits[key][1],Math.round(n)));
const knobs=fields.map(k=>{
  const label=document.createElement('label'); label.textContent=rows[k];el('controls').append(label);
  const controls=['range','number'].map(type=>{
    const field=document.createElement('input');
    field.type=type;field.min=String(limits[k][0]);field.max=String(limits[k][1]);
    field.setAttribute('aria-label',rows[k]+(type==='number'?'數值':'滑桿'));
    label.append(field);
    if(type==='range'){
      field.onpointerdown=()=>{stop();remember();};
      field.onkeydown=e=>{if(e.key.startsWith('Arrow')&&!e.repeat){stop();remember();}};
      field.oninput=()=>change({[k]:field.valueAsNumber});
    } else {
      field.onchange=()=>{
        if(Number.isFinite(field.valueAsNumber)){stop();remember();change({[k]:clamp(k,field.valueAsNumber)});}
        else refresh();
      };
    }
    return field;
  });
  return ()=>{for(const field of controls)field.value=String(values()[k]);};
});
let markers:{x:number;y:number}[]=[], unit=1;
function draw(){
  const ratio=Math.min(devicePixelRatio||1,2);
  const w=hero.clientWidth,h=hero.clientHeight;
  if(!w||!h)return;
  hero.width=Math.round(w*ratio);hero.height=Math.round(h*ratio);
  const g=hero.getContext('2d')!;
  g.scale(ratio,ratio);
  const adjustment=compare ? fitting(base,id,part())??neutral : values();
  const img=compare?original(id):cloth();
  const c=render(s,id,img,adjustment);
  const width=s.mode?256:720,height=s.mode?256:614.4;
  unit=Math.min(w/(s.mode?195:525),(h-46)/height)*zoom;
  const left=(w-width*unit)/2+panX,top=(h-height*unit)/2+panY+6;
  g.drawImage(c,left,top,width*unit,height*unit);
  c.width=0;
  markers=[];
  if(!input('guide').checked||playing||compare)return;
  const {points}=anchors(s,{id,image:img,adjustment});
  markers=points.map(p=>({x:left+p.x*unit,y:top+p.y*unit}));
  g.lineWidth=1.5;g.strokeStyle='#fff6cb';g.setLineDash([3,3]);
  g.beginPath();for(const i of [1,0,2])g.lineTo(markers[i]!.x,markers[i]!.y);g.stroke();
  g.setLineDash([]);
  markers.forEach(({x,y},i)=>{
    g.fillStyle='#173c35';g.strokeStyle='#ffe1a5';g.lineWidth=2;
    g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.fill();g.stroke();
    const right=i===1, dx=right?36:-36, dy=i===0?-18:i===2?17:0;
    g.lineWidth=1;g.beginPath();g.moveTo(x+(right?6:-6),y);g.lineTo(x+dx,y+dy);g.stroke();
    const label=x+dx+(right?19:-19);
    g.fillRect(label-20,y+dy-11,40,22);
    g.font='12px system-ui';g.textAlign='center';g.fillStyle='#fff5d8';g.fillText(points[i]!.name,label,y+dy+4);
  });
}
function strip(){
  const row=el('strip');
  row.replaceChildren();
  for(let at=0;at<frames(s.mode);at++){
    const state={...s,at};
    const b=button('strip',s.mode?(at?String(at):'站'):title(state),()=>{
      stop();s.at=at;compare=false;refresh();
    });
    const mini=canvas(140,120);
    const c=render(state,id,cloth(),values(state));
    mini.getContext('2d')!.drawImage(c,s.mode?10:0,0,s.mode?120:140,120);
    c.width=0;
    b.prepend(mini);b.title=title(state);
  }
}
function refresh(repaint=true){
  el('garment').textContent=names[id]+(compare?' · 原版':art[id]?' · 試穿':'');
  el('position').textContent=labels[s.mode]+'　／　'+title(s)+(s.hat?'　雨盔':'');
  el('part').textContent=String(s.at+1).padStart(2,'0')+' / '+String(frames(s.mode)).padStart(2,'0');
  el('scale').textContent=Math.round(zoom*100)+'%';
  input('hat').checked=s.hat;
  pressed(el('origin'),compare);
  el('scope').textContent=s.mode?'同一朝向的站姿與八格步態共用校正，戴盔也會套用。':'只改這件甲目前的姿勢。戴雨盔與未戴盔分開校正。';
  if(repaint){
    [...el('rack').children].forEach((b,i)=>{
      pressed(b as HTMLElement,ids[i]===id);
      const src=(art[ids[i]!]??original(ids[i]!)).src;
      const img=b.querySelector('img')!;
      if(img.src!==src)img.src=src;
    });
    [...el('modes').children].forEach((b,i)=>pressed(b as HTMLElement,s.mode===i));
    const a=atlas.getContext('2d')!;
    a.clearRect(0,0,768,244);a.drawImage(cloth(),0,0);
    [...el('faces').children].forEach((span,i)=>span.classList.toggle('on',i===pose(s).view));
    strip();
  }
  for(const k of knobs)k();
  [...el('strip').children].forEach((b,i)=>pressed(b as HTMLElement,s.at===i));
  draw();
}
el('origin').onclick=()=>{stop();compare=!compare;refresh(false);};
input('hat').onchange=()=>{s.hat=input('hat').checked;focus();};
input('guide').onchange=draw;
el('play').onclick=()=>{
  if(playing){stop();draw();return;}
  compare=false;
  const sequence=s.mode?[1,2,3,4,5,6,7,8]:[0,1,2,0,3,4];
  let i=0;
  playing=window.setInterval(()=>{s.at=sequence[i++%sequence.length]!;refresh(false);},s.mode?125:430);
  el('play').textContent='Ⅱ 暫停';refresh(false);
};
el('out').onclick=()=>{zoom=Math.max(.75,zoom-.25);if(zoom<=1)panX=panY=0;refresh(false);};
el('in').onclick=()=>{zoom=Math.min(3,zoom+.25);refresh(false);};
hero.ondblclick=()=>{home();refresh(false);};
hero.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0)return;
  const distance=markers.map(p=>Math.hypot(e.offsetX-p.x,e.offsetY-p.y));
  const nearest=Math.min(...distance);
  const which=nearest<=16 ? distance.indexOf(nearest) : -1;
  const start=values(), {m}=anchors(s,{id,image:cloth(),adjustment:start});
  const px=panX,py=panY;
  if(which>=0)remember();
  hero.setPointerCapture(e.pointerId);
  hero.onpointermove=ev=>{
    if(ev.pointerId!==e.pointerId)return;
    const dx=(ev.clientX-e.clientX)/unit,dy=(ev.clientY-e.clientY)/unit;
    if(which===0) change({x:clamp('x',start.x+dx),y:clamp('y',start.y+dy)});
    else if(which===1) {
      const width=clamp('width',start.width*(1+2*dx/m.w));
      change({width,slope:clamp('slope',start.slope+100*((m.slope+2*dy/m.w)*start.width/width-m.slope))});
    } else if(which===2)change({length:clamp('length',start.length*(1+dy/m.length)),drift:clamp('drift',start.drift+dx-(m.lean-start.drift/m.length)*dy)});
    else {
      panX=px+dx*unit;panY=py+dy*unit;draw();
    }
  };
};
hero.onlostpointercapture=()=>{hero.onpointermove=null;};

function download(blob:Blob,name:string) {
  const a=document.createElement('a');
  const url=URL.createObjectURL(blob);
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
el('save').onclick=()=>{
  const result={[id]:draft[id]??{}};
  download(new Blob([JSON.stringify(result,null,2)+'\n'],{type:'application/json'}),id+'.json');
  note('已匯出目前這件甲的校正資料。原畫請另存 WebP。');
};
el('open').onclick=()=>input('json').click();
input('json').onchange=async()=>{
  const f=input('json').files?.[0];if(!f)return;
  input('json').value='';
  try{
    if(f.size>100000)throw Error('校正檔過大');
    const value:unknown=JSON.parse(await f.text());
    validate(value,ids);
    const first=Object.keys(value)[0]; if(!first)throw Error('校正檔沒有裝備');
    remember(); draft={...draft,...value};id=first;focus();note('已載入校正資料。');
  }catch(e){ note(e instanceof SyntaxError?'無法讀取，請選擇匯出的 JSON 校正檔。':String(e)); }
};
el('replace').onclick=()=>input('art').click();
input('art').onchange=async()=>{
  const f=input('art').files?.[0];if(!f)return;
  input('art').value='';
  const key=id;
  if(!['image/png','image/webp'].includes(f.type)||f.size>16000000){note('請選擇 16 MB 以下的 PNG 或 WebP。');return;}
  const url=URL.createObjectURL(f);
  try{
    const source=await image(url);
    if(source.width%768 || source.height*768!==source.width*244 || source.width>6144)throw Error('請用 768 × 244 或等比例整數倍的四面圖。');
    const c=canvas(768,244),g=c.getContext('2d',{willReadFrequently:true})!;
    g.imageSmoothingQuality='high';g.drawImage(source,0,0,768,244);
    for(let i=0;i<4;i++){
      const bytes=g.getImageData(i*192,0,192,244).data;
      let solid=0,clear=0;
      for(let j=3;j<bytes.length;j+=4){if(bytes[j]!>128)solid++;if(!bytes[j])clear++;}
      if(solid<128||clear<128)throw Error('第 '+(i+1)+' 格空白或沒有透明背景。');
    }
    const img=await image(c.toDataURL('image/png'));
    remember();art[key]=img;id=key;focus();note('已試穿。要保留原畫請下載 WebP。');
  }catch(e){note(e instanceof DOMException?'圖片讀取失敗，請檢查格式。':e instanceof Error?e.message:String(e));}
  finally{URL.revokeObjectURL(url);}
};
el('texture').onclick=()=>{
  const name=id;
  if(!art[name]){
    const raw=atob(original(name).src.split(',')[1]!);
    download(new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:'image/webp'}),name+'.webp');
    return;
  }
  atlas.toBlob(b=>{
    if(!b||b.type!=='image/webp'){note('此瀏覽器未提供 WebP 編碼，請用 Chrome。');return;}
    download(b,name+'.webp');note('已輸出四面圖，共 '+Math.ceil(b.size/1024)+' KiB。');
  },'image/webp',.92);
};
el('sheet').onclick=()=>{
  stop();compare=false;refresh(false);
  const sheet=canvas(1620,5*276), g=sheet.getContext('2d')!;
  g.fillStyle='#ebe1ca';g.fillRect(0,0,sheet.width,sheet.height);
  for(let row=0;row<5;row++){
    const mode=Math.max(0,row-1), n=frames(mode);
    const hat=row===1 || (row>1 && s.hat);
    for(let at=0;at<n;at++){
      const state={mode,hat,at};
      const c=render(state,id,cloth(),values(state));
      const w=1620/n,h=mode?w:248;
      g.drawImage(c,at*w,row*276+(248-h)/2,w,h);
      c.width=0;
      g.font='16px system-ui';g.textAlign='center';g.fillStyle='#46392c';
      g.fillText((hat?'戴盔 ':'')+labels[mode]+' · '+title(state),w*(at+.5),row*276+261);
    }
  }
  const name=id;
  sheet.toBlob(b=>{if(b)download(b,name+'-poses.png');});
};
el('inspect').onclick=()=>{
  stop();compare=false;draw();
  const {bad,total}=inspect(id,cloth(),values);
  note(bad.length?bad.length+' 格可能缺圖或超出邊界，請檢查 '+bad.slice(0,3).join('、'):'已檢查 '+total+' 格，鎧甲都有顯示，未超出步態裁切框。請再目視確認遮擋。');
};
async function start(){
  await ready();
  setupTools(stop);
  el('total').textContent=String(ids.length).padStart(2,'0');
  ids.forEach(key=>{
    const b=button('rack',names[key]!,()=>{id=key;focus();});
    const img=new Image();img.alt='';b.prepend(img);
  });
  labels.forEach((label,mode)=>button('modes',label,()=>{s.mode=mode;s.at=0;focus();}));
  new ResizeObserver(draw).observe(hero);
  refresh();
}
void start().catch(e=>{note('無法載入試衣間原畫。');console.error(e);});
