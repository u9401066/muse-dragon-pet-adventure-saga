import { TILE as T } from '../../../src/engine/map.ts';

export type Cell = (c:number,r:number) => string;
export type Has = (c:number,r:number) => boolean;
export type Point = {x:number; y:number};
type Corner = Point & {soft:boolean};
const sides = [[0,-1],[1,0],[0,1],[-1,0]] as const;

/** 順時針繞泥路外緣，留白的中庭反向繞。兩段路在角上相觸時各轉回原來那條路。 */
export function contours(cols:number, rows:number, road:Has, cell:Cell): Corner[][] {
  const stride=cols+1;
  const edges=new Map<number,boolean>();
  const step=[1,stride,-1,-stride];
  for (let r=0;r<rows;r++) for(let c=0;c<cols;c++) {
    if(!road(c,r)) continue;
    for (const [i,[dx,dy]] of sides.entries()) {
      const a=c+dx, b=r+dy;
      const inside=a>=0 && a<cols && b>=0 && b<rows;
      if(inside && road(a,b)) continue;
      const id=(r+Number(i>=2))*stride+c+Number(i===1 || i===2);
      edges.set(id*4+i,inside && ['.','T'].includes(cell(a,b)));
    }
  }
  const loops: Corner[][]=[];
  for(const start of edges.keys()) {
    let key=start;
    const ring:Corner[]=[];
    do {
      const i=key%4, id=(key-i)/4;
      ring.push({x:id%stride*T,y:Math.floor(id/stride)*T,soft:edges.get(key)!});
      edges.delete(key);
      const next=(id+step[i]!)*4;
      key=-1;
      for(const delta of [1,0,3]) {
        const k=next+(i+delta)%4;
        if(k===start || edges.has(k)) { key=k; break; }
      }
      if(key===-1) throw new Error('未閉合的泥路輪廓');
    } while(key!==start);
    // 岩壁、木橋、河岸及石階保持直線。每個轉折最多移動約四分之一格，路中心仍可辨認。
    let points=ring.map((p,i)=>({...p,soft:(ring.length>4 || ring.every(q=>q.soft)) && p.soft && ring[(i+ring.length-1)%ring.length]!.soft}));
    for(let pass=0;pass<4;pass++) {
      points=points.map((p,i)=>{
        if(!p.soft) return p;
        const prev=points[(i+points.length-1)%points.length]!, next=points[(i+1)%points.length]!;
        const base=ring[i]!;
        const max=ring.length===4?3:11;
        const limit=(v:number)=>Math.max(-max,Math.min(max,v));
        return {
          x:base.x+limit(.25*(prev.x+next.x+2*p.x)-base.x),
          y:base.y+limit(.25*(prev.y+next.y+2*p.y)-base.y),soft:true,
        };
      });
    }
    // 角對角的彎相連，曲線沿著同一條路肩走。硬邊固定在原地。
    const line:Corner[]=[];
    for(const [i,p] of points.entries()) {
      const a=points[(i+points.length-1)%points.length]!, b=points[(i+1)%points.length]!;
      const x=a.soft?(a.x+p.x)/2:a.x, y=a.soft?(a.y+p.y)/2:a.y;
      const u=b.soft?(b.x+p.x)/2:b.x, v=b.soft?(b.y+p.y)/2:b.y;
      if(!p.soft) { line.push(p); continue; }
      const n=Math.ceil((Math.hypot(p.x-x,p.y-y)+Math.hypot(u-p.x,v-p.y))/3.6);
      const dx=v-y, dy=x-u, len=Math.hypot(dx,dy)||1;
      for(let j=a.soft?0:1;j<n;j++) {
        const t=j/n, s=1-t;
        const d=(a.soft?1:1-s*s)*(b.soft?1:1-t*t);
        const wobble=(4+1.1*Math.sin(i*2.13+t*2.13)+1.2*Math.sin(i*27.2+j*8.3))*d/len;
        line.push({x:s*s*x+2*s*t*p.x+t*t*u+dx*wobble,y:s*s*y+2*s*t*p.y+t*t*v+dy*wobble,soft:true});
      }
    }
    loops.push(line);
  }
  return loops;
}

/** 車輪沿連續路段走。只追同一方向且有共邊的窄路，岔口和廣場留白。 */
export function lanes(cols:number,rows:number,dirt:Has) {
  const paths:Point[][]=[];
  for(const alongY of [true,false]) {
    const width=alongY?cols:rows, length=alongY?rows:cols;
    const has=(i:number,j:number)=>alongY?dirt(i,j):dirt(j,i);
    let prev:{from:number;to:number;path:Point[]}[]=[];
    for(let j=0;j<length;j++) {
      const next:typeof prev=[];
      for(let i=0;i<width;) {
        if(!has(i,j)) { i++;continue; }
        const from=i;
        while(i<width&&has(i,j)) i++;
        if(i-from>3) continue;
        const before=prev.find(p=>p.to>from && i>p.from && Math.abs(p.to+p.from-i-from)<=2);
        const path=before?.path??[];
        if(!before) paths.push(path);
        else prev.splice(prev.indexOf(before),1);
        const a=(from+i)*T/2,b=(j+.5)*T;
        path.push(alongY?{x:a,y:b}:{x:b,y:a});
        next.push({from,to:i,path});
      }
      prev=next;
    }
  }
  return paths.filter(p=>p.length>=5);
}
