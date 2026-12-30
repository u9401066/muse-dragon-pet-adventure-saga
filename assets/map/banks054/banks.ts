import type { RoadProbe } from '../road051/surface.ts';
import { ferryGround } from './wharf.ts';
import { sample, type Realm } from '../../../src/engine/realm.ts';
import { approaches, type Approach, type Bed } from '../../../src/engine/creeks.ts';
import { storyBend, type StoryStep } from '../road051/bends.ts';

type Paint = CanvasRenderingContext2D;
type Stamp = (key:string,x:number,y:number,w:number,h:number,flip:boolean)=>void;
type Ink = string | CanvasPattern;
type TrailTone = { road:string; dust:string };
const { abs, PI, atan2, cos, sin } = Math;

// 各層一次填滿。所有紋理和岸邊小物使用世界座標，跨地磚不重新抽樣。
function band(g:Paint, points:Bed[], extra:number, ink:Ink) {
  g.beginPath();
  for (const {x,y,radius} of points) {
    const w=radius+extra;
    if (w>0) { g.moveTo(x+w,y); g.arc(x,y,w,0,PI*2); }
  }
  g.fillStyle=ink; g.fill();
}
function oval(g:Paint,x:number,y:number,w:number,h:number,ink:string) {
  g.fillStyle=ink; g.beginPath(); g.ellipse(x,y,w,h,0,0,PI*2); g.fill();
}

function channel(g:Paint, q:Approach, stamp:Stamp, visible:(p:Bed,pad:number)=>boolean) {
  const {bed,id,ditch,terrain}=q, sea=terrain==='sea', grey=id===30;
  for (const n of [33,28,23,18,14,10,8]) band(g,bed,n,sea?'#dec5932c':'#46382119');
  band(g,bed,6,sea?'#d7c192':'#9e875f');
  band(g,bed,3,'#d2bf94');
  if (ditch) band(g,bed,0,'#896b4b');
  else {
    band(g,bed,0,sea?'#93c9b7':grey?'#98a29a':'#78ac9c');
    for (let n=3;n<33;n+=4) band(g,bed,-n,sea?'#08446647':grey?'#353f5140':'#153e4548');
  }
  for (const [i,p] of bed.entries()) {
    if (!visible(p,p.radius+65)) continue;
    const t=(key:number)=>sample(id+7,i,key+39), a=bed[i-1]??p, b=bed[i+1]??p;
    const angle=atan2(b.y-a.y,b.x-a.x);
    if (!ditch) {
      const x=p.x+(t(1)-.5)*p.radius, y=p.y+(t(2)-.5)*p.radius;
      const w=p.radius*.41;
      const shine=g.createRadialGradient(x,y,0,x,y,w);
      shine.addColorStop(0,t(4)<.5?'#d3f3d332':'#142f4039'); shine.addColorStop(1,'#559fa000');
      g.fillStyle=shine; g.fillRect(x-w,y-w,2*w,2*w);
      for(let j=0;j<3;j++){
        const v=x+t(10+j)*12-6,w=y+t(20+j)*8;
        oval(g,v,w,2+t(5+j)*6,.4+t(35+j)*.6,t(8+j)>.3?'#f0fff582':'#153c475c');
      }
    }
    for (const sign of [-1,1]) {
      const r=(p.radius+t(sign+35)*9)*sign, x=p.x-r*sin(angle),y=p.y+r*cos(angle);
      const w=2+5*t(41+sign);
      oval(g,x,y,w*1.3,w*.66,'#38291f74');
      oval(g,x,y-1,w,w*.55,t(43+sign)<.5?'#958467':'#b9ab8d');
      oval(g,x-1,y-w*.44,w*.54,w*.15,'#fae8bf98');
      if (t(46+sign)<.39) {
        const size=14+27*t(53+sign);
        stamp(t(47+sign)>.5?'rock-a':'rock-b',x,y+6,size,size*.61,sign<0);
      }
      if (t(48+sign)<.19) stamp(t(49+sign)>.6?'fern':'reed',x+sign*7,y,22,14+t(62+sign)*15,sign>0);
    }
  }
  if (!ditch) for (const end of q.inlet ? [bed[0]!] : [bed[0]!,bed.at(-1)!]) {
    for (let j=0;j<7;j++) {
      const a=j*.92;
      stamp(j%2?'rock-a':'rock-b',end.x+cos(a)*end.radius,end.y+sin(a)*end.radius+8,33,21,j%2===0);
    }
  }
}
// 各層共用同一條弧線，沿法線描兩岸。越接近圖腳，留下的土色越少。
function ribbon(path:readonly StoryStep[],extra:number,reach:number,scale=1) {
  const shape=new Path2D(), last=Math.ceil(reach*(path.length-1));
  for(const side of [1,-1])for(let i=0;i<=last;i++){
    const j=side===1?i:last-i, p=path[j]!, t=j/(path.length-1);
    const taper=Math.sqrt(Math.max(0,Math.min(1,(reach-t)*8)));
    const fringe=Math.min(1,j/6)*(.75*sin(j*.54+side)+.5*sin(p.x*.33+p.y*.21));
    const w=side*taper*Math.max(0,Math.min(p.room,p.radius*scale+extra+fringe));
    const x=p.x+w*p.nx,y=p.y+w*p.ny;
    if(i===0&&side===1)shape.moveTo(x,y);else shape.lineTo(x,y);
  }
  shape.closePath();
  return shape;
}

function footpath(g:Paint,path:readonly StoryStep[],q:Approach,soil:Ink,tone:TrailTone,probe?:RoadProbe) {
  g.save();
  const {id}=q;
  const bed = ribbon(path, 0, 1);
  // 同色底土分段淡出。接縫只上土色，沒有橫越支路的深色圈。
  g.fillStyle=soil;
  g.globalAlpha=.17; g.fill(ribbon(path,5,1));
  g.globalAlpha=.23;
  const finish=probe?.beforeBed(g,id,path,bed);
  g.fill(bed);
  finish?.();
  g.globalAlpha=.36; g.fill(ribbon(path,0,.9));
  g.globalAlpha=.53; g.fill(ribbon(path,0,.79));
  g.globalAlpha=1; g.fill(ribbon(path,0,.68));
  g.fillStyle=tone.road+'44'; g.fill(ribbon(path,0,.83));
  g.fillStyle=tone.dust+'20'; g.fill(ribbon(path,0,.75,.8));
  // 碎石疏密沿著整條彎道取樣，不沿圓盤排成一圈。
  for(const [i,p] of path.entries())for(const side of [-1,1]){
    const t=(n:number)=>sample(id,i,n+side*11);
    if(t(2)<.57)continue;
    const size=.7+t(3)**2*2.5;
    const w=p.radius*(.42+.7*t(4));
    if(w+size+1>p.room)continue;
    const x=p.x+side*w*p.nx,y=p.y+side*w*p.ny;
    oval(g,x,y,size,size*.56,'#67452659');
    oval(g,x-size*.14,y-size*.37,size*.72,size*.31,tone.dust+'92');
  }
  // 轉身去看岸邊地標的人只踩鬆了幾小塊土。碎步由故事圈往圖腳走，留在乾岸上。
  const tip=path.at(-1)!, end=q.path.at(-1)!;
  if(Math.hypot(tip.x-end.x,tip.y-end.y)>1){
    for(let i=5;i<q.path.length-1;i++){
      const p=q.path[i]!, t=(n:number)=>sample(id,i,n+54);
      const x=p.x+10*t(0)-5, y=p.y+7*t(1)-3.5;
      if(!q.ditch && q.bed.some(b=>Math.hypot(b.x-x,b.y-y)<b.radius+13))continue;
      oval(g,x,y,7+6*t(2),4+3*t(3),tone.road+'24');
      if(t(4)>.35){
        oval(g,x,y,2+t(5)*2,1.5,'#69442944');
        oval(g,x,y-1,1+t(6)*2,.75,tone.dust+'62');
      }
    }
  }
  g.restore();
}
export function storyGround(g:Paint,r:Realm,X:number,Y:number,tile:number,soil:Ink,stamp:Stamp,
  lookAt?:(x:number,y:number,t:number)=>TrailTone,probe?:RoadProbe) {
  const visible=(p:{x:number;y:number},pad:number)=>abs(p.x-X-tile/2)<tile/2+pad && abs(p.y-Y-tile/2)<tile/2+pad;
  for (const q of approaches(r)) {
    const {bed,site,terrain,id}=q;
    if (!visible(site,q.inlet ? 1950 : 980)) continue;
    if (bed.length) {
      if (bed.some(p=>visible(p,215))) channel(g,q,stamp,visible);
    }
    // 通到這裡的路還沒打開：水留著，沙岸、小徑和工徑先不畫
    if (!visible(site,245) || !r.spots.includes(q.spot)) continue;
    if (terrain==='shore') {
      for(let i=0;i<28;i++) {
        const x=site.x+(sample(id,i,8)-.5)*177, y=site.y-18+73*(sample(id,i,4)-.5);
        oval(g,x,y,36,19,'#e2c99425');
        oval(g,x,y,3,2,'#81664784');
      }
    }
    const path=storyBend(r,q), start=path[0];
    if(start)footpath(g,path,q,soil,lookAt?.(start.x,start.y,.5)??{road:'#c89a6a',dust:'#fff0c0'},probe);
    if (terrain==='bridge') {
      // 木匠還沒鋪完橋板，對岸只留小段被草蓋住的工徑。
      for (let n=0;n<22;n++) {
        const x=site.x-q.side*(57+n*5), y=site.y-17-n*1.4;
        oval(g,x,y,22-n*.53,14-n*.37,'#b287565c');
        if (!(n%4)) stamp('fern',x,y+11,16,13,true);
      }
    }
  }
  ferryGround(g,r,X,Y,tile,stamp);
}
