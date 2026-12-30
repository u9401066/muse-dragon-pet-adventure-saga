// 離線挑樹。逐件解碼一次，合成只保留灰階、透明度和輪廓，不寫出幾千張貼圖。
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {parts, layers, candidates, shape, type Recipe} from './tree.ts';
import {stems} from './parts.ts';

function decode(divisor:number){return new Map(parts.map(p=>{
  const w=Math.round(p.w/divisor),h=Math.round(p.h/divisor);
  const raw=execFileSync('magick',[import.meta.dir+'/art/'+p.file,'-resize',w+'x'+h+'!','-depth','8','rgba:-']);
  return [p.file,{raw,w,h}];
}));}
const draft=decode(4),original=decode(1);
const width=192, height=96, words=width*height/32;

function raster(recipe:Recipe,full=false) {
  const div=full?1:4,stride=624/div,images=full?original:draft;
  const light=new Uint8Array(stride*Math.ceil(542/div)),alpha=new Uint8Array(light.length);
  for(const [p,flip] of layers(recipe)){
    const {w,h,raw}=images.get(p.file)!;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=i+Math.round(p.x/div),k=(j+Math.round(p.y/div))*stride+(flip?stride-1-x:x);
      const m=(j*w+i)*4,a=raw[m+3]!/255;
      const grey=.21*raw[m]!+.72*raw[m+1]!+.07*raw[m+2]!;
      light[k]=Math.round(light[k]!*(1-a)+a*grey);
      alpha[k]=Math.round(alpha[k]!*(1-a)+255*a);
    }
  }
  const [,cx,base]=stems[recipe[0]]!.root;
  const bottom=Math.round(base/div);
  const y0=Math.floor(alpha.findIndex(x=>x>=128)/stride);
  const k=(bottom+1-y0)/height;
  if(y0<0||alpha.slice(stride*(bottom-3)).every(x=>x<128))
    throw Error('幹根未著地 '+recipe);
  const mask=new Uint32Array(words),mirror=new Uint32Array(words);
  const grey=new Uint8Array(width*height),small=new Uint32Array(24),reverse=new Uint32Array(24);
  let count=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const u=Math.floor(cx/div+(x-width/2+.5)*k),v=Math.floor(y0+(y+.5)*k);
    const n=u+v*stride;
    let level=0;
    if(full){
      // 最後逐對複核用原圖覆蓋率，避免細葉剛好落在單一取樣點之外。
      const left=Math.round(cx+(x-width/2)*k),right=Math.round(cx+(x-width/2+1)*k);
      const top=Math.round(y0+y*k),end=Math.round(y0+(y+1)*k);
      const area=(end-top)*(right-left);
      let sum=0;
      for(let j=top;j<end;j++)for(let i=Math.max(0,left);i<Math.min(right,stride);i++){
        const at=j*stride+i;
        sum+=alpha[at]!;level+=light[at]!;
      }
      if(sum<128*area)continue;
      level=Math.round(level/area);
    } else {
      if(u<0||u>=stride||alpha[n]!<128)continue;
      level=light[n]!;
    }
    const b=x+y*width,rev=(y+1)*width-x-1;
    grey[b]=level;
    mask[b>>>5]!|=1<<(b&31);
    mirror[rev>>>5]!|=1<<(rev&31);
    if(x%6===2&&y%4===2){
      small[y>>>2]!|=1<<Math.floor(x/6);
      reverse[y>>>2]!|=1<<(31-Math.floor(x/6));
    }
    count++;
  }
  return {recipe,count,mask,mirror,small,reverse,grey};
}
type Sample=ReturnType<typeof raster>;
function bits(w:number){
  w-=(w>>>1)&0x55555555;
  w=(w&0x33333333)+((w>>>2)&0x33333333);
  return Math.imul((w+(w>>>4))&0xf0f0f0f,0x1010101)>>>24;
}
function distance(a:Sample,b:Sample) {
  let d=0,r=0;
  for(let i=0;i<a.small.length;i++){
    d+=bits(a.small[i]!^b.small[i]!);
    r+=bits(a.small[i]!^b.reverse[i]!);
  }
  return Math.min(d,r);
}
function ssim(a:Sample,b:Sample,flip:boolean) {
  let aa=0,bb=0,ab=0,A=0,B=0,n=0;
  for(let i=0;i<a.grey.length;i++){
    const x=a.grey[i]!,y=b.grey[flip?i+width-1-2*(i%width):i]!;
    if(!x&&!y)continue;
    n++; A+=x;B+=y;aa+=x*x;bb+=y*y;ab+=x*y;
  }
  const x=A/n,y=B/n,c1=6.5025,c2=58.5225;
  return (2*x*y+c1)*(2*(ab/n-x*y)+c2)/((x*x+y*y+c1)*(aa/n+bb/n-x*x-y*y+c2));
}
// 先比正面和鏡射剪影，達門檻才比無背景的灰階結構。
function pair(a:Sample,b:Sample){
  let direct=0,mirror=0;
  for(let i=0;i<words;i++){
    direct+=bits(a.mask[i]!&b.mask[i]!);
    mirror+=bits(a.mask[i]!&b.mirror[i]!);
  }
  const total=a.count+b.count;
  const d=direct/(total-direct),m=mirror/(total-mirror),iou=Math.max(d,m);
  const score=Math.max(d>=.92?ssim(a,b,false):0,m>=.92?ssim(a,b,true):0);
  return {iou,score};
}
const all=Array.from(candidates(),r=>raster(r));
const pool=all.slice(),near=pool.map(()=>Infinity), kept:Sample[]=[];
const seen=new Map<number,number>(),nearest:{id:number;iou:number}[]=[];
let excluded=0,high=0,compared=0;
while(kept.length<1000){
  let next=-1,best=-Infinity;
  for(let i=0;i<pool.length;i++){
    const s=pool[i]!;
    const weight=near[i]!-20*(seen.get(shape(s.recipe))??0);
    if(weight>best){best=weight;next=i}
  }
  if(next<0)throw Error('可辨識候選不足');
  const [preview]=pool.splice(next,1);near.splice(next,1);
  const s=raster(preview!.recipe,true);
  let close={id:-1,iou:0},bad=false;
  const updates:number[]=[];
  for(const [id,b] of kept.entries()){
    const {iou,score}=pair(s!,b);
    if(score>=.94){bad=true;break}
    if(iou>close.iou)close={id,iou};
    updates.push(iou);
  }
  if(bad){excluded++;continue}
  const key=shape(s!.recipe);
  seen.set(key,1+(seen.get(key)??0));
  for(const [i,iou] of updates.entries()){
    compared++;if(iou>=.92)high++;
    if(iou>nearest[i]!.iou)nearest[i]={id:kept.length,iou};
  }
  nearest.push(close);kept.push(s!);
  for(let i=0;i<pool.length;i++)near[i]=Math.min(near[i]!,distance(pool[i]!,preview!));
}
const rows=kept.map(({recipe},i)=>[i+1,...recipe,nearest[i]!.id+1,nearest[i]!.iou.toFixed(5)].join('\t'));
writeFileSync(import.meta.dir+'/stock.tsv',['編號\t幹\t冠\t左\t右\t前景\t最接近編號\t剪影交並比',...rows,''].join('\n'));
console.log({candidates:all.length,kept:kept.length,crowns:seen.size,excluded,compared,high,max:Math.max(...nearest.map(n=>n.iou))});
