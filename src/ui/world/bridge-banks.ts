import { seatBank } from './bridge-contact.ts';
import { spans } from '../../engine/bridges.ts';
import { HALF, SCALE, sample, type Realm } from '../../engine/realm.ts';
import { feeders, inCreek } from '../../engine/landform/streams.ts';
import { tributaries } from '../../engine/landform/tributaries.ts';
import { crossSection } from '../../engine/landform/river.ts';

type Paint = CanvasRenderingContext2D;
type Art = Record<string, HTMLImageElement>;
/** 積雪過半，這種草長不出來（vegetation.ts） */
type Buried = (key:string,x:number,y:number)=>boolean;
type Bridge = ReturnType<typeof spans>[number];
const { abs, cos, sin, PI } = Math;
const tau=PI*2;
const speeds=new WeakMap<Bridge,number>();

function oval(g:Paint,x:number,y:number,w:number,h:number,ink:string|CanvasGradient){
  g.fillStyle=ink;
  g.beginPath(); g.ellipse(x,y,w,h,0,0,tau); g.fill();
}

// 取遊戲已備妥的河石和芒草。圖還沒載到的地磚只留小礫石，不另發請求。
function stamp(g:Paint,img:HTMLImageElement|undefined,x:number,y:number,w:number,h:number){
  if(!img?.naturalWidth)return false;
  g.drawImage(img,x-w/2,y-h,w,h);
  return true;
}

// 不同河段的護腳石依原本的路肩收邊。凸岸散成砂礫，水側壓低並染上濕色。
function buttress(g:Paint,r:Realm,b:Bridge,end:number,side:number,art?:Art,buried?:Buried){
  const stone=b.gate.material==='stone';
  const foot=b.span*.5+4;
  const noise=(k:number)=>sample(b.x|0,b.y|0,k+end*7+side*13);
  const deep=stone?56:49;
  const cx=b.x+b.c*end*foot-b.s*side*deep,cy=b.y+b.s*end*foot+b.c*side*deep;
  const shade=g.createRadialGradient(cx,cy,1,cx,cy,37);
  shade.addColorStop(0,'#362710af');shade.addColorStop(.66,'#53412560');shade.addColorStop(1,'#38291300');
  g.fillStyle=shade;g.fillRect(cx-37,cy-37,74,74);
  const group=[];
  for(let i=0;i<17;i++){
    const n=i*35;
    const u=end*(foot-22+noise(n)*48);
    const v=side*(deep+noise(n+1)*(i<7?16:26));
    const x=b.x+b.c*u-b.s*v,y=b.y+b.s*u+b.c*v;
    const width=(i<7?14:3)*(1+noise(n+2)*.85);
    if(r.verge(x/SCALE,y/SCALE,2)*SCALE<width*.44+2)continue;
    const wet=!!r.rivers.near(x/SCALE,y/SCALE,HALF.river+.03) || inCreek(x/SCALE,y/SCALE,.03);
    group.push({x,y,width,wet,t:noise(n+3)});
  }
  group.sort((a,b)=>a.y-b.y);
  for(const {x,y,width:w,wet,t} of group){
    const h=w*(.39+t*.24);
    oval(g,x+1,y,w*.62,h*.34,'#211d1863');
    if(w<10 || !stamp(g,art?.[t>.4?'rock-a':'rock-b'],x,y,w,h)){
      oval(g,x,y-h*.22,w*.46,h*.42,wet?'#626553':'#82725b');
      oval(g,x-w*.1,y-h*.42,w*.29,h*.16,'#e3cf9b9f');
    }
    if(wet) oval(g,x,y,w*.43,h*.16,'#25413f8c');
    else if(w>12 && t<.29) stamp(g,art?.[t<.2 && !buried?.('fern',x,y)?'fern':'reed'],x-4,y+3,w*.85,w*.63);
  }
}

function wash(g:Paint,x:number,y:number,angle:number,speed:number,stone:boolean){
  g.save();g.translate(x,y);g.rotate(angle);
  const reach=15+Math.min(2,speed)*9;
  if(!stone)oval(g,3,0,12,6,'#172b27a0');
  for(const s of [-1,1]){
    g.beginPath();g.moveTo(-7,0);g.bezierCurveTo(-4,s*9,5,s*7,reach,s*11);
    g.strokeStyle='#336355a6';g.lineWidth=3.8;g.stroke();
    g.strokeStyle='#dcf2df95';g.lineWidth=1.3;g.stroke();
    for(let k=0;k<9;k++){
      const t=sample(x|0,y|0,k+s*10);
      oval(g,t*reach,s*(3+sample(y|0,k,s)*7),.55+t*1.7,.6,'#e7f1da99');
    }
  }
  g.restore();
  if(!stone){
    // 木樁露出水線的一截。上端接在橋板下，沒有另一層欄杆。
    const bark=g.createLinearGradient(x-5,y,x+5,y);
    bark.addColorStop(0,'#4e3823');bark.addColorStop(.28,'#987148');bark.addColorStop(1,'#35261c');
    oval(g,x,y,5,2.8,'#2e2a1b');
    g.fillStyle=bark;g.fillRect(x-5,y-6,10,6);
    oval(g,x,y-6,5,2.3,'#a2875b');
    oval(g,x,y-6,3.7,1.6,'#705235');
    oval(g,x,y+2,4,.85,'#cee3d8b5');
  }
}

/** 世界像素，畫在道路遮罩結束後、橋板與近側欄杆之前。只隨靜態地磚重建。 */
export function paintBridgeBanks(g:Paint,realm:Realm,X:number,Y:number,art?:Art,buried?:Buried){
  for(const b of spans(realm)){
    const pad=b.span*.5+100;
    if(b.x<X-pad || b.x>X+g.canvas.width+pad || b.y<Y-pad || b.y>Y+g.canvas.height+pad)continue;
    const creek=feeders.near(b.x/SCALE,b.y/SCALE,.3);
    const hit=creek ?? realm.rivers.near(b.x/SCALE,b.y/SCALE,2);
    if(!hit)continue;
    g.save();
    for(const end of [-1,1]){
      const reach=end*b.span*.5;
      seatBank(g,realm,{x:b.x+b.c*reach,y:b.y+b.s*reach,angle:b.angle+(end<0?PI:0),width:b.gate.material==='stone'?112:98});
      for(const side of [-1,1])buttress(g,realm,b,end,side,art,buried);
    }
    if(creek){
      // 小橋橫跨淺溪，岸上落墩。橋口兩側只留水花，窄溪不再立水中樁。
      const half=tributaries[creek.line]!.half*SCALE;
      for(const sign of [-1,1]){
        const dist=sign*56/Math.max(.4,abs(sin(b.angle-creek.angle)));
        const x=creek.at[0]*SCALE+dist*cos(creek.angle),y=creek.at[1]*SCALE+dist*sin(creek.angle);
        const at=feeders.near(x/SCALE,y/SCALE,half/SCALE);
        if(at)wash(g,at.at[0]*SCALE,at.at[1]*SCALE,at.angle,.6,true);
      }
      g.restore();
      continue;
    }
    // 斜橋不能假設樁腳正在河心。依真實流向量出各側主槽，再用河段流速決定尾波。
    let speed=speeds.get(b);
    if(speed===undefined){
      speed=crossSection(realm.rivers.lines[hit.line]!,hit.line,hit.at)?.speed??1;
      speeds.set(b,speed);
    }
    const stone=b.gate.material==='stone';
    const along=sin(b.angle-hit.angle),cross=cos(b.angle-hit.angle);
    if(abs(along)>.25)for(const side of [-1,1]){
      const v=side*(stone?55:49);
      const u=-v*cross/along+(stone?side*33:0);
      const x=b.x+b.c*u-b.s*v, y=b.y+b.s*u+b.c*v;
      const water=realm.rivers.near(x/SCALE,y/SCALE,HALF.river-(stone ? .16 : .42));
      if(water && abs(u)<b.span/2-20)wash(g,x,y,water.angle,speed,stone);
    }
    g.restore();
  }
}
