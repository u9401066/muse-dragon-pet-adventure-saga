import { tarnBank, tarnCenter, spill } from '../../engine/landform/alpine.ts';
import { SCALE as S, sample } from '../../engine/realm.ts';
import type { Art } from './land.ts';

const cx=tarnCenter[0]*S, cy=tarnCenter[1]*S;
const shore=tarnBank.map(([x,y])=>[x*S-cx,y*S-cy] as const);

// 冰斗湖小於一塊地磚。湖岸依實際碰撞曲線，水下岩棚與融雪放在曲線內側。
// 只有西側岩檻有溢流，測線外暫不畫河，也不把山路變成水障。
export function paintTarn(g:CanvasRenderingContext2D,X:number,Y:number,tile:number,art:Art) {
  const reach=284;
  if(cx<X-reach||cx>X+tile+reach||cy<Y-reach||cy>Y+tile+reach)return;
  g.save();g.translate(cx,cy);
  const path=new Path2D();
  shore.forEach(([u,v],i)=>i?path.lineTo(u,v):path.moveTo(u,v));
  path.closePath();
  const edge=(color:string,width:number)=>{
    g.lineWidth=width;g.strokeStyle=color;g.stroke(path);
  };
  const rock=(x:number,y:number,size:number,key:string)=>{
    const img=art[key];
    if(!img?.naturalWidth)return;
    const h=size*img.height/img.width;
    if(key==='snow-rock'){
      // 山景素材原本是平底，山腳用高低交錯的剪裁線藏入岩岸。
      g.save();
      g.beginPath();g.moveTo(x-size/2,y-h);g.lineTo(x+size/2,y-h);
      for(let i=0;i<=12;i++)g.lineTo(x+size*(.5-i/12),y-h*(.12*Math.abs(i-6)/6+.08*sample(i,size|0,2)));
      g.closePath();g.clip();
    }
    g.drawImage(img,x-size/2,y-h,size,h);
    if(key==='snow-rock')g.restore();
  };
  // 凹岸下方的石層與對岸雪岩的倒影。
  edge('#5365784a',22);edge('#72797f',12);edge('#394756',6);
  const blue=g.createRadialGradient(17,-6,12,0,0,186);
  blue.addColorStop(0,'#123950');blue.addColorStop(.61,'#22617a');blue.addColorStop(1,'#4a9ea3');
  g.fillStyle=blue;g.fill(path);
  g.save();g.clip(path);
  edge('#469da96a',89);edge('#84d8ca63',49);edge('#b4e4d273',17);edge('#e7ffffaf',4);
  for(const [i,[x,y]] of shore.entries()){
    const v=sample(i,480,1);
    if(y<0) {
      const shade=g.createRadialGradient(x,y,1,x,y,18+37*v);
      shade.addColorStop(0,'#041f3265');shade.addColorStop(1,'#06263900');
      g.fillStyle=shade;g.fillRect(x-56,y-56,112,112);
    }
    if(v>.45)rock(x*.93,y*.93+6,11+12*v,'rock-a');
  }
  for(let i=0;i<235;i++){
    const x=384*(sample(i,39,6)-.5), y=258*(sample(i,39,7)-.5);
    const w=2+18*sample(i,39,2);
    g.fillStyle=sample(i,39,5)>.4?'#ccefe95d':'#102f4450';g.fillRect(x,y,w,.5+sample(i,39,3));
  }
  g.restore();
  for(const [i,[x,y]] of shore.entries()){
    if(x<-171 && Math.abs(y)<23)continue;
    const t=sample(i,48,9);
    if(y<-33 && i%4===0)rock(x,y+7,48+t*53,'snow-rock');
  }
  for(const [i,[x,y]] of shore.entries()){
    if(x<-171 && Math.abs(y)<23)continue;
    const t=sample(i,48,9);
    if(y<-33 || t>.49 || i%5===0)rock(x,y+4,10+t*19,'rock-b');
  }
  // 西口水花只延伸到岩檻，下游流向待實測。重疊礫石包住水舌兩側。
  const lip=(spill[0]![0]-tarnCenter[0])*S;
  for(const side of [-1,1])rock(lip-3,side*14+8,30,'rock-a');
  for(let i=0;i<28;i++){
    const x=lip+sample(i,977,4)*36-13,y=(sample(i,977,5)-.5)*13;
    g.fillStyle=i%4?'#d9f5e4b0':'#569ead';g.fillRect(x,y,3+sample(i,977,8)*11,1.4);
  }
  g.restore();
}
