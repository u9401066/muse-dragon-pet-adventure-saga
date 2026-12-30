import { HALF, SCALE as S, sample, type Lines } from '../../../src/engine/realm.ts';
import type { SamplePoint } from './verge.ts';

type Paint=CanvasRenderingContext2D;
type Soil=string|CanvasPattern;
type Point={x:number;y:number};
const half=HALF.trail*S;

// 兩側的踩踏寬度各自變化。以路線上的里程當種子，不能每塊地磚都從零算。
export function trampled(n:number,side:number){
  const u=n/8,i=Math.floor(u),s=u-i;
  return half+.15+4.2*((1-s)*sample(i,side,940)+s*sample(i+1,side,940))+1.6*sample(n,side,942);
}

// 中央保留足夠的行走帶。外圈用同一塊土、不同的透明度融回草根。
// 小徑的兩頭由正路和故事場地銜接，塗抹只到離交接點最後一筆。
export function trailMargins(g:Paint,points:readonly SamplePoint[],soil:Soil){
  if(points.length<2)return;
  const edge=new Path2D();
  for(let start=0;start<points.length;){
    let end=start;
    while(end+1<points.length&&points[end+1]!.n===points[end]!.n+1&&
      Math.hypot(points[end+1]!.x-points[end]!.x,points[end+1]!.y-points[end]!.y)<12)end++;
    if(end>start){
      for(const side of [-1,1]){
        for(let i=0;i<=end-start;i++){
          const p=points[side<0?start+i:end-i]!,w=side*trampled(p.n,side);
          const x=p.x+p.nx*w,y=p.y+p.ny*w;
          if(!i&&side<0)edge.moveTo(x,y);else edge.lineTo(x,y);
        }
      }
      edge.closePath();
    }
    start=end+1;
  }
  g.save();
  g.strokeStyle=soil;
  for(const [width,opacity] of [[15,.12],[8,.25],[3,.39]] as const){
    g.lineWidth=width;g.globalAlpha=opacity;g.stroke(edge);
  }
  g.globalAlpha=.68;g.fillStyle=soil;g.fill(edge);
  g.restore();
}

type Turn=Point & {reach:number};
const corners=new WeakMap<Lines,Turn[]>();

// 急彎是駕車人放慢、讓車、重新起步的地方。髮夾彎兩股路靠得太近時，
// 被輾過的土會連成一片。讓轍痕先淡掉，免得兩排輪印在彎心畫出交叉線。
function changes(lines:Lines){
  const found=corners.get(lines);
  if(found)return found;
  const list:Turn[]=[];
  for(const line of lines.lines)for(let k=1;k+1<line.length;k++){
    const [x,y]=line[k]!,a=line[k-1]!,b=line[k+1]!;
    const dx=x-a[0],dy=y-a[1],u=b[0]-x,v=b[1]-y;
    const angle=Math.atan2(Math.abs(dx*v-dy*u),dx*u+dy*v);
    if(angle>1.25)list.push({x:x*S,y:y*S,reach:Math.min(150,44+Math.tan(angle*.5)*23)});
  }
  corners.set(lines,list);
  return list;
}

export function turnSpace(lines:Lines){
  const bends=changes(lines);
  return (x:number,y:number)=>{
    let fade=1;
    for(const p of bends){
      const dx=p.x-x,dy=p.y-y;
      if(Math.abs(dx)>p.reach||Math.abs(dy)>p.reach)continue;
      fade=Math.min(fade,Math.max(0,(Math.hypot(dx,dy)/p.reach-.46)/.54));
    }
    return fade;
  };
}

// 砂礫只沿實際有畫的路撒。故事小徑最後一段由接頭自行處理，不要在原折點排一圈石頭。
export function pebbleMargin(road:Lines,trail:Lines,x:number,y:number){
  const u=x/S,v=y/S;
  const a=road.near(u,v,HALF.road+.3),b=trail.near(u,v,HALF.trail+.3);
  const wide=a?a.d-HALF.road:.3, thin=b?b.d-HALF.trail:.3;
  if(!b||wide<=thin)return wide;
  const end=trail.lines[b.line]!.at(-1)!;
  return Math.hypot(end[0]*S-x,end[1]*S-y)<52?.3:thin;
}
