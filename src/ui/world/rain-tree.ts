import type { Term } from '../../../assets/map/daylight/calendar.ts';
import { sample } from '../../engine/realm.ts';

function tuftAt(x:number,y:number,scale:number) {
  const u=x/scale,v=y/scale,i=Math.floor(u),j=Math.floor(v);
  const a=u-i,b=v-j;
  return (sample(i,j,scale)*(1-a)+sample(i+1,j,scale)*a)*(1-b)
    +(sample(i,j+1,scale)*(1-a)+sample(i+1,j+1,scale)*a)*b;
}

// 欒樹原畫是秋果。由場景紋理管理器按季共用一張，保留樹幹、根部、明暗與腳點。
// 只在首次看見該季的樹時處理原圖大小，絕不逐幀或逐株讀回畫面。
export function seasonalCrown(img:HTMLImageElement,term:Exclude<Term,'first'>) {
  const canvas=document.createElement('canvas');
  const w=canvas.width=img.naturalWidth,h=canvas.height=img.naturalHeight;
  const g=canvas.getContext('2d',{willReadFrequently:true})!;
  g.drawImage(img,0,0);
  const leaves=g.getImageData(0,0,w,Math.ceil(h*.72)), p=leaves.data;
  const winter=term==='winter', spring=term==='second';
  for(let i=0;i<p.length;i+=4){
    if(!p[i+3])continue;
    const x=i/4%w,y=Math.floor(i/4/w);
    const red=p[i]!,green=p[i+1]!,blue=p[i+2]!;
    const fruit=red>green*1.19 && red>84 && y<h*.48;
    const leaf=green>blue*1.22 && red<green*1.18 && green>35;
    if(!fruit&&!leaf)continue;
    const light=(red*.34+green*.55+blue*.11);
    if(winter) {
      // 按枝梢成簇落葉。位置固定，折返或縮放都不會閃爍。
      const tuft=tuftAt(x,y,13)*.43+tuftAt(x,y,5)*.32+sample(x,y,703)*.25;
      p[i+3]=p[i+3]!*Math.min(1,Math.max(0,(tuft-(fruit?.45:.35))*6));
      p[i]=light*.91;p[i+1]=light*.8;p[i+2]=light*.56;
    } else {
      p[i]=light*(spring?.93:.78);p[i+1]=light*(spring?1.18:1.05);p[i+2]=light*(spring?.44:.42);
    }
  }
  g.putImageData(leaves,0,0);
  return canvas;
}
