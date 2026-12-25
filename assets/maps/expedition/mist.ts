import { branches,roadY } from './route.ts';

export function exploredDepths(r:number,visited:number,depths?:unknown) {
  return branches(r).map((p,i)=>{
    const end=Math.abs(p.y-roadY(r,p.x));
    const n=Array.isArray(depths)?depths[i]:0;
    return visited&(1<<i)?end:Number.isFinite(n)?Math.min(end,Math.max(0,n)):0;
  });
}

// 只記岔路上走到的最深處。大道上的橫向微調、路過路口與搭驛馬都不開岔路。
export function reveal(r:number,x:number,off:number,depths:number[]) {
  if(Math.abs(off)<=36)return;
  branches(r).forEach((p,i)=>{
    if(Math.abs(p.x-x)<46 && (p.y-roadY(r,p.x))*off>0)
      depths[i]=Math.max(depths[i]!,Math.min(Math.abs(off),Math.abs(p.y-roadY(r,p.x))));
  });
}

// 先在低解析度畫布烘出一片柔霧，避免分條在非整數鏡頭倍率下留下接縫。
let veil:HTMLCanvasElement|undefined;
function bank(){
  if(veil)return veil;
  const tile=document.createElement('canvas');tile.width=128;tile.height=230;
  const ctx=tile.getContext('2d')!;
  for(let x=0;x<tile.width;x++){
    const t=(x-63.5)/64,start=28+4*Math.cos(x/12)+2*Math.sin(x/5.75);
    const fog=ctx.createLinearGradient(0,start,0,start+31);
    fog.addColorStop(0,'#f3ecd700');fog.addColorStop(1,'#eee6cdfa');
    ctx.globalAlpha=(1-t*t)**2;ctx.fillStyle=fog;ctx.fillRect(x,0,1,tile.height);
  }
  veil=tile;return tile;
}

export function mist(g:CanvasRenderingContext2D,r:number,left:number,top:number,w:number,h:number,max:number,depths:number[],sight=0){
  // 望遠只推開霧邊，不把還沒走過的路寫進手札。
  const reach=1+sight;
  const ahead=g.createLinearGradient(max+84*reach,0,max+273*reach,0);
  ahead.addColorStop(0,'#f5e9c900');ahead.addColorStop(1,'#ede3c9f5');
  g.fillStyle=ahead;g.fillRect(left,top,w,h);
  branches(r).forEach((p,i)=>{
    if(p.x<left-260||p.x>left+w+260)return;
    const y=roadY(r,p.x),dir=Math.sign(p.y-y),end=Math.abs(p.y-y);
    const distance=depths[i]!;
    if(distance>=end)return;
    g.save();g.translate(p.x,y);g.scale(1,dir);
    g.globalAlpha=Math.min(1,(end-distance)/85);
    g.drawImage(bank(),-256,distance,512,920*reach);
    g.restore();
  });
}
