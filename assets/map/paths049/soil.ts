import { TILE as T } from '../../../src/engine/map.ts';
import { contours, lanes, type Point, type Has, type Cell } from './contours.ts';

type G = CanvasRenderingContext2D;
const circle=Math.PI*2;

/** 河階礫石、水磨過的扁石和窄窄一道亮面。 */
export function gravel(g:G,x:number,y:number,r:number,snow=false) {
  const angle=.36*Math.sin(x+y);
  g.fillStyle='#3a28196b';
  g.beginPath();g.ellipse(x+.7,y+.6,r*1.18,r*.7,angle,0,circle);g.fill();
  g.fillStyle=snow?'#a3a1a0':x%3<1?'#a59378':'#b29b77';
  g.beginPath();g.ellipse(x,y,r,r*.63,angle,0,circle);g.fill();
  g.fillStyle=snow?'#f6f4edc4':'#f9dfadc7';
  g.beginPath();g.ellipse(x-r*.27,y-r*.27,r*.62,r*.22,angle,0,circle);g.fill();
}

/** 路肩跟著彎道；扁石和短芒在同一處成叢，車輪磨亮的路心保留空白。 */
export function dirtRoad(g:G,cols:number,rows:number,cell:Cell,road:Has,dirt:Has,style:CanvasPattern,snow:boolean) {
  const shape=new Path2D(), edging=new Path2D(), litter:Point[]=[];
  let seed=37245;
  const rand=()=> (seed=Math.imul(seed,16807)>>>0)/4294967296;
  for(const ring of contours(cols,rows,road,cell)) {
    const {x,y}=ring[0]!;
    shape.moveTo(x,y);
    edging.moveTo(x,y);
    for(const p of ring) {
      shape.lineTo(p.x,p.y);
      if(p.soft) {
        edging.lineTo(p.x,p.y);
        if(rand()<.115) litter.push(p);
      } else edging.moveTo(p.x,p.y);
    }
    shape.closePath();
  }
  g.save();
  g.lineJoin='round';
  g.lineCap='round';
  g.fillStyle=style;
  g.fill(shape);
  for(const [w,color] of [[18,snow?'#4e4b5421':'#7545191c'],[9,'#70482823'],[3.5,'#462f2132']] as const) {
    g.lineWidth=w;g.strokeStyle=color;g.stroke(edging);
  }
  g.save();
  g.clip(shape);
  for (const path of lanes(cols,rows,dirt)) {
    const yAxis=path[0]!.y!==path[1]!.y;
    for(let i=1;i<path.length-1;i++) {
      const a=path[i-1]!,b=path[i]!,c=path[i+1]!;
      const fade=Math.min(1,.45*Math.min(i,path.length-1-i))*(.45+rand()*.38);
      const shift=2.7*Math.sin(i*1.7);
      for(const offset of [-12,12]) {
        for(const [width,color,bias] of [[6,'#9b6e3952',0],[2.4,'#71451e5e',0],[1.15,'#f6d4a353',1.5]] as const) {
          g.globalAlpha=fade;
          g.lineWidth=width;g.strokeStyle=color;
          const d=offset+bias, dx=yAxis?d:0,dy=yAxis?0:d;
          g.beginPath();
          g.moveTo((a.x+b.x)/2+dx,(a.y+b.y)/2+dy);
          g.quadraticCurveTo(b.x+dx+shift,b.y+dy+shift,(b.x+c.x)/2+dx,(b.y+c.y)/2+dy);
          g.stroke();
        }
      }
    }
  }
  g.restore();
  for(const {x,y} of litter) {
    for(let i=0;i<4;i++) gravel(g,x+rand()*12-6,y+rand()*8-4,.55+rand()*1.45,snow);
    if(snow || rand()>.54) continue;
    for(let i=0;i<8;i++) {
      const s=i/7-.5, u=x+5*s, height=3+rand()*6;
      g.strokeStyle=i%2?'#677039cb':'#b6ad659e';
      g.lineWidth=.65+rand()*.65;
      g.beginPath();g.moveTo(u,y+1);g.quadraticCurveTo(u+s*2,y-height,u+5*s+1,y-height*.8);g.stroke();
    }
  }
  g.restore();
}

/** 橋頭壓實的土石和踏板下的陰影。只在橋外朝向陸地的一面畫。 */
export function abutment(g:G,x:number,y:number,c:number,r:number,cell:Cell,snow:boolean) {
  for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]] as const) {
    if (!['.',':','='].includes(cell(c+dx,r+dy))) continue;
    g.save();
    g.translate(x+T*(1+dx)/2,y+T*(1+dy)/2);
    g.rotate(Math.atan2(dy,dx));
    const tone=g.createLinearGradient(0,0,16,0);
    tone.addColorStop(0,'#271803af');tone.addColorStop(.24,'#39261756');tone.addColorStop(1,'#39261700');
    g.fillStyle=tone;g.fillRect(0,-T/2,16,T);
    for(const d of [-1,1]) for(let i=0;i<6;i++) {
      gravel(g,3+i*2.3,d*(14+(i*17+c+r*7)%7),3.6-i*.45,snow);
    }
    g.restore();
  }
}
