import type { Term } from '../../../assets/map/daylight/calendar.ts';

// 欒樹原畫是秋果。由場景紋理管理器按季共用一張，保留樹幹、根部、明暗與腳點。
// 只在首次看見該季的樹時處理原圖大小，絕不逐幀或逐株讀回畫面。
export function seasonalCrown(img:HTMLImageElement,term:Exclude<Term,'first'|'winter'>) {
  const canvas=document.createElement('canvas');
  const w=canvas.width=img.naturalWidth,h=canvas.height=img.naturalHeight;
  const g=canvas.getContext('2d',{willReadFrequently:true})!;
  g.drawImage(img,0,0);
  const leaves=g.getImageData(0,0,w,Math.ceil(h*.72)), p=leaves.data;
  const spring=term==='second';
  for(let i=0;i<p.length;i+=4){
    if(!p[i+3])continue;
    const y=Math.floor(i/4/w);
    const red=p[i]!,green=p[i+1]!,blue=p[i+2]!;
    const fruit=red>green*1.19 && red>84 && y<h*.48;
    const leaf=green>blue*1.22 && red<green*1.18 && green>35;
    if(!fruit&&!leaf)continue;
    const light=(red*.34+green*.55+blue*.11);
    p[i]=light*(spring?.93:.78);p[i+1]=light*(spring?1.18:1.05);p[i+2]=light*(spring?.44:.42);
  }
  g.putImageData(leaves,0,0);
  return canvas;
}
