import { execFileSync } from 'node:child_process';
import { renameSync, writeFileSync } from 'node:fs';

// 只收這批原畫的輸出規格。禁止拿已壓縮的遊戲圖回頭再銳化。
const sizes: Record<string, [number,number]> = {
  camphor:[648,632], 'camphor-winter':[648,632], taiwania:[498,848],
  'form-camphor':[456,384], 'form-fern-tree':[386,428], 'form-rain-tree':[462,412],
  'form-banyan':[420,352], 'form-red-cypress':[448,460], 'form-fir':[348,452],
  litter:[768,512], humus:[512,512],
  'form-snow':[272,462],'form-winter':[444,390],'form-cypress':[452,452],'form-juniper':[300,186],'form-taiwania':[324,536],'form-autumn':[468,382],
};

/** 僅在原畫縮編的最後一步加強實體紋理。鄰域含透明像素、極強反差及平坦處照原樣。 */
export function sharpen(p:Uint8Array, width:number, height:number) {
  if (p.length!==width*height*4) throw Error('原畫寬高不合');
  const out=new Uint8Array(p), stride=4*width;
  const luma=(i:number)=>(54*p[i]!+183*p[i+1]!+19*p[i+2]!)/256;
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
    const i=y*stride+x*4;
    if(Math.min(p[i+3]!,p[i-1]!,p[i+7]!,p[i+3-stride]!,p[i+3+stride]!)<242)continue;
    const a=luma(i-4),b=luma(i+4),c=luma(i-stride),d=luma(i+stride),v=luma(i);
    const lo=Math.min(a,b,c,d,v),hi=Math.max(a,b,c,d,v);
    if(hi-lo<8||hi-lo>170)continue;
    const delta=Math.round(Math.max(-7,lo-v,Math.min(7,hi-v,(v-(a+b+c+d)/4)*.32)));
    for(let k=i;k<i+3;k++)out[k]=Math.min(255,Math.max(0,p[k]!+delta));
  }
  return out;
}

if(import.meta.main){
  const [key,file]=process.argv.slice(2);
  if (!key||!Object.hasOwn(sizes,key)||!file?.endsWith('.png'))throw Error('請指定素材表中的項目與 PNG 原畫');
  const [w,h]=sizes[key]!,size=w+'x'+h;
  const args={maxBuffer:12*1024*1024};
  const raw=execFileSync('magick',[file,'-resize',size+'!','-depth','8','rgba:-'],args);
  const dest='assets/map/'+(key.startsWith('form-')||key==='litter'||key==='humus'?'woodland/':'millstone/')+key+'.webp';
  const encoded=execFileSync('magick',['-size',size,'-depth','8','rgba:-','-quality','82','-define','webp:alpha-quality=82','-define','webp:method=6','webp:-'],{...args,input:sharpen(raw,w,h)});
  writeFileSync(dest+'.tmp',encoded);
  renameSync(dest+'.tmp',dest);
  console.log(dest,size,encoded.length);
}
