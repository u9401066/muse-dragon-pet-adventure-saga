import { useEffect, useRef } from 'react';
import { SCALE } from '../engine/realm.ts';
import { tarnCenter } from '../engine/landform/alpine.ts';
import { paintTarn } from './world/tarn.ts';
import { roadFile } from './road/art.ts';
import { urlOf } from './bundle.ts';

// 冰斗四周是山壁，地理誌借用野外地磚的畫法，從高處俯視全湖。
export function TarnPlate(){
  const paper=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=paper.current,g=canvas?.getContext('2d');
    if(!canvas||!g)return;
    const art:Record<string,HTMLImageElement>={};
    let closed=false;
    function draw(){
      if(!canvas||!g||closed)return;
      g.setTransform(2,0,0,2,0,0);
      g.fillStyle=art['ground-snow']&&g.createPattern(art['ground-snow'],'repeat')||'#cbd7e0';
      g.fillRect(0,0,442,340);
      const x=tarnCenter[0]*SCALE-221,y=tarnCenter[1]*SCALE-187;
      g.translate(-x,-y);paintTarn(g,x,y,442,art);
    }
    draw();
    void Promise.allSettled(['ground-snow','snow-rock','rock-a','rock-b'].map(async key=>{
      const img=new Image();img.src=await urlOf(roadFile(key));await img.decode();art[key]=img;
    })).then(draw);
    return ()=>{closed=true;};
  },[]);
  return <figure style={{margin:'8px 0'}}>
    <canvas ref={paper} width="884" height="680" style={{width:'100%',height:'auto'}} role="img" aria-label="冰斗湖俯視圖，北方在上，湖面西側的岩檻有一道白色水花"/>
    <figcaption>北方在上。找找岸邊的白色水花，雪水從哪裡流出去？</figcaption>
  </figure>;
}
