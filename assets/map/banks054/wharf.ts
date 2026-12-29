import { seatBank } from '../../../src/ui/world/bridge-contact.ts';
import { mapInk } from '../../../src/ui/world/lettering.ts';
import { seaStops } from '../../../src/engine/ferry.ts';
import { sample, SCALE, type Realm } from '../../../src/engine/realm.ts';
import { jetty } from '../../maps/station-fit/court.ts';

type Paint = CanvasRenderingContext2D;
type Stamp = (key:string,x:number,y:number,w:number,h:number,flip:boolean)=>void;
const { cos, sin, PI } = Math;

function oval(g: Paint, x: number, y: number, w: number, h: number, color: string) {
  g.fillStyle = color;
  g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 2*PI); g.fill();
}

// 樁身始終朝上。靠水的樁腳沉到面板下方，繩結與年輪接在亮面。
function post(g: Paint, x: number, y: number, height: number, depth: number) {
  const top = y-height;
  oval(g, x+3, y+depth, 12, 4, '#16232370');
  const wood = g.createLinearGradient(x-7,0,x+7,0);
  wood.addColorStop(0,'#362014'); wood.addColorStop(.17,'#d89853');
  wood.addColorStop(.5,'#8a522c'); wood.addColorStop(1,'#301b17');
  g.fillStyle = wood; g.fillRect(x-7, top, 14, height+depth);
  for (const dy of [5,8,11]) {
    oval(g,x,top+dy,8,3.5,'#3b2519');
    oval(g,x-1,top+dy-1,7,2.5,'#d4a96d');
  }
  oval(g,x,top,8,5,'#3c2619');
  oval(g,x-.5,top-.6,6.5,3.8,'#efca83');
  oval(g,x,top,4,2.2,'#ab7543');
  oval(g,x,top,2.7,1.3,'#dfb475');
  if (depth) oval(g,x+1,y+depth,10,1,'#d8f4ecc2');
}

function sign(g: Paint, x: number, y: number, angle: number, destination: string) {
  g.save(); g.translate(x,y);
  oval(g,5,0,43,7,'#41302256');
  for (const edge of [-29,29]) post(g,edge,0,79,0);
  g.textAlign='center'; g.textBaseline='middle'; g.lineWidth=2;
  mapInk(g,19,'碼頭往'+destination);
  for (const top of [-73,-45]) {
    const face=g.createLinearGradient(0,top,0,top+26);
    face.addColorStop(0,'#b0743e'); face.addColorStop(.17,'#70401f'); face.addColorStop(1,'#402519');
    g.fillStyle='#301e12'; g.fillRect(-54,top-1,108,30);
    g.fillStyle=face; g.fillRect(-53,top,106,26);
    g.fillStyle='#e9ba75'; g.fillRect(-52,top,104,1.5);
    for (const side of [-48,48]) oval(g,side,top+13,1.8,1.8,'#e7bb7a');
  }
  g.fillStyle='#fff1bc';
  g.fillText('碼頭',-11,-59,44); g.fillText('往'+destination,0,-31,86);
  g.translate(24,-60); g.rotate(angle);
  g.beginPath(); g.moveTo(-9,0); g.lineTo(9,0); g.lineTo(2,-6);
  g.moveTo(9,0); g.lineTo(2,6);
  g.strokeStyle='#ffda79'; g.lineWidth=3.5; g.stroke();
  g.restore();
}

/** 告示落在陸側路肩，預留窄螢幕的左右空間。潮塔的道路斜向左上，改立在左下方。 */
export function noticeAt({x,y,angle}: {x:number;y:number;angle:number}) {
  const [u,v] = sin(angle)>0 ? [-52,97] as const : [-58,-132] as const;
  return { x:x+u*cos(angle)-v*sin(angle), y:y+u*sin(angle)+v*cos(angle) };
}

/** 兩岸共用航線的海陸交點。隨地磚烘焙，畫面移動時不重算樁索和告示。 */
export function ferryGround(g: Paint, realm: Realm, X: number, Y: number, tile: number, stamp: Stamp) {
  for (const { x, y, angle, destination } of seaStops(realm)) {
    if (Math.abs(x-X-tile/2)>tile/2+275 || Math.abs(y-Y-tile/2)>tile/2+275) continue;
    const c=cos(angle), s=sin(angle);
    const point=(u:number,v:number) => ({x:x+c*u-s*v, y:y+s*u+c*v});
    // 棧板靠陸地的一端從第 -12 片板再往內 8 像素。
    seatBank(g,realm,{...point(-152,.5),angle:angle+PI,width:85});
    // 岸線斜穿棧板，兩側的護岸石各自沿路肩找水邊。
    for (const side of [-1,1]) {
      let u=-96;
      while (u<96) {
        const p=point(u,side*51);
        if (!realm.isLand(p.x/SCALE,p.y/SCALE)) break;
        u+=6;
      }
      for (let k=0;k<8;k++) {
        const p=point(u-10*k,side*(48+sample(k,side,6)*12));
        const w=16+sample(k,side,7)*23;
        oval(g,p.x,p.y,w*.54,w*.24,'#31221566');
        stamp(k%2?'rock-a':'rock-b',p.x,p.y+5,w,w*.58,side<0);
        if (k===4) stamp('reed',p.x,p.y+4,29,28,side>0);
      }
    }
    g.save(); g.translate(x,y);
    for (const [dx,dy,shade] of [[7,16,'#12293154'],[3,10,'#12293177'],[0,7,'#462d1b']] as const) {
      g.save(); g.translate(dx,dy); g.rotate(angle);
      g.fillStyle=shade; g.fillRect(-143,-43,175,86); g.restore();
    }
    g.rotate(angle);
    for (let i=-12;i<=2;i++) jetty(g,12*i,0,i,0);
    g.restore();
    for (const side of [-1,1]) {
      const poles=[-142,-60,25].map(u=>point(u,side*42));
      for (let k=1;k<poles.length;k++) {
        const a=poles[k-1]!, b=poles[k]!;
        for (const [dy,w,color] of [[0,5,'#3e291b'],[-1,2.5,'#e5c083']] as const) {
          g.beginPath(); g.moveTo(a.x,a.y-19+dy);
          g.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+2+dy,b.x,b.y-19+dy);
          g.lineWidth=w; g.strokeStyle=color; g.stroke();
        }
      }
      for (const p of poles) post(g,p.x,p.y,27,realm.isLand(p.x/SCALE,p.y/SCALE)?0:10);
    }
    const notice=noticeAt({x,y,angle});
    if (Math.abs(notice.x-X-tile/2)<tile/2+60 && Math.abs(notice.y-Y-tile/2)<tile/2+90) {
      sign(g,notice.x,notice.y,angle,destination);
    }
  }
}
