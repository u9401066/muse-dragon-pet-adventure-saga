// 地磚巡檢專用。座標一律是投影前的世界像素，兩層的交界按實際繪圖資料量測。
import { approaches, waterAt, type Bed } from '../../../../src/engine/creeks.ts';
import { HALF, SCALE as S, type Pt, type Realm } from '../../../../src/engine/realm.ts';
import { TILE } from '../../../../src/ui/world/land.ts';
import { curvedPath } from '../../../map/road051/bends.ts';
import { directions } from './plan.ts';

const {floor,hypot,max,min}=Math;
const half=HALF.trail*S;
type XY=Pick<Bed,'x'|'y'>;
type Paint=CanvasRenderingContext2D;
const dist=(a:XY,b:XY)=>hypot(a.x-b.x,a.y-b.y);
const pixel=(x:number,y:number)=>floor(y)*131072+floor(x);

// 前後各走半個路寬量一次，以免把原本的尖角細切成很多小段就通過。
export function turns(trail:readonly Pt[],path:readonly Bed[]){
  const pts=[...trail.map(([x,y])=>({x:x*S,y:y*S})),...path.slice(1)];
  const join=trail.length-1;
  const reach=(k:number,step:number)=>{
    let left=half, a=pts[k]!;
    for(let j=k+step;j>=0 && j<pts.length;j+=step){
      const b=pts[j]!;
      const d=dist(a,b);
      if(d>=left)return {x:a.x+(b.x-a.x)*left/d,y:a.y+(b.y-a.y)*left/d};
      left-=d;a=b;
    }
    return a;
  };
  const angle=(a:XY,b:XY,c:XY)=>directions([a.x,a.y],[b.x,b.y],[c.x,c.y]);
  let sharp=0,bend=0;
  for(let k=join;k<pts.length-1;k++){
    const p=pts[k]!;
    sharp=max(sharp,angle(pts[k-1]!,p,pts[k+1]!));
    bend=max(bend,angle(reach(k,-1),p,reach(k,1)));
  }
  const gap=dist(pts[join]!,path[0]!);
  return {gap,sharp,bend,bad:!(gap<.25 && sharp<30 && bend<70)};
}

export function storyReview(r:Realm,current:boolean){
  // plan 是另一份候選路網，沒有這一組正式地圖的故事圖腳。
  const sites=current?approaches(r):[];
  const wet=waterAt(r);
  const records=sites.map(q=>{
    const {x,y}=q.path[0]!,id='r'+(1+q.spot.region)+'-'+String(q.spot.fork+1).padStart(2,'0');
    // 0.8.4 在故事圈直接續畫 q.path。相同的量尺也套用在正式繪製的路尾。
    const old=turns(curvedPath(r.trails.lines[q.id]!,HALF.trail),q.path);
    return {id,x,y,old,ink:new Set<number>(),path:undefined as readonly Bed[]|undefined,
      main:false,changed:0,water:0,spikes:0};
  });
  let trails:readonly (readonly Pt[])[]|undefined;
  function road(lines:readonly (readonly Pt[])[],X:number,Y:number,painted:(x:number,y:number)=>boolean){
    trails=lines;
    for(const [i,v] of records.entries()){
      const end=lines[i]?.at(-1);
      if(!end)continue;
      const x=floor(end[0]*S)-X,y=floor(end[1]*S)-Y;
      if(x>=0&&x<TILE&&y>=0&&y<TILE)v.main=painted(x,y);
    }
  }

  // 在實際的填色前後讀回 RGB；再用同一個 Path2D、變換及裁切區取覆蓋範圍，立即復原。
  function beforeBed(g:Paint,id:number,path:readonly Bed[],bed:Path2D){
    const v=records[id];
    if(!v)return undefined;
    const {width,height}=g.canvas,pad=(width-TILE)/2, matrix=g.getTransform();
    const X=pad-matrix.e,Y=pad-matrix.f;
    const read=()=>g.getImageData(0,0,width,height);
    const before=read().data;
    return ()=>{
      const after=read();
      g.save();g.globalAlpha=1;g.fillStyle='#ff00ff';g.fill(bed);g.restore();
      const mask=read().data;
      g.putImageData(after,0,0);
      v.path=path;
      for(let y=0;y<TILE;y++)for(let x=0;x<TILE;x++){
        const k=((y+pad)*width+x+pad)*4;
        if(mask[k]!<210||mask[k+1]!>45||mask[k+2]!<210)continue;
        const a=X+x+.5,b=Y+y+.5;
        v.ink.add(pixel(a,b));
        if(before[k]!==after.data[k]||before[k+1]!==after.data[k+1]||before[k+2]!==after.data[k+2])v.changed++;
        if(wet(a/S,b/S)||!r.dryGround(a/S,b/S,0))v.water++;
        // 碎邊容許 3 px，仍限制最大路幅，不能靠同步放大半徑掩蓋突刺。
        if(!path.some(p=>(a-p.x)**2+(b-p.y)**2<=(min(half+3,p.radius)+3)**2))v.spikes++;
      }
    };
  }

  function report(){
    return records.map(({path,ink,...v},i)=>{
      const line=trails?.[i];
      if(!path || path.length<3 || !line || line.length<2)return {...v,bad:true,missing:true};
      const now=turns(line,path);
      // 原始互動圈必須落在這一層的土色內，不能只落在前一層支路的圓頭上。
      let checks=1,holes=ink.has(pixel(v.x,v.y))?0:1;
      // 首點是共享截面，最後一點收成零寬；其餘按前後兩點重算法向。
      for(let k=1;k<path.length-1;k++){
        const a=path[k-1]!,p=path[k]!,b=path[k+1]!,d=dist(a,b);
        const sides=k<.87*(path.length-1)?[-.6,0,.6]:[0];
        for(const off of sides){
          const w=off*max(half*.35,p.radius)/d;
          if(!ink.has(pixel(p.x-w*(b.y-a.y),p.y+w*(b.x-a.x))))holes++;
          checks++;
        }
      }
      const center=min(...path.map(p=>dist(p,v)));
      // 接頭可能已經鋪上同色底土，但路床本身至少要讓半數覆蓋像素真正改色。
      const bad=now.bad || !v.main || !ink.size || v.changed<ink.size*.5 ||
        !!holes || !!v.water || !!v.spikes || !(center<half*.5);
      return {...v,now,center,checks,holes,pixels:ink.size,bad};
    });
  }
  return {sites,beforeBed,road,report,
    covered:(id:number,x:number,y:number)=>records[id]?.ink.has(pixel(x,y))};
}
