// 行走重播。沿路心移動相機，扣掉鏡頭的平移後只比較重疊區，人物另外畫。
// 地面和前景取自實際 Ground、Survey；固定光線及生物，避免把有意的動畫當成跳圖。
import { preview, marks082 } from '../preview.ts';
import { roads } from '../plan082.ts';
import { SCALE as S, type Pt, Lines } from '../../../../src/engine/realm.ts';
import { Survey, wayside } from '../../../../src/ui/world/survey.ts';
import { TILE } from '../../../../src/ui/world/land.ts';
import { LandImages, district } from '../../../../src/ui/world/district.ts';
import { animalArt } from '../../../../src/ui/world/fauna.ts';
import { roadFile } from '../../../../src/ui/road/art.ts';
import { forks080 } from '../../../map/span080/forks/sheet.ts';
import front from '../../../map/party/frames/road-3/road-3-front.webp';
import back from '../../../map/party/frames/road-3/road-3-back.webp';
import side from '../../../map/party/frames/road-3/road-3-side.webp';
const lanes:[string,number,number][]=[
 ['ferry-pass-2',872,997],['pass-spur',874,1000],['pass-gate',866,1000],
 ['pass-bridge',870.26,1022.85],['w5-after-the-big-wind',872,1031],
 ['w3-well-that-bites',875.4,1052],['paper-library',292,752],
 ['cloud-road-2',785,612],['fifth-road-1',472,799],['village-12',998,1245],
 ['village-bridge',1032.7,1247.36],['cloud-road-1',585.41,628.14],
 ['west-coast-1',483.58,1207.08],['inn-east',442,775],
];
const w=innerWidth,h=innerHeight,board=document.createElement('canvas');
board.width=w;board.height=h;document.body.appendChild(board);
const ctx=board.getContext('2d',{willReadFrequently:true})!;
const read=async(url:string)=>{
  if(!url)throw Error('缺少圖片位置');
  const img=new Image();img.src=url;await img.decode();return img;
};
const child=Promise.all([front,back,side].map(read));
const world=preview(),land=new LandImages(k=>read(roadFile(k))),survey=new Survey(world,world.faded,land.art,0);
const props=[...survey.fixtures,...wayside(marks082(world))];
const {round,hypot,floor,min,max,abs}=Math;
function track(id:string,x:number,y:number){
  const fork=forks080.find(s=>s.id===id);
  const pts=fork?[fork.mouth!,fork.at]:roads.find(r=>r.id===id)!.pts as [number,number][];
  const touch=new Lines([pts]).near(x,y,15)!;
  const dots:Pt[]=[pts[0]!];
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[c,d]=pts[i]!;
    const n=Math.ceil(hypot(c-a,d-b)*S/4);
    for(let q=1;q<=n;q++)dots.push([a+(c-a)*q/n,b+(d-b)*q/n]);
  }
  let best=Infinity,k=0;
  dots.forEach(([a,b],i)=>{const dist=hypot(a-touch.at[0],b-touch.at[1]);if(dist<best){best=dist;k=i}});
  const start=max(0,min(k-52,dots.length-105));
  return dots.slice(start,start+105);
}
async function ride(index:number){
  const [id,x,y]=lanes[index]!,points=track(id,x,y);
  const frames=await child,cache=new Map<string,{tile:HTMLCanvasElement;growth:ReturnType<typeof survey.sow>}>();
  const photos:string[]=[],cold:number[]=[],warm:number[]=[],diffs:number[]=[];
  let px=0,py=0,last=-1,changes=0,count=0,old:Uint8ClampedArray|undefined;
  const nearby=props.filter(f=>f.width&&f.url&&points.some(([x,y])=>abs(f.x-x*S)<w/2+f.width!*.5+16&&abs(f.y-y*S)<h/2+f.width!*2+16));
  const stands=await Promise.all(nearby.map(async f=>({f,img:await read(f.url)})));
  const xs=points.map(p=>round(p[0]*S)-floor(w/2)),ys=points.map(p=>round(p[1]*S)-floor(h/2));
  for(const [k,p] of points.entries()){
    const cell=district(...p),t=performance.now(),X=xs[k]!,Y=ys[k]!;
    let made=false;
    if(cell!==last){
      if(k)changes++;
      await land.enter(world,p).all;
      if(!land.complete(world,p))throw Error('區域圖片未齊 '+id);
      last=cell;
      cache.clear();
    }
    const extra=[];
    ctx.clearRect(0,0,w,h);
    // 多看一圈，讓鄰磚樹冠在樹根進畫面前就能看見。
    for(let i=floor((X-190)/TILE);i<=floor((X+w+190)/TILE);i++)
      for(let j=floor((Y-24)/TILE);j<=floor((Y+h+350)/TILE);j++){
        const key=i+'/'+j;
        let part=cache.get(key);
        if(!part){
          made=true;
          part={tile:survey.relief.project(survey.ground.tile(i,j),i,j),growth:survey.sow(key,props)};
          cache.set(key,part);
        }
        ctx.drawImage(part.tile,2,2,TILE,TILE,i*TILE-X,j*TILE-Y,TILE,TILE);
        for(const a of part.growth){
          if(animalArt[a.key])continue;
          const image=land.art[a.key];
          if(image)extra.push({image,x:a.x,y:a.y-survey.relief.lift(a.x,a.y),w:a.w,h:a.h,flip:a.flip});
        }
      }
    for(const {f,img} of stands)extra.push({image:img,x:f.x,y:f.y,w:f.width!,h:f.width!*img.height/img.width,flip:false});
    for(const a of extra.sort((a,b)=>a.y-b.y)){
      ctx.save();ctx.translate(round(a.x)-X,round(a.y)-Y);
      if(a.flip)ctx.scale(-1,1);
      ctx.drawImage(a.image,-a.w/2,-a.h,a.w,a.h);ctx.restore();
    }
    (made?cold:warm).push(performance.now()-t);
    // 讀回成本不計入繪圖時間。每次相機移動都比對，留出畫面四邊反鋸齒範圍。
    const now=ctx.getImageData(0,0,w,h).data;
    if(old){
      let changed=0;
      for(let j=8;j<h-8;j+=3)for(let i=8;i<w-8;i+=3){
        const a=4*(j*w+i),b=a+4*((Y-py)*w+X-px);
        if(now[a+3]!<250)throw Error('地磚漏底 '+id+' '+i+'/'+j);
        if(max(abs(now[a]!-old[b]!),abs(now[a+1]!-old[b+1]!),abs(now[a+2]!-old[b+2]!))>24)changed++;
        count++;
      }
      diffs.push(changed);
    }
    const dx=X-px,dy=Y-py;
    old=now;px=X;py=Y;
    const frame=floor(k/2)%8;
    ctx.save();ctx.translate(w/2,h/2-survey.relief.lift(p[0]*S,p[1]*S));
    if(dx<0)ctx.scale(-1,1);
    ctx.drawImage(frames[abs(dx)>abs(dy)?2:dy<0?1:0]!,frame%4*256,floor(frame/4)*256,256,256,-32,-56,64,64);
    ctx.restore();
    if(k===0||k===floor(points.length/2)||k===points.length-1)photos.push(board.toDataURL('image/jpeg',.88).split(',')[1]!);
    if(k%8===0)await new Promise(requestAnimationFrame);
  }
  return {id,frames:points.length,count,changes,peak:max(...diffs),total:diffs.reduce((a,b)=>a+b,0),cold,warm,photos};
}
Object.assign(window,{ride,routes:lanes.map(s=>s[0])});
