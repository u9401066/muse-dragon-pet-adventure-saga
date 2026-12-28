import { habitatElevation } from '../../engine/landform/ecology.ts';
import { inCreek } from '../../engine/landform/streams.ts';
import { sample, SCALE as S, type Realm } from '../../engine/realm.ts';

type Ink=CanvasRenderingContext2D;
const {sin,cos,PI}=Math;

/** 先試岸線兩側，外島和本島不必同向。避開航道、碼頭、河口及狹窄的海灣。 */
export function shoreAt(r:Realm,x:number,y:number,a:number) {
  const dx=-sin(a),dy=cos(a);
  const sea=r.isLand(x+.55*dx,y+.55*dy)?-1:1;
  const u=dx*sea,v=dy*sea;
  if (!r.isLand(x-u*.55,y-v*.55) || r.isLand(x+u*.55,y+v*.55) ||
      r.ground(x+u*1.4,y+v*1.4)!=='~' || r.verge(x,y,5)<4 ||
      r.rivers.near(x,y,5) || inCreek(x,y,4))return;
  // 用岸後一公里的高差區分礁岩和緩坡的溼沙，兩者在坡腳逐漸過渡。
  const shelf=Math.min(1,Math.max(0,(habitatElevation(x-u*4,y-v*4)-15)/60));
  return {sea,shelf};
}

function pool(g:Ink,n:number) {
  // 退潮後的岩窪。暗色的岩壁和青綠的淺水都收在水線外。
  const rim=new Path2D();
  for(let i=0;i<24;i++) {
    const a=i*PI/12, radius=.91+.12*sin(3*a+n)+.11*sample(n,i,823);
    const x=radius*26*cos(a), y=radius*11*sin(a);
    if(!i)rim.moveTo(x,y);else rim.lineTo(x,y);
  }
  rim.closePath();
  g.strokeStyle='#132f39ac';g.lineWidth=8;g.stroke(rim);
  g.strokeStyle='#84785e';g.lineWidth=5;g.stroke(rim);
  const water=g.createLinearGradient(0,-11,0,12);
  water.addColorStop(0,'#173e42');water.addColorStop(.49,'#32867b');water.addColorStop(1,'#88c4a2');
  g.fillStyle=water;g.fill(rim);
  for(let i=0;i<17;i++) {
    const a=i*PI*2/17,r=.94+.12*sin(3*a+n);
    const x=27*r*cos(a),y=12*r*sin(a);
    g.beginPath();g.ellipse(x,y,2.6+sample(n,i,825)*4,1.8+sample(n,i,826)*2,a+PI/2,0,2*PI);
    g.fillStyle=i%3?'#635c47':'#44543c';g.fill();
    g.fillStyle='#dac890ae';g.fillRect(x-1,y-1,2.4,1.1);
  }
  g.strokeStyle='#dffff087';g.lineWidth=1;
  g.beginPath();g.moveTo(-13,0);g.quadraticCurveTo(-7,-3,2,-2);g.moveTo(3,4);g.lineTo(11,2);g.stroke();
}

/** 只在海面的裁切區裡畫。每塊地磚沿同一條全岸測線下筆，離中心不超過 108 像素。 */
export function foreshore(g:Ink,r:Realm,x:number,y:number,n:number,angle:number) {
  const coast=shoreAt(r,x/S,y/S,angle);
  if(!coast)return;
  const {sea,shelf}=coast, seed=(k:number)=>sample(n,35,k);
  g.save();g.translate(x,y);g.rotate(angle);g.scale(1,sea);
  const stain=(u:number,v:number,w:number,h:number,core:string,edge:string)=>{
    g.save();g.translate(u,v);g.scale(w,h);
    const fill=g.createRadialGradient(0,0,0,0,0,1);
    fill.addColorStop(0,core);fill.addColorStop(.49,edge);fill.addColorStop(1,'#77cec100');
    g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore();
  };
  stain(0,30,83,53,'#85d4c3d9','#5ec3b2a6');
  const reach=34+7*sin(n*.59)+6*seed(5)-shelf*13;
  if(shelf<1) {
    g.globalAlpha=1-shelf;
    stain(0,5,90,reach*1.3,'#dbbc7ffc','#bbad79da');
    // 一道細水繞過沙脊流回海中，旁邊的貝屑沿退浪的弧線堆起來。
    if(seed(4)>.52) {
      const d=seed(7)>.5?1:-1;
      g.beginPath();g.moveTo(-28*d,3);
      g.bezierCurveTo(17*d,16,-15*d,reach*.6,19*d,reach*.93);
      g.lineWidth=6;g.strokeStyle='#78c0ac56';g.stroke();
      g.lineWidth=1.6;g.strokeStyle='#317473a8';g.stroke();
    }
    for(let i=0;i<19;i++) {
      const u=seed(120+i)*82-41,v=6+sin(u*.09+n)*3+seed(150+i)*7;
      g.fillStyle=i%4?'#614d3291':'#fff3c5cd';
      g.fillRect(u,v,.5+seed(180+i)*2,1.2);
    }
  }
  if(shelf>0) {
    g.globalAlpha=shelf;
    stain(0,14,85,39,'#433f32ff','#465442cf');
    if(seed(8)>.48) {
      g.save();g.translate(4,24);g.rotate(seed(11)*.38-.19);pool(g,n);g.restore();
    }
  }
  g.globalAlpha=1;
  // 外海的碎浪留在底圖。靠岸的白沫交給潮汐層，隨著潮位移動。
  const l=28+seed(16)*24,d=Math.max(73,reach+21*shelf+24+11*seed(19));
  // 海灣兩側有時彼此逼近，浪弧的頭尾都要留在最低潮水線以外。
  for(const u of [-l,0,l]) {
    const a=x+u*cos(angle)-sea*d*sin(angle), b=y+u*sin(angle)+sea*d*cos(angle);
    if(r.isLand(a/S,b/S) || r.coast.near(a/S,b/S,70/S)) {g.restore();return coast;}
  }
  g.beginPath();
  for(let i=0;i<=22;i++) {
    const f=i/11-1, u=l*f, v=d+(f*f-.5)*12+sin(f*6+n)*2+seed(30+i)*2;
    if(!i)g.moveTo(u,v);else g.lineTo(u,v);
  }
  g.lineWidth=1.4;g.strokeStyle='#c6ffe89e';g.stroke();
  g.restore();
  return coast;
}

// 海側和陸側共用高差。用退潮留下的碎屑跨過裁切邊，讓溼沙與礁盤向內陸淡出。
export function strand(g:Ink,x:number,y:number,n:number,angle:number,edge:NonNullable<ReturnType<typeof shoreAt>>) {
  const seed=(k:number)=>sample(n,47,k), rock=edge.shelf>.5;
  g.save();g.translate(x,y);g.rotate(angle);g.scale(1,edge.sea);
  g.save();g.translate(0,-2);
  g.scale(78+seed(1)*14,17+seed(2)*20);
  const fill=g.createRadialGradient(0,0,0,0,0,1);
  fill.addColorStop(0,rock?'#51483ef2':'#cfb682f7');
  fill.addColorStop(.55,rock?'#635943bd':'#c5ae7fce');
  fill.addColorStop(1,rock?'#76695600':'#d5b78800');
  g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore();
  const depth=4+seed(3)*11;
  for(let i=0;i<24;i++) {
    const u=seed(i+10)*78-39, v=sin(u*.07+n)*4-depth*seed(i+40);
    const w=(.55+seed(i+70)**3*3.2)*(rock?2.1:1), h=w*.52;
    g.fillStyle=rock?'#322e289e':'#6e55367a';g.fillRect(u,v,w,h);
    g.fillStyle=rock?'#ada08199':'#f9e8bfcc';g.fillRect(u,v-.7,w*.73,.85);
  }
  g.restore();
}
