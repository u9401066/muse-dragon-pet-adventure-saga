import { entrances, townPreview } from './town.ts';
import { WIDTH } from './route.ts';
import { regions } from '../../../src/content/maps/kingdom.json';
import { lens,span } from './scale.ts';

const keys=regions.map(z=>z.stops.map(p=>Object.keys(entrances).find(k=>entrances[k]!.name===p.name)));
export function townAt(r:number,x:number){
  const index=Math.round(x*3/WIDTH);
  return Math.abs(x-index*WIDTH/3)<=118?keys[r]![index]:undefined;
}

// 進城暫停長路。只保留當前街景，關閉即釋放二倍畫布，瀏覽不寫入任何探索格。
export function openStreet(box:HTMLDialogElement,id:string,art:Record<string,HTMLImageElement>){
  const $=(key:string)=>box.querySelector<HTMLElement>('#'+key)!;
  const canvas=box.querySelector('canvas')!,g=canvas.getContext('2d',{alpha:false})!;
  const p=entrances[id]!,map=townPreview(id,art);
  let x=p.x,y=p.y,all=false,z=1;
  let drag:{x:number;y:number;id:number}|undefined;
  $('district').textContent=p.name;
  const render=()=>{
    const w=innerWidth,h=innerHeight,dpr=Math.min(2,devicePixelRatio);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    const a=map.width/2,b=map.height/2;
    z=all?Math.min((w-18)/a,(h-148)/b):lens(w,h)*1.35;
    const limit=(n:number,s:number,viewport:number)=>s<viewport?s/2:Math.min(s-viewport/2,Math.max(viewport/2,n));
    x=limit(x,a,w/z);y=limit(y,b,h/z);
    g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#251b13';g.fillRect(0,0,w,h);
    g.imageSmoothingQuality='high';
    g.drawImage(map,w/2-x*z,h/2-y*z,a*z,b*z);
    $('view').textContent=all?'近看':'看全鎮';
    $('local').querySelector('i')!.style.width=span(2)*z+'px';
  };
  canvas.onpointerdown=e=>{
    if(drag)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    if(all){x+=(e.clientX-innerWidth/2)/z;y+=(e.clientY-innerHeight/2)/z;all=false;render();}
  };
  canvas.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    x+=(drag.x-e.clientX)/z;y+=(drag.y-e.clientY)/z;drag.x=e.clientX;drag.y=e.clientY;render();
  };
  canvas.onlostpointercapture=()=>{drag=undefined;};
  box.onkeydown=e=>{
    const d=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]} as Record<string,[number,number]>)[e.key];
    if(!d)return;
    e.preventDefault();all=false;x+=d[0]*42;y+=d[1]*42;render();
  };
  $('view').onclick=()=>{all=!all;render();};
  $('center').onclick=()=>{all=false;x=p.x;y=p.y;render();};
  $('leave').onclick=()=>box.close();
  window.addEventListener('resize',render);
  box.addEventListener('close',()=>{
    window.removeEventListener('resize',render);
    canvas.width=map.width=1;
    canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=null;
    box.onkeydown=$('view').onclick=$('center').onclick=$('leave').onclick=null;
  },{once:true});
  box.showModal();render();
}
