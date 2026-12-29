import { HALF, SCALE as S, type Pt, type Realm } from '../../engine/realm.ts';
import { ledgeIndex } from '../../engine/landform/channel.ts';
import { inCreek } from '../../engine/landform/streams.ts';
import type { Art } from './land.ts';

type Bank = {x:number; y:number; angle:number; side:number; turn:number};
const known = new WeakMap<Realm,Bank[]>();

// 螢幕座標 y 朝下，正轉角的內岸在前進方向的右手邊。
// 先將河彎兩臂各化成單位向量，不能讓較長的那段把礫灘推到河心。
export function curve(a:Pt,b:Pt,c:Pt) {
  const before = Math.atan2(b[1]-a[1],b[0]-a[0]);
  const after = Math.atan2(c[1]-b[1],c[0]-b[0]);
  const turn = Math.atan2(Math.sin(after-before), Math.cos(after-before));
  return {angle:before+turn/2,side:Math.sign(turn),turn:Math.abs(turn)};
}

export function meanders(world:Realm) {
  const r=world.whole; // 河灣是地形，不跟著路開關搬家
  const held=known.get(r);
  if(held)return held;
  const all:Bank[]=[];
  // 攔掉河源、湖口、匯流點、道路及岩檻。按轉角強弱選址，兩岸成對出現。
  for(let k=0;k<4;k++){
    const line=r.rivers.lines[k]!;
    for(let j=6;j<line.length-6;j++) {
      const p=line[j]!, [x,y]=p;
      const bend=curve(line[j-3]!,p,line[j+3]!);
      if(bend.turn<.105 || bend.turn>1.65 || Math.abs(j-(ledgeIndex[k]??-1))<7)continue;
      if(!r.isLand(x,y) || r.isLake(x,y) || r.verge(x,y,6)<4.5 || inCreek(x,y,3) || r.coast.near(x,y,5))continue;
      all.push({x,y,...bend});
    }
  }
  const chosen:Bank[]=[];
  for(const b of all.sort((a,b)=>b.turn-a.turn)) {
    if(!chosen.some(a=>(a.x-b.x)**2+(a.y-b.y)**2<81))chosen.push(b);
  }
  known.set(r,chosen);
  return chosen;
}

// 在地磚座標畫同一對岸。相鄰地磚留有整段弧長的重疊，移動時不用重算。
export function paintBends(g:CanvasRenderingContext2D,r:Realm,art:Art,X:number,Y:number,tile:number) {
  const bar=art['range-bar'],cut=art['range-cut'];
  if(!bar?.naturalWidth || !cut?.naturalWidth)return;
  const bank=HALF.river*S;
  for(const b of meanders(r)) {
    const x=b.x*S,y=b.y*S;
    if(x<X-160 || y<Y-160 || x>X+tile+160 || y>Y+tile+160)continue;
    const width=195-34*b.turn;
    g.save();
    g.translate(x,y);g.rotate(b.angle);g.scale(1,b.side);
    const shade=g.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,'#0e2428a6');shade.addColorStop(1,'#19312b00');
    g.save();g.translate(0,-bank*.74);g.scale(width*.61,29);g.fillStyle=shade;
    g.fillRect(-1,-1,2,2);g.restore();
    g.drawImage(cut,-width/2,-bank-21,width,35+b.turn*9);
    g.drawImage(bar,-width*.44,bank-27,width*.88,37+b.turn*11);
    g.restore();
  }
}
