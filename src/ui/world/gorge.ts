import { bankOpening } from './riverbed.ts';
import type Phaser from 'phaser';
import { sample, SCALE as S, type Realm } from '../../engine/realm.ts';
import { ledgeIndex, riverStage } from '../../engine/landform/channel.ts';
import { reachAt } from '../../engine/landform/river.ts';
import { habitatElevation } from '../../engine/landform/ecology.ts';
import type { Art } from './land.ts';

type Paint=CanvasRenderingContext2D;
type Wash=(x:number,y:number,a:number,b:number,color:string,alpha:number)=>void;
const {sin,cos,PI,abs,min,max}=Math;
export const riverArt=['range-bar','range-cut','range-spring','range-wall','range-cascade','range-gravel','range-silt'];

// 高程解析度只夠找落差較大的谷段。將局部落差的一部分分配給石階，不把整段坡降畫成垂直瀑高。
// 向南流的三處岩檻，圖和水霧共用中心、方向與比例。
function stepAt(r:Realm,k:number){
  const i=ledgeIndex[k]!, line=r.rivers.lines[k]!;
  const [x,y]=line[i]!, [a,b]=line[i-1]!, [c,d]=line[i+1]!;
  const angle=(Math.atan2(d-b,c-a)-PI/2)*.36;
  return {x:x*S,y:y*S,angle,w:[202,157,140][k]!};
}

export function cascades(g:Paint,r:Realm,X:number,Y:number,tile:number,art:Art,wash:Wash){
  const img=art['range-cascade'];
  if(!img?.naturalWidth)return;
  for(let k=0;k<ledgeIndex.length;k++){
    const {x,y,angle,w}=stepAt(r,k);
    if(x<X-145||x>X+tile+145||y<Y-145||y>Y+tile+145)continue;
    wash(x,y+14,w*.62,w*.36,'#132329',.93);
    wash(x-w*.19*sin(angle),y+w*.19*cos(angle),w*.31,w*.24,'#366f70',.96);
    g.save();g.translate(x,y);g.rotate(angle);g.scale(k===0?1:-1,1);
    g.drawImage(img,-w*.5,-w/3,w,w*2/3);
    g.restore();
  }
}

// 沿用水光的 24 Hz 更新和減少動態設定。只在鏡頭內的落水處畫加速白絲與潭面飛沫。
export function spray(g:Phaser.GameObjects.Graphics,r:Realm,v:Phaser.Geom.Rectangle,t:number){
  for(let k=0;k<ledgeIndex.length;k++){
    const {x,y,angle,w}=stepAt(r,k);
    if(x<v.x-100||x>v.right+100||y<v.y-100||y>v.bottom+100||r.fade(x/S,y/S)>0)continue;
    const a=cos(angle),b=sin(angle),dir=k===0?1:-1;
    for(let n=0;n<30;n++){
      const f=(sample(n,k,24)+t*(1.22+.84*sample(n,k,25)))%1;
      const l=sample(n,k,26);
      const u=w*dir*((l>.44?.072:-.073)+(sample(n,k,27)-.5)*.074-.065*f);
      const h=w*(.30*f*f-.137), px=x+a*u-b*h,py=y+b*u+a*h;
      const m=w*(.01+.067*f);
      g.lineStyle(.8+n%3*.35,0xeaffff,.65*sin(PI*f)).beginPath().moveTo(px,py)
        .lineTo(px-m*(b+.16*a*dir),py+m*(a-.16*b*dir)).strokePath();
      const q=w*(.17-.22*f*(1-f)),p=w*(l-.54)*(.26+.21*f);
      g.fillStyle(0xf1ffff,.59*(1-f)).fillCircle(x+a*p-b*q,y+b*p+a*q,.76+1.5*f);
    }
  }
}

// 用河心兩側的實際高差選深谷的受光面。礫灘在彎道內側伸出，外側留深槽。
// 河床外緣保持通行判定的寬度，窄槽旁鋪濕岩，避免人站在水上或被草地擋住。
export function riverEdge(g:Paint,r:Realm,art:Art,wash:Wash,x:number,y:number,n:number,a:number,k:number,j:number){
  const row=reachAt(k,j);
  if(!row || k>=4 || r.verge(x/S,y/S,4)<2.2 || !r.isLand(x/S,y/S))return;
  const line=r.rivers.lines[k]!, stage=riverStage(row), dx=-sin(a),dy=cos(a);
  const high=stage==='source', low=stage==='lower';
  const prev=line[max(0,j-3)]!, next=line[min(line.length-1,j+4)]!;
  const bend=(prev[0]+next[0]-2*x/S)*dx+(prev[1]+next[1]-2*y/S)*dy;
  const inner=abs(bend)>.14?Math.sign(bend):Math.sign(sin(n*.063));
  const near=Math.abs(j-(ledgeIndex[k]??-100))<2;
  const z=habitatElevation(x/S,y/S);
  for(const d of [-1,1]){
    const t=(seed:number)=>sample(n,d,425+seed);
    const rise=habitatElevation(x/S+dx*d*4,y/S+dy*d*4)-z;
    const wall=min(1,max(0,(rise-12)/65)+min(.7,max(0,(row.slope-.009)*25)));
    const u=x+dx*d*48,v=y+dy*d*48;
    if(bankOpening(r,u,v,29,r.rivers,k))continue;
    if(wall>.12){
      wash(u-6*dx*d,v-6*dy*d,32,30,'#092636',.48*wall);
      // 石壁沿著水流轉彎。相鄰兩排錯開，石腳收在河床外緣，峽谷中間留出水道。
      if((n+2*d)%10===0 && wall>.22 && !near && j>=2 && j+2<line.length){
        const cliff=art['range-wall'];
        if(cliff?.naturalWidth && !bankOpening(r,u,v,158,r.rivers,k)){
          const w=25+wall*(28+14*t(2)),h=224+40*t(1);
          const off=w*.36+3;
          const yaw=Math.atan2(next[1]-prev[1],next[0]-prev[0])-PI/2;
          g.save();g.translate(u+d*dx*off,v+d*dy*off);
          g.rotate(yaw);g.scale(1,t(5)<.5?1:-1);
          g.globalAlpha=min(.93,wall*2.6);
          const sw=cliff.naturalWidth*.34;
          g.drawImage(cliff,d===1?0:cliff.naturalWidth-sw,0,sw,cliff.naturalHeight,-w/2,-h/2,w,h);
          g.restore();
        }
      }
    }
    if(near)continue;
    const stone=high || wall>.4;
    if(stone && t(3)<.71){
      const rock=art[t(4)>.51?'rock-b':'rock-a'];
      const size=11+25*t(5), off=13*t(6);
      const px=u-dx*d*off,py=v-dy*d*off;
      if(rock?.naturalWidth){
        wash(px+2,py+4,size*.76,size*.42,'#0b2f31',.89);
        g.drawImage(rock,px-size*.5,py-size*.61,size,size*.73);
      }
    }
    if(stone || d!==inner || n%8 || t(8)>.67 || j<3 || j+4>=line.length)continue;
    const bar=art[low?'range-silt':'range-gravel'];
    if(!bar?.naturalWidth || bankOpening(r,u,v,84,r.rivers,k))continue;
    const w=81+t(10)*53,h=w*(low?.34:.29);
    g.save();g.translate(u-dx*d*7,v-dy*d*7);g.rotate(a);
    g.scale(1,d);
    g.globalAlpha=.46;g.drawImage(bar,-w*.53,-h*.57,w*1.06,h*1.15);
    g.globalAlpha=.96;g.drawImage(bar,-w/2,-h/2,w,h);g.restore();
  }
}
