import type { Zone } from '../../../src/content/schema.ts';
import { TILE as T } from '../../../src/engine/map.ts';

type Brush = CanvasRenderingContext2D;

/** 灰泥牆內縮一層的窗洞。從山屋看見杉林，從船艙看見遠方的海岬。 */
export function recess(g: Brush, zone:Zone, oak:CanvasPattern, cx:number, b:number, shut=false) {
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
  if (shut) {
    // 插銷和一雙門閂壓住兩片直紋窗板，填滿窗洞才不會有亮線漏出。
    g.save();g.rotate(Math.PI/2);g.fillStyle=oak;g.fillRect(-42,-15,43,30);g.restore();
    g.fillStyle='#341b0f80';g.fillRect(-15,-42,30,43);
    for (const x of [-7,0,7]) {
      g.fillStyle='#26170a';g.fillRect(x-1,-40,1.5,40);
      g.fillStyle='#c39766';g.fillRect(x+.5,-40,.7,40);
    }
    for (const y of [-25,-10]) {
      g.fillStyle='#180f0b';g.fillRect(-14,y,28,6);
      g.fillStyle='#855639';g.fillRect(-14,y,28,3);
      g.fillStyle='#d1a368';g.fillRect(-14,y,28,.8);
      for (const x of [-10,8]) {
        g.fillStyle='#261b16';g.fillRect(x,y-1,2,6);
        g.fillStyle='#f5d595';g.fillRect(x,y,1,1);
      }
    }
  }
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

/** 船肋向舷側上緣張開。圓窗外的海平面不跟著擱淺的船板傾斜。 */
export function hull(g:Brush, oak:CanvasPattern, left:number, right:number, base:number, windows:number[], heel:number) {
  const span=right-left;
  g.save();
  g.translate(left,base);
  g.beginPath();g.rect(0,-92,span,92);g.clip();
  g.save();g.translate(span/2,-46);g.rotate(heel);
  g.fillStyle=oak;g.fillRect(-span,-110,span*2,220);
  for (let y=-100;y<100;y+=18) {
    g.fillStyle='#251507aa';g.fillRect(-span,y,span*2,2);
    g.fillStyle='#d4b38360';g.fillRect(-span,y+2,span*2,1);
  }
  g.restore();
  const shadow=g.createLinearGradient(0,-92,0,0);
  shadow.addColorStop(0,'#26140edb');shadow.addColorStop(.42,'#4e301f45');shadow.addColorStop(1,'#130d0ad9');
  g.fillStyle=shadow;g.fillRect(0,-92,span,92);
  const rib=new Path2D();
  rib.moveTo(-26,-92);rib.quadraticCurveTo(-6,-67,-6,-23);rib.lineTo(-6,0);
  rib.lineTo(11,0);rib.quadraticCurveTo(14,-42,25,-92);rib.closePath();
  const edge=g.createLinearGradient(-15,-52,17,-51);
  edge.addColorStop(0,'#250f07c5');edge.addColorStop(.32,'#eac08470');edge.addColorStop(.37,'#8b503931');
  edge.addColorStop(.72,'#4528138f');edge.addColorStop(.8,'#231309d6');edge.addColorStop(1,'#160c07ee');
  for (let x=0;x<=span;x+=2*T) {
    g.save();g.translate(x,0);g.transform(1,0,-heel,1,0,0);
    g.translate(4,2);g.fillStyle='#180e0988';g.fill(rib);g.translate(-4,-2);
    g.save();g.clip(rib);g.rotate(Math.PI/2);g.fillStyle=oak;
    g.fillRect(-92,-28,92,56);g.restore();
    g.fillStyle=edge;g.fill(rib);g.lineWidth=1.5;g.strokeStyle='#271607';g.stroke(rib);
    for (const y of [-79,-25,-8]) {
      g.beginPath();g.arc(1,y,2.1,0,2*Math.PI);g.fillStyle='#1c0f08';g.fill();
      g.fillStyle='#d4ac79';g.fillRect(0,y-1,1.6,1.2);
    }
    g.restore();
  }
  for (const x of windows) {
    g.save();g.translate(x-left,-58);
    const disk = (r:number, paint:string|CanvasGradient) => {
      g.fillStyle=paint;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();
    };
    const brass=g.createLinearGradient(-12,-18,8,20);
    brass.addColorStop(0,'#ffdd98');brass.addColorStop(.42,'#845e2d');
    brass.addColorStop(.74,'#412b18');brass.addColorStop(1,'#f4c473');
    disk(22,'#21120e');disk(20,brass);disk(15.5,'#321e0e');
    for(let i=0;i<8;i++) {
      g.rotate(Math.PI/4);
      g.fillStyle='#321c12';g.fillRect(-1,17,2.7,2);
      g.fillStyle='#f8d283';g.fillRect(-1,16.5,1.7,1.1);
    }
    const sea=g.createLinearGradient(0,-14,0,14);
    sea.addColorStop(0,'#6993aa');sea.addColorStop(.54,'#ffe6ae');sea.addColorStop(.55,'#347a85');sea.addColorStop(1,'#90bcac');
    disk(14,sea);g.clip();
    g.fillStyle='#365755b0';g.beginPath();g.moveTo(-14,-4);g.lineTo(1,2);g.lineTo(-14,4);g.fill();
    g.fillStyle='#ffe5b4b3';g.fillRect(-4,4,15,.9);g.fillRect(-8,7,9,1);
    g.restore();
  }
  g.restore();
}
