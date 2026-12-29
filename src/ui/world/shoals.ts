import { ledgeIndex, riverStage } from '../../engine/landform/channel.ts';
import { reachAt, streams } from '../../engine/landform/river.ts';
import { inCreek } from '../../engine/landform/streams.ts';
import { sample, SCALE as S, type Realm } from '../../engine/realm.ts';
import { siteList } from '../../engine/bridges.ts';
import type { Art } from './land.ts';
import { curve, meanders } from './meander.ts';

type Shoal = { bridge:number|undefined; x:number; y:number; angle:number; line:number; index:number; length:number; breadth:number; sand:boolean };
const cache = new WeakMap<Realm,{sites:Shoal[]; split:Set<number>[] }>();

/** 抄紙橋、石弓橋、習字橋的下游留小洲。重鋪過的路網橋序不同，改認代號 */
const watched=(r:Realm,i:number)=>r.laid ? siteList(r).some(([x,y,g])=>['paper','arch','study'].includes(g.id)&&Math.hypot(x-r.bridges[i]!.at[0],y-r.bridges[i]!.at[1])<3) : [0,4,7].includes(i);
/** 用中下游平直而較寬的河段。洲長是地圖像素，兩側永遠留有水道，腳下仍是原來的水面。 */
export function shoals(world:Realm) {
  const r=world.whole; // 河洲是地形，不跟著路開關搬家
  const known=cache.get(r);
  if (known) return known;
  const sites:Shoal[]=[], split=streams.map(()=>new Set<number>()), bends=meanders(r);
  for (let k=0;k<streams.length;k++) {
    const path=r.rivers.lines[k]!;
    // 先選橋下游的觀察點。只取過橋後三到四格、兩槽放得下的小洲。
    // 其餘候選照舊，維持既有河洲與道路的距離。
    const watches = new Map<number,number>();
    r.bridges.forEach(({at:[a,b]},bridge)=>{
      if(!watched(r,bridge))return;
      const center=r.rivers.near(a,b,1);
      if(center?.line!==k)return;
      const first=path.findIndex(([x,y])=>Math.hypot(x-a,y-b)<1);
      if(first<0)return;
      for(let i=first+1;i<Math.min(first+10,path.length-3);i++){
        const [x,y]=path[i]!,d=Math.hypot(x-a,y-b);
        if(d>=3.25&&d<=4.1){watches.set(i,bridge);break;}
      }
    });
    const candidates=[...watches.keys()];
    for(let i=10;i<path.length-10;i+=5)if(!watches.has(i))candidates.push(i);
    for(const j of candidates) {
      const bridge=watches.get(j);
      const watch=bridge!==undefined;
      const row=reachAt(k,j);
      if(!row || row.width<26 || row.slope>.009 || Math.abs(j-(ledgeIndex[k]??-20))<9) continue;
      const [x,y]=path[j]!, {angle,turn}=curve(path[j-3]!,path[j]!,path[j+3]!);
      if(turn>.07 || (!watch && sample(j,k,801)<.45) || !r.isLand(x,y) || r.isLake(x,y)) continue;
      if(sites.some(p=>(x-p.x)**2+(y-p.y)**2<196) || bends.some(p=>(x-p.x)**2+(y-p.y)**2<64)) continue;
      if(r.verge(x,y,6)<(watch?2.25:5) || inCreek(x,y,5) || r.coast.near(x,y,7) ||
        r.bridges.some(({at})=>Math.hypot(x-at[0],y-at[1])<(watch?3.25:6))) continue;
      // 河彎的兩臂也可能平行。檢查整個洲身的橫向偏移，讓兩側的動態水紋留在深槽。
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const across=path.slice(j-3,j+4).some(([u,v])=>Math.abs((u-x)*dy-(v-y)*dx)>.115);
      if (across) continue;
      const sand=riverStage(row)==='lower' && row.slope<.002;
      const length=watch?90:(sand?127:105)+sample(j,k,802)*44;
      const breadth=Math.min(38,length*(sand?.22:.27));
      sites.push({bridge,x,y,angle,line:k,index:j,length,breadth,sand});
      // 河段索引採下游端點編號。由淡入的洲頭到洲尾共用兩股水流。
      for(let i=j-3;i<=j+4;i++) {
        const [a,b]=path[i-1]!, [c,d]=path[i]!;
        if(((a-x)*dx+(b-y)*dy)*S<length*.58 && ((c-x)*dx+(d-y)*dy)*S>-length*.58)
          split[k]!.add(i);
      }
    }
  }
  const result={sites,split};
  cache.set(r,result);
  return result;
}

type Ink=CanvasRenderingContext2D;
export function paintShoals(g:Ink,r:Realm,art:Art,X:number,Y:number,tile:number) {
  for(const bar of shoals(r).sites) {
    const {angle,sand,length:w,breadth:h,line,index}=bar;
    const x=bar.x*S,y=bar.y*S;
    if(x<X-171 || x>X+tile+171 || y<Y-171 || y>Y+tile+171)continue;
    const img=art[sand?'range-silt':'range-gravel'];
    if(!img?.naturalWidth)continue;
    g.save();g.translate(x,y);g.rotate(angle);
    g.scale(1,sample(index,line,804)<.5?1:-1);
    // 礫石停在來水的一端，細沙沿下游拉出長尾。深槽從兩側繞過，在洲尾合流。
    const shade=g.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,'#a19b70');shade.addColorStop(.63,'#9fbf9ba3');shade.addColorStop(1,'#84c4af00');
    g.save();g.scale(w*.81,h*1.07);g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
    for(const side of [-1,1]) {
      const t=side*(h*.48+10);
      g.beginPath();g.moveTo(-w*.86,side*7);
      g.bezierCurveTo(-w*.52,t*1.62,-w*.22,t*1.28,w*.15,t);
      g.quadraticCurveTo(w*.53,t*.61,w*.84,side*6);
      const wash=g.createLinearGradient(-w*.86,0,w*.84,0);
      wash.addColorStop(0,'#10465e00');wash.addColorStop(.28,'#0c455c96');wash.addColorStop(1,'#11435b00');
      g.strokeStyle=wash;g.lineWidth=side>0?19:13;g.stroke();
      for(let n=0;n<35;n++) {
        const f=sample(index,n,line+819), u=(f-.5)*1.45*w;
        const v=t*(.52+.63*Math.sin(Math.PI*f))+(sample(index,n,821)-.5)*13;
        const len=2+9*sample(index,n,823);
        g.beginPath();g.moveTo(u,v);g.lineTo(u+len,v+side*(.5-f)*len*.71);
        g.lineWidth=.56+sample(index,n,825);
        g.strokeStyle=n%4?'#e9fff5ab':'#16434d89';g.stroke();
      }
    }
    // 原畫的礫石大頭在左、細沙洲頭在右。
    if(sand)g.scale(-1,1);
    g.globalAlpha=.45;g.drawImage(img,-w*.53,-h*.63,w*1.06,h*1.31);
    g.globalAlpha=1;g.drawImage(img,-w*.5,-h*.5,w,h);
    g.restore();
  }
}
