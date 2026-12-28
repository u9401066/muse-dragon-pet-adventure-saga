import type { Zone } from '../../../src/content/schema.ts';
import { TILE as T } from '../../../src/engine/map.ts';
import { gravel } from './soil.ts';

type Paint=CanvasRenderingContext2D;

/** 溪床只有淺溝與乾礫。南北不鋪車道，原有東西向石板留著。 */
export function dryBed(g:Paint,z:Zone) {
  if(z.id!=='east-bridge')return;
  g.save();
  let seed=41123;
  const rnd=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296;
  const track=(path:Path2D,w:number,color:string)=>{
    g.lineWidth=w;g.strokeStyle=color;g.stroke(path);
  };
  const earth=new Path2D();
  for(let r=1;r<35;r++)for(let c=10;c<=21;c++){
    // 河床中間的石頭底下也是溪床，兩岸的山壁不算
    if(r!==17 && (c>12&&c<21 ? '.=#' : '.=').includes(z.rows[r]![c]!))earth.rect(c*T,r*T,T,T);
  }
  g.save();g.clip(earth);
  const spine=(y:number)=>T*(15.95+1.16*Math.sin(y/258-.89)+.37*Math.sin(y/107));
  for(let n=0;n<13;n++){
    const channel=new Path2D();
    for(let y=0;y<36*T;y+=10)channel.lineTo(spine(y)+(n-6)*21+17*Math.cos(y/64+n*.31),y);
    track(channel,37,'#7b746530');
    track(channel,11,'#75695c22');
    track(channel,2,'#ead9b748');
  }
  for(let n=0;n<104;n++){
    const y=(1+rnd()*33)*T,x=spine(y)+(rnd()-.5)*294;
    for(let j=0;j<9;j++)gravel(g,x+(rnd()-.5)*33,y+(rnd()-.5)*74,1.3+rnd()**3*7);
  }
  // 泥中的草島沿水流拉長，補上迎水面的碎礫。
  for(let r=2;r<34;r++)for(let c=12;c<=19;c++)if(z.rows[r]![c]==='.'&&z.rows[r]![c-1]==='='&&z.rows[r]![c+1]==='='){
    const x=(c+.5)*T,y=(r+.5)*T;
    for(let k=0;k<21;k++){
      const t=k*Math.PI/10,xx=x+Math.cos(t)*(19+rnd()*8),yy=y+Math.sin(t)*(22+rnd()*15);
      if(k%3===0)gravel(g,xx,yy,3+rnd()*6);
      else{
        g.fillStyle=k%2?'#6b713e9c':'#979047a3';g.beginPath();
        g.ellipse(xx,yy,3+rnd()*5,6+rnd()*7,t*.1,0,Math.PI*2);g.fill();
      }
    }
  }
  g.restore();g.lineCap='round';
  const path=new Path2D();
  path.moveTo(28.5*T,7*T);path.bezierCurveTo(25*T,10*T,26*T,14.5*T,24.5*T,17*T);
  path.moveTo(25.5*T,22*T);path.bezierCurveTo(21.8*T,23*T,22.5*T,20*T,23*T,17.7*T);
  for(const [w,col] of [[39,'#99714228'],[29,'#b2945a50'],[18,'#c4aa7b75'],[5,'#8d70433d']] as const)track(path,w,col);
  g.restore();
}
