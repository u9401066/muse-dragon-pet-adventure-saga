import { contours } from '../engine/landform/contours.ts';
import { courses,surveyStreams } from '../engine/landform/hydrograph.ts';
import { brooks } from '../engine/landform/brooks.ts';
import type { Realm } from '../engine/realm.ts';
import { edge,side,project,type SheetData } from './peak-survey.ts';

const palette=[[186,203,164],[221,217,164],[234,203,155],[204,157,121],[177,130,109],[248,239,213]];

// 色階相對於此幅地形。高程取原值，陰影只改明暗。
function relief(d:SheetData){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=side;
  const c=canvas.getContext('2d')!,pixels=c.createImageData(side,side),z=d.z;
  for(let k=0;k<z.length;k++){
    const x=k%side,y=Math.floor(k/side),a=z[k]!;
    const u=Math.min(4.999,Math.max(0,(a-d.lo)*5/(d.hi-d.lo||1)));
    const i=Math.floor(u),t=u-i;
    const delta=(n:number)=>d.mask[n]?a:z[n]??a;
    const dx=x&&x<edge?delta(k+1)-delta(k-1):0,dy=y&&y<edge?delta(k+side)-delta(k-side):0;
    const light=1+.24*Math.tanh((dx+dy)*edge/(d.hi-d.lo||1)*.11);
    for(let b=0;b<3;b++)pixels.data[4*k+b]=(palette[i]![b]!*(1-t)+palette[i+1]![b]!*t)*light;
    pixels.data[4*k+3]=255;
  }
  c.putImageData(pixels,0,0);
  return canvas;
}

export function paint(canvas:HTMLCanvasElement,d:SheetData,interval:number,r:Realm){
  const c=canvas.getContext('2d')!;
  // 所有座標以 768 畫布單位表示。129 個取樣點的首尾格心對準圖框。
  const size=768,scale=size/edge;
  c.setTransform(canvas.width/size,0,0,canvas.height/size,0,0);
  c.drawImage(relief(d),-scale/2,-scale/2,side*scale,side*scale);
  const levels:number[]=[];
  if(!d.intervals.includes(interval))throw Error('未支援的等高距');
  for(let n=(Math.floor(Math.max(d.lo,0)/interval)+1)*interval;n<=d.hi;n+=interval)levels.push(n);
  const field={elevation:(x:number,y:number)=>d.z[y*side+x]!,slope:()=>0};
  const lines=contours(field,edge,edge,1,levels);
  c.save();
  c.scale(scale,scale);
  for(const line of lines){
    const index=line.meters%(interval*5)===0;
    c.lineWidth=(index?2.7:1.5)/scale;
    c.strokeStyle=index?'#63361fe0':'#754325a6';
    c.stroke(new Path2D(line.path));
  }
  c.restore();
  if(d.s.reference===undefined){
    c.lineJoin='round';
    for(const [i,path] of [...courses(r),...brooks.map(b=>b.path),...surveyStreams.map(b=>b.path)].entries()){
      c.beginPath();
      for(const p of path){
        const [x,y]=project(d.s,p);
        c.lineTo(x*scale,y*scale);
      }
      c.lineWidth=i<5?4:2.6;
      c.strokeStyle='#196985';
      c.stroke();
    }
    // 把海、湖及尚未探索處蓋在等高線上，水面不顯示水深。
    const layer=document.createElement('canvas');
    layer.width=layer.height=side;
    const ctx=layer.getContext('2d')!,mask=ctx.createImageData(side,side);
    for(let k=0;k<d.mask.length;k++)if(d.mask[k])mask.data.set(d.mask[k]===2?[234,229,216,255]:[139,193,204,255],4*k);
    ctx.putImageData(mask,0,0);
    c.drawImage(layer,-scale/2,-scale/2,side*scale,side*scale);
  }
  c.font='bold 28px serif';
  c.textAlign='center';c.textBaseline='middle';
  const labels:number[][]=[];
  for(const [i,p] of d.s.peaks.entries()){
    const [u,v]=project(d.s,p.at),x=u*scale,y=v*scale;
    // 峰距太近時只搬編號，短線仍指向原頂點。
    let b=y;
    while(labels.some(([px,py])=>Math.hypot(px!-x,py!-b)<45))b+=y>size/2?-46:46;
    labels.push([x,b]);
    c.fillStyle='#8d301c';c.strokeStyle='#fff6d4';c.lineWidth=4;
    if(b!==y){c.fillRect(x-2,Math.min(b,y),4,Math.abs(b-y));c.fillRect(x-5,y-5,10,10);}
    c.beginPath();c.arc(x,b,20,0,2*Math.PI);c.fill();c.stroke();
    c.fillStyle='#fff6d4';c.fillText(String(i+1),x,b+1);
  }
  annotate(c,d,interval,labels);
}

// 在橫、直測線上找粗等高線與格邊的內插交點。避開水面、霧、圖框和峰頂編號。
function annotate(c:CanvasRenderingContext2D,d:SheetData,interval:number,labels:number[][]){
  const occupied=labels.slice();
  const step=interval*5;
  c.lineJoin='round';c.lineWidth=7;c.strokeStyle='#ffefd2';c.fillStyle='#66321c';
  for(let pass=0;pass<2;pass++){
    const marked=new Set<number>();
    for(const sideStep of [61,31,95,16,112,48,80]){
      const stride=pass?side:1;
      for(let i=11;i<edge-10;i++){
        const k=pass?i*side+sideStep:sideStep*side+i;
        const a=d.z[k]!,b=d.z[k+stride]!;
        if(a===b||d.mask[k]||d.mask[k+stride])continue;
        const n=(Math.floor(Math.min(a,b)/step)+1)*step;
        if(n<=0||n>Math.max(a,b)||marked.has(n))continue;
        const cross=i+(n-a)/(b-a);
        const x=(pass?sideStep:cross)*6,y=(pass?cross:sideStep)*6;
        if(occupied.some(([u,v])=>Math.hypot((x-u!)/1.55,y-v!)<91))continue;
        c.strokeText(String(n),x,y);
        c.fillText(String(n),x,y);
        marked.add(n);occupied.push([x,y]);
        if(occupied.length-labels.length>=6)return;
      }
    }
  }
}
