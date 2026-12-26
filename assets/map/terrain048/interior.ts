import type { Zone } from '../../../src/content/schema.ts';
import { TILE as T } from '../../../src/engine/map.ts';

type Brush = CanvasRenderingContext2D;

/** 灰泥牆內縮一層的窗洞。從山屋看見杉林，從船艙看見遠方的海岬。 */
export function recess(g: Brush, zone:Zone, oak:CanvasPattern, cx:number, b:number) {
  g.save();g.translate(cx,b);
  const arch=(e:number)=>{
    const cut=new Path2D();
    cut.moveTo(-14-e,e); cut.lineTo(-14-e,-19);
    cut.quadraticCurveTo(-14-e,-33-e,0,-39-e);
    cut.quadraticCurveTo(14+e,-33-e,14+e,-19);
    cut.lineTo(14+e,e);cut.closePath();
    return cut;
  };
  const face=arch(5);
  g.translate(2,2);g.fillStyle='#391e105e';g.fill(face);g.translate(-2,-2);
  const stone=g.createLinearGradient(-20,-20,20,-11);
  stone.addColorStop(0,'#625242');stone.addColorStop(.22,'#c3a774');
  stone.addColorStop(.73,'#675846');stone.addColorStop(.95,'#eed5a6');stone.addColorStop(1,'#8a744e');
  g.fillStyle=stone;g.fill(face);
  g.strokeStyle='#594528a3';g.lineWidth=.85;g.stroke(face);
  for (const side of [-1,1]) for (const [x,y,dx,dy] of [[14,-11,5,0],[14,-22,5,-1],[10,-31,5,-3],[3,-38,2,-4]] as const) {
    g.beginPath();g.moveTo(x*side,y);g.lineTo((x+dx)*side,y+dy);g.stroke();
  }
  const reveal=g.createLinearGradient(-15,-32,13,1);
  reveal.addColorStop(0,'#241808');reveal.addColorStop(.54,'#47341c');reveal.addColorStop(1,'#dca854');
  g.fillStyle=reveal;g.fill(arch(1));
  g.save();g.clip(arch(-1.6));
  const snow=zone.ground==='snow',sea=zone.water==='sea';
  const sky=g.createLinearGradient(0,-39,0,0);
  sky.addColorStop(0,snow?'#5c86b5':'#6d94b0');sky.addColorStop(.44,'#e2dfc7');
  sky.addColorStop(.73,sea?'#7ccad1':'#d7c491');sky.addColorStop(1,'#ffe6a2');
  g.fillStyle=sky;g.fillRect(-15,-42,30,42);
  g.fillStyle=sea?'#477886a1':'#5a735d9f';
  g.beginPath();g.moveTo(-15,-17);g.lineTo(-8,-13);g.lineTo(-2,-16);g.lineTo(15,-9);
  g.lineTo(15,1);g.lineTo(-15,1);g.closePath();g.fill();
  if (!sea) {
    g.fillStyle=snow?'#d6e4ebc2':'#35483285';
    for(const [x,h] of [[-12,20],[-7,12],[6,10],[11,15]] as const) {
      g.beginPath();g.moveTo(x,-h);g.lineTo(x+5,0);g.lineTo(x-5,0);g.closePath();g.fill();
    }
  }
  // 鉛條只留細小暗部，避免縮到手機比例後整扇窗變成黑網。
  g.beginPath();
  for(let i=-4;i<=4;i++){
    g.moveTo(i*11-20,1);g.lineTo(i*11+20,-42);
    g.moveTo(i*11+20,1);g.lineTo(i*11-20,-42);
  }
  g.strokeStyle='#301c1496';g.lineWidth=.72;g.stroke();
  g.fillStyle='#463222c2';g.fillRect(-.7,-40,1.4,41);
  g.restore();
  g.fillStyle='#301c0e65';g.fillRect(-20,4,42,4);
  g.fillStyle=oak;g.fillRect(-21,1,42,5);
  g.fillStyle='#ffe2a3ba';g.fillRect(-21,1,42,1.4);
  g.fillStyle='#331c12a8';g.fillRect(-21,4,42,2);
  g.restore();
}

/** 牆面切口沿石紋帶出厚度，牆根的暗帶只壓在地板上。 */
export function coping(g:Brush, stone:CanvasPattern, x:number,y:number,w:number,h:number) {
  g.fillStyle=stone;g.fillRect(x,y,w,h);
  const shade=g.createLinearGradient(x,y,x+w*.45,y+h);
  shade.addColorStop(0,'#45302074');shade.addColorStop(.55,'#30241795');shade.addColorStop(1,'#24180de0');
  g.fillStyle=shade;g.fillRect(x,y,w,h);
  g.fillStyle='#dfcb9980';g.fillRect(x,y,w,1.1);g.fillRect(x,y,1,h);
  g.fillStyle='#26181091';g.fillRect(x+w-1,y,1,h);g.fillRect(x,y+h-1,w,1);
}

export function wallShade(g:Brush,x:number,y:number,dx:number,dy:number,span:number) {
  const grad=g.createLinearGradient(x,y,x+dx,y+dy);
  grad.addColorStop(0,'#1b0e079f');grad.addColorStop(.33,'#2f1e1145');grad.addColorStop(1,'#20140b00');
  g.fillStyle=grad;g.fillRect(x,y,dx||span,dy||span);
}

/** 石門檻磨亮的踏面下方露出一截立面，與庭院的石階接續。 */
export function threshold(g:Brush,stone:CanvasPattern,x:number,y:number,cold:boolean) {
  g.save();g.translate(x,y);
  const entry=g.createLinearGradient(0,-26,0,T);
  entry.addColorStop(0,'#fff5c600');entry.addColorStop(.48,cold?'#ccdeed67':'#ffdf9d74');entry.addColorStop(1,'#f2d99b20');
  g.fillStyle=entry;g.fillRect(3,-26,T-6,T+26);
  const dim=g.createLinearGradient(3,0,T-3,0);
  dim.addColorStop(0,'#291305a2');dim.addColorStop(.26,'#31221100');
  dim.addColorStop(.7,'#31221100');dim.addColorStop(1,'#1b1009bf');
  g.fillStyle=dim;g.fillRect(3,-4,T-6,T+4);
  for(const v of [T-20,T-10]) {
    g.fillStyle=stone;g.fillRect(4,v,T-8,10);
    g.fillStyle='#2c1c13ba';g.fillRect(4,v+6,T-8,4);
    g.fillStyle='#f8da9d87';g.fillRect(5,v+5,T-10,1);
  }
  g.restore();
}
