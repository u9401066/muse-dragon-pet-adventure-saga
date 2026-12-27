import { mapFont } from '../../../src/ui/world/lettering.ts';
import { WIDTH, roadY, branches, SPEED } from './route.ts';
import {exploredDepths,reveal,mist} from './mist.ts';
import { drawTerrain } from './terrain.ts';
import {openStreet, townAt} from './street.ts';
import { lessons } from './lessons.ts';
import { PERSON_FOOT, SHEET_SCALE } from '../../map/scale.ts';
import { lens, span, atlasFraction, stops, sites, objectScale } from './scale.ts';
import { regions, size } from '../../../src/content/maps/kingdom.json';

const $ = (name:string) => document.getElementById(name)!;
const text = (id:string,s:string) => { if ($(id).textContent!==s) $(id).textContent=s; };
const canvas=document.querySelector('canvas')!,g=canvas.getContext('2d',{alpha:false})!;
const modal=document.querySelector('dialog')!, still=matchMedia('(prefers-reduced-motion: reduce)');
const streets=$('streets') as HTMLDialogElement;
const art:Record<string,HTMLImageElement>={};
const objectives=['數學','國語','自然','社會','英語'];
const saveKey='loen-expedition-v1';
type Journal={x:number;off:number;max:number;visited:number;solved:number;depths:number[]};
const records:Journal[]=regions.map((_,i)=>({depths:exploredDepths(i,0),x:0,off:0,max:0,visited:0,solved:0}));
let r=0;
try {
  const s=JSON.parse(localStorage.getItem(saveKey)??'null');
  if (s && Number.isInteger(s.region) && regions[s.region] && Array.isArray(s.pages)) {
    r=s.region;
    records.forEach((_,i)=>{
      const v=s.pages[i];
      if(v && [v.x,v.off,v.max,v.visited,v.solved].every(Number.isFinite) &&
        v.x>=0 && v.max>=v.x && v.max<=WIDTH && Math.abs(v.off)<=480) records[i]={...v,depths:exploredDepths(i,v.visited,v.depths)};
    });
  }
} catch { /* 部分離線瀏覽器只支援當次遊玩 */ }
let state=records[r]!, transient=false;
function save() {
  try{localStorage.setItem(saveKey,JSON.stringify({region:r,pages:records}));}
  catch{transient=true;}
}
const has=(bits:number,i:number)=>!!(bits & (1<<i));
const total=(j:Journal)=>lessons[0]!.filter((_,i)=>has(j.solved,i)).length;
const abs=Math.abs, clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(n,a));
const nearest=()=>branches(r).findIndex(p=>abs(p.x-state.x)<=240);
const offset=(i:number)=>{const p=branches(r)[i]!;return p.y-roadY(r,p.x);};
const atSite=(i:number)=>i>=0 && abs(state.off-offset(i))<28 && abs(state.x-branches(r)[i]!.x)<40;
const button=(label:string,click:()=>void,disabled=false,holder=$('body'))=>{
  const b=document.createElement('button');
  b.textContent=label; b.onclick=click;b.disabled=disabled;holder.append(b);return b;
};
const paragraph=(s:string)=>{const p=document.createElement('p');p.textContent=s;$('body').append(p);return p;};
let auto=false, target:number|null=null, face='-side',flip=false,phase=0;
let drag:{x:number;y:number;dx:number;dy:number;id:number}|null=null;
const keys=new Set<string>();
function stop(){drag=null;keys.clear();auto=false;target=null;save();}
function sheet(title:string) {
  stop();text('title',title);$('body').replaceChildren();
  if(!modal.open)modal.showModal();
  controls();
  modal.scrollTop=0;
}
$('close').onclick=()=>modal.close();
$('zone').onclick=()=>{
  sheet('洛恩王國・五境行旅');
  paragraph('每條大道步行約五分鐘。沿途有十條岔路，隨時可停下探索。');
  regions.forEach((z,i)=>{
    const b=button(z.name+' · '+objectives[i],()=>{r=i;state=records[i]!;face='-side';flip=false;modal.close();save();});
    const info=document.createElement('small');info.textContent=total(records[i]!)+' / 10';b.append(info);
  });
  paragraph(transient?'瀏覽器無法存檔，下次開啟會重新開始。':'每區各自記住上次的位置。拖曳地圖或用方向鍵移動。');
};
$('rides').onclick=()=>{
  sheet('驛馬回程');
  // 依王國投影裁取本區。只標四站，不把步行時間誤當成經緯度。
  const points=regions[r]!.stops.map(p=>[p.at[0]!/size[0]!,p.at[1]!/size[1]!] as const);
  const bounds=(i:0|1)=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))] as const;
  const [a,b]=bounds(0),[c,d]=bounds(1);
  const width=Math.max(.42,b-a+.18,(d-c+.17)*size[1]!/size[0]!);
  const height=width*size[0]!/size[1]!;
  const left=clamp((a+b-width)/2,0,1-width),top=clamp((c+d-height)/2,0,1-height);
  const chart=document.createElement('div');chart.className='chart';
  const map=art.kingdom!;
  map.alt=regions[r]!.name+'在王國的位置';
  map.style.cssText='width:'+100/width+'%;left:'+-100*left/width+'%;top:'+-100*top/height+'%';
  chart.append(map);
  points.forEach(([x,y],i)=>{
    const pin=document.createElement('i');pin.style.left=100*(x-left)/width+'%';pin.style.top=100*(y-top)/height+'%';
    pin.classList.toggle('reached',state.max>=i*WIDTH/3);chart.append(pin);
  });
  const bar=document.createElement('span');bar.textContent='50 公里';bar.style.width=100*atlasFraction(50)/width+'%';
  if(r===4){bar.style.top='6px';bar.style.bottom='auto';}
  chart.append(bar);$('body').append(chart);
  paragraph('王國位置圖・金圈標示走過的驛站。');
  regions[r]!.stops.forEach((p,i)=>{
    const x=WIDTH*i/3;
    button(p.name+(state.max<x?'　尚未抵達':''),()=>{
      state.x=x;state.off=0;face='-side';flip=false;modal.close();save();
    },state.max<x);
  });
};
function quiz(i:number){
  const q=lessons[r]![i]!;
  sheet(q.title);paragraph(q.prompt);
  const solved=has(state.solved,i);
  const opts=q.choices.map((answer,k)=>button(answer,()=>{
    if(k===q.answer){
      state.solved |= 1<<i;save();controls();quiz(i);
    }else{
      opts[k]!.disabled=true; text('feedback','再想想，還有別的可能。');
    }
  },solved));
  if(solved){
    opts[q.answer]!.disabled=false;
    opts[q.answer]!.onclick=null;opts[q.answer]!.textContent='✓ '+q.choices[q.answer];
  }
  paragraph(solved?'已記入手札。'+q.why:'').id='feedback';
  if(solved) button(atSite(i)?'走回大道':'收起手札',()=>{
    modal.close();if(atSite(i)) target=-1;
  });
}
$('notes').onclick=()=>{
  sheet('旅途手札　'+total(state)+' / 10');
  paragraph('抵達岔路盡頭後，可隨時在這裡重看題目。');
  const pair=document.createElement('div'); pair.className='pair';$('body').append(pair);
  lessons[r]!.forEach((q,i)=>{
    const visited=has(state.visited,i),seen=state.max>=branches(r)[i]!.x-240;
    button((has(state.solved,i)?'✓ ':'')+(seen?q.title:'未探訪 '+(i+1)),()=>quiz(i),!visited,pair);
  });
};
$('go').onclick=()=>{
  if(auto||target!==null)stop();
  else if(abs(state.off)>36)target=-1;
  else if(state.x===WIDTH)$('rides').click();
  else auto=true;
};
$('enter').onclick=()=>{
  const id=townAt(r,state.x);
  if(!id)return;
  stop();controls();openStreet(streets,id,art);
};
$('action').onclick=()=>{
  const i=nearest();if(i<0)return;
  stop();if(atSite(i))quiz(i);else target=i;
};
canvas.onpointerdown=e=>{
  if(drag || modal.open)return;
  stop();canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,dx:0,dy:0,id:e.pointerId};
};
canvas.onpointermove=e=>{
  if(drag?.id===e.pointerId){drag.dx=e.clientX-drag.x;drag.dy=e.clientY-drag.y;}
};
canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId) stop();};
const dirs:Record<string,string>={w:'up',s:'down',a:'left',d:'right',arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right'};
onkeydown=e=>{
  const key=dirs[e.key.toLowerCase()];if(!key||modal.open||streets.open)return;
  e.preventDefault(); keys.add(key);auto=false;target=null;
};
onkeyup=e=>{const key=dirs[e.key.toLowerCase()];if(key){keys.delete(key);save();}};
onblur=stop;onpagehide=stop;
let previous=0;
document.onvisibilitychange=()=>{previous=0;if(document.hidden)stop();};

// 主路沿 X 軸推進。岔路先到路口再轉彎，避免斜穿河面或錯過回程。
const approach=(x:number,to:number,step:number)=>x+clamp(to-x,-step,step);
function move(dt:number){
  const step=dt*SPEED, x0=state.x,d0=state.off,i=nearest();
  let dx=Number(keys.has('right'))-Number(keys.has('left'));
  let dy=Number(keys.has('down'))-Number(keys.has('up'));
  if(drag && Math.hypot(drag.dx,drag.dy)>7){
    dx=drag.dx;dy=drag.dy;
    if(abs(dx)>2*abs(dy))dy=0;
    if(abs(dy)>2*abs(dx))dx=0;
  }
  if(target!==null){
    const end=target===-1?0:offset(target);
    const x=target===-1?x0:branches(r)[target]!.x;
    if(x!==x0)state.x=approach(x0,x,step);
    else state.off=approach(d0,end,step);
    if(state.x===x && state.off===end){
      const id=target;target=null;
      if(id>=0){state.visited|=1<<id;quiz(id);}
      save();
    }
  }else if(auto){
    state.off=approach(d0,0,step);state.x=Math.min(WIDTH,x0+step);
    if(state.x===WIDTH)auto=false;
  }else if(dx||dy){
    const speed=step/Math.hypot(dx,dy);
    if(abs(d0)>36 || (dy && i>=0 && abs(x0-branches(r)[i]!.x)<46 && dy*offset(i)>0)){
      if(i>=0){
        const end=offset(i);
        if(!dy && dx)dy=-Math.sign(d0);
        state.x=approach(x0,branches(r)[i]!.x,step);
        state.off=clamp(d0+dy*speed,Math.min(0,end),Math.max(0,end));
      } else state.off=approach(d0,0,step);
    }else{
      state.x=clamp(x0+dx*speed,0,WIDTH);state.off=clamp(d0+dy*speed,-36,36);
    }
  }
  if(state.x>WIDTH-.0001)state.x=WIDTH;
  state.max=Math.max(state.max,state.x);
  reveal(r,state.x,state.off,state.depths);
  if(i>=0 && atSite(i)){
    state.visited|=1<<i;
    state.depths[i]=abs(offset(i));
  }
  if(state.x!==x0){face='-side';flip=state.x<x0;}
  else if(state.off!==d0){face=state.off<d0?'-back':'';flip=false;}
  const dist=Math.hypot(state.x-x0,state.off-d0);phase+=dist*.19;
  return dist>0;
}

let w=0,h=0,dpr=1,zoom=1;
function resize(){
  zoom=lens(innerWidth,innerHeight);
  w=innerWidth/zoom;h=innerHeight/zoom;
  $('measure').style.width=span(2)*zoom+'px';
  dpr=Math.min(devicePixelRatio,2);
  canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);
  if(previous)scenery(false);
}
onresize=resize;
function shadow(x:number,y:number,radius:number){
  g.save();g.translate(x,y);g.scale(radius,radius*.26);
  const v=g.createRadialGradient(0,0,0,0,0,1);
  v.addColorStop(0,'#281903a3');v.addColorStop(.54,'#2d20107a');v.addColorStop(1,'#28190300');
  g.fillStyle=v;g.fillRect(-1,-1,2,2);g.restore();
}
function stamp(id:string,x:number,y:number,muse=false){
  const a=art[id]!,s=muse?128/a.height:objectScale(id,a.height);
  const dw=s*a.width,dh=s*a.height;
  const foot=muse||id==='mill'?.94:.978;
  shadow(x,y,dw*.65);g.drawImage(a,x-dw/2,y-dh*foot,dw,dh);return dh*foot;
}
function station(i:number,u:number,v:number){
  const [id,l,rhs,back]=stops[r]![i]!;
  const a=art[id]!,half=a.width*objectScale(id,a.height)/2;
  // 路肩接到門前，石板在邊緣漸淡，不另畫方形底座。
  g.save();g.translate(u,v);
  const stones=g.createPattern(art['ground-cobble']!,'repeat')!;
  stones.setTransform(new DOMMatrix().scale(.29));g.fillStyle=stones;
  for(let n=0;n<5;n++){
    g.globalAlpha=.24;
    g.beginPath();g.ellipse(0,21,half+36-9*n,55-6*n,0,0,Math.PI*2);g.fill();
  }
  g.restore();
  stamp(back,u-half-14,v-16);
  if(r===4 && i===0)for(const k of [-1,0,1])stamp('prop-lamp-lit',u+half+16+22*k,v-5+5*k);
  const height=stamp(id,u,v);
  stamp(l,u-half-3,v+7);stamp(rhs,u+half+6,v+12);
  return height;
}
const labelFont=`bold 16px ${mapFont('kai')}`;
function label(name:string,x:number,y:number){
  g.save();g.font=labelFont;g.textAlign='center';
  const n=g.measureText(name).width*.5+17;
  g.translate(Math.round(x),Math.round(y));g.scale(1/zoom,1/zoom);
  g.fillStyle='#462515f2';g.strokeStyle='#e8c782';g.lineWidth=1.5;
  g.beginPath();g.moveTo(-n-7,0);g.lineTo(-n,-15);g.lineTo(n,-15);
  g.lineTo(n+7,0);g.lineTo(n,15);g.lineTo(-n,15);g.closePath();
  g.fill();g.stroke();g.fillStyle='#ffedc8';g.fillText(name,0,5);g.restore();
}
function party(dx:number,dy:number,moving:boolean){
  const draw=(hero:boolean)=>{
    const gap=flip?28:-28;
    const follow=roadY(r,state.x+gap)-roadY(r,state.x);
    const x=dx+(hero?0:face==='-side'?gap:-24), y=dy+(hero?0:face==='-side'?follow:face==='-back'?24:-20);
    const step=moving&&!still.matches?Math.sin(phase+(hero?0:1)):0;
    shadow(x,y,hero?13:9);g.save();g.translate(x,y-abs(step)*(hero?2:4));g.scale(flip?-1:1,1);
    g.rotate(step*(hero?.032:.045));
    const sprite=art[(hero?'sylvie':'dragon')+face]!;
    const sw=sprite.width*SHEET_SCALE,sh=sprite.height*SHEET_SCALE;
    g.drawImage(sprite,-sw/2,-sh*PERSON_FOOT,sw,sh);g.restore();
  };
  draw(face==='-back');draw(face!=='-back');
}
function scenery(walking:boolean){
  const x=state.x,y=roadY(r,x)+state.off;
  // 塔樓和書庫前稍稍抬高視線，腳程與人物比例維持不變。
  const nearTower=clamp((x-WIDTH+430)/320,0,1);
  const nearLibrary=r===1?clamp((430-abs(x-WIDTH*2/3))/320,0,1):0;
  const left=x-w*.48,top=y-h*(innerHeight<520?.66:.59+.097*Math.max(nearTower,nearLibrary));
  g.setTransform(dpr*zoom,0,0,dpr*zoom,0,0);g.save();g.translate(-left,-top);
  drawTerrain(g,r,left,top,w,h,art,still.matches);
  regions[r]!.stops.forEach((p,i)=>{
    const u=WIDTH*i/3;
    if(u<left-345||u>left+w+345)return;
    const v=roadY(r,u)-76;
    const height=station(i,u,v);
    const above=v-height-20/zoom;
    if(above>=top+115/zoom)label(p.name,u,above);
    else if(!townAt(r,x))label(p.name,u,v+132);
  });
  branches(r).forEach((p,i)=>{
    if(p.x<left-170||p.x>left+w+170)return;
    const entrance=roadY(r,p.x),side=Math.sign(p.y-entrance);
    stamp('prop-signpost',p.x-51,entrance+side*45);
    const muse='r'+(r+1)+'-'+String(i+1).padStart(2,'0');
    const height=stamp(art[muse]?muse:sites[r]![i]!,p.x,p.y-52,!!art[muse]);
    const done=has(state.solved,i);
    if(atSite(i))label((done?'✓ ':'')+lessons[r]![i]!.title,p.x,Math.max(top+118/zoom,p.y-height-73));
    if(abs(state.off)<50)label((side===1?'↓ ':'↑ ')+lessons[r]![i]!.title,p.x,entrance+side*104);
  });
  mist(g,r,left,top,w,h,state.max,state.depths);
  const edge=g.createLinearGradient(0,y-505,0,y+380);
  for(const t of [0,.125,.8,1])edge.addColorStop(t,t===0||t===1?'#f1ebd598':'#f1ebd500');
  g.fillStyle=edge;g.fillRect(left,top,w,h);
  party(x,y,walking);g.restore();
  if(drag){
    g.setTransform(dpr,0,0,dpr,0,0);
    const s=Math.max(1,Math.hypot(drag.dx,drag.dy)/38);
    g.beginPath();g.arc(drag.x,drag.y,49,0,Math.PI*2);g.strokeStyle='#ffde97';g.lineWidth=2;
    g.fillStyle='#10252175';g.fill();g.stroke();g.beginPath();g.arc(drag.x+drag.dx/s,drag.y+drag.dy/s,19,0,Math.PI*2);
    g.fillStyle='#f2d192ee';g.fill();
  }
}
function controls(){
  const finished=state.x>=WIDTH,next=regions[r]!.stops[Math.min(3,1+Math.floor(state.x*3/WIDTH))]!;
  const i=nearest(),walking=auto||target!==null;
  text('zone',regions[r]!.name+' ⌄');
  text('toward',finished?'已抵達'+next.name:'往 '+next.name);
  const seconds=Math.ceil((WIDTH-state.x)/SPEED);
  text('clock',Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'));
  $('where').style.left=100*state.x/WIDTH+'%';$('reached').style.width=100*state.max/WIDTH+'%';
  text('go',walking?'停下':abs(state.off)>36?'回大道':finished?'回程':'沿路走');
  text('count',total(state)+' / 10');$('notes').setAttribute('aria-label','旅途手札 '+total(state)+' / 10');
  const town=townAt(r,state.x);
  $('enter').hidden=!town||target!==null||abs(state.off)>36;
  if(town) text('enter','進入'+regions[r]!.stops[Math.round(state.x*3/WIDTH)]!.name);
  $('action').hidden=i<0||target!==null;
  if(i>=0)text('action',(atSite(i)?'查看':'探訪')+'・'+lessons[r]![i]!.title);
  const nextFork=branches(r).find(p=>p.x>state.x);
  const distance=nextFork?Math.ceil((nextFork.x-state.x)/SPEED):0;
  $('tip').hidden=!$('enter').hidden&&!$('action').hidden;
  text('tip',target!==null?(target<0?'走回大道':'沿岔路探索'):finished?'抵達終點 · 點左上角換區':
    i>=0?'岔路可自由探索，答錯可以重試':!walking && state.x===0?'拖曳行走，或點「沿路走」自動前進':
    distance?'下一條岔路約 '+distance+' 秒':'前方就是'+next.name);
}
streets.onclose=()=>{previous=0;controls();};
let lastSaved=0;
function tick(t:number){
  const dt=previous?clamp((t-previous)/1000,0,.25):0;previous=t;
  if(!modal.open&&!streets.open&&!document.hidden){
    const moving=move(dt);
    if(moving && (t-lastSaved>1000 || state.x===WIDTH || state.x%8000<1)){save();lastSaved=t;}
    scenery(moving);controls();
  }
  requestAnimationFrame(tick);
}
async function start(){
  const plates=(window as unknown as {plates:Record<string,string>}).plates;
  await Promise.all(Object.entries(plates).map(async([key,url])=>{
    const img=new Image();img.src=url;await img.decode();art[key]=img;
  }));
  ($('inn') as HTMLImageElement).src=plates['place-inn']!;
  ($('pen') as HTMLImageElement).src=plates['pin-read']!;
  resize();save();requestAnimationFrame(tick);
}
void start().catch(e=>{text('tip','圖檔載入失敗，請重新開啟。');console.error(e);});
