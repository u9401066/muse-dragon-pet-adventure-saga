import { HALF, Lines, SCALE, type Pt, type Realm } from '../../../src/engine/realm.ts';
import type { Approach, Bed } from '../../../src/engine/creeks.ts';

/** 把折點前後各一小段換成相切的二次曲線。只給地磚、車轍和路肩用。
 * 控制點是原折點。中點離原路心最多縮進半路寬的 15%，不移動端點和尋路網。 */
export function curvedPath(path:readonly Pt[],half:number):readonly Pt[]{
  if(path.length<3)return path;
  const out:Pt[]=[path[0]!];
  for(let k=1;k<path.length-1;k++){
    const a=path[k-1]!,p=path[k]!,b=path[k+1]!;
    const ax=a[0]-p[0],ay=a[1]-p[1],bx=b[0]-p[0],by=b[1]-p[1];
    const l=Math.hypot(ax,ay),r=Math.hypot(bx,by);
    if(!l || !r){out.push(p);continue}
    const turn=Math.acos(Math.max(-1,Math.min(1,-(ax*bx+ay*by)/(l*r))));
    if(turn<.12){out.push(p);continue}
    const trim=Math.min(.48*l,.48*r,half*1.7,.3*half/Math.sin(turn/2));
    const tight=turn>2.1, n=tight?40:Math.max(4,Math.ceil(turn*6),Math.ceil(trim*10));
    for(let j=0;j<=n;j++){
      // 急折處曲線在中點幾乎停止，將取樣密度集中在此，免得兩筆直接交成尖角。
      const s=2*j/n-1,t=tight?.5+.5*s*Math.abs(s):j/n, u=(1-t)**2*trim/l, v=t*t*trim/r;
      out.push([p[0]+ax*u+bx*v,p[1]+ay*u+by*v]);
    }
  }
  out.push(path[path.length-1]!);
  return out;
}
const curves=new WeakMap<Lines,Map<number,Lines>>();
export function curvedLines(lines:Lines,half:number){
  let table=curves.get(lines);
  if(!table)curves.set(lines,table=new Map());
  let bent=table.get(half);
  if(!bent){
    bent=new Lines(lines.lines.map(p=>curvedPath(p,half)));
    table.set(half,bent);
  }
  return bent;
}

export type StoryStep = Bed & { nx:number; ny:number; room:number };
const bends=new WeakMap<Approach,readonly StoryStep[]>();

/** 支路在故事圈前開始轉彎，沿圓弧接上圖腳或圈旁的空地。世界像素只供畫圖，
 * 支路端點、故事圈、過橋位置以及溪水碰撞仍照原來的 Realm 和 Approach。 */
export function storyBend(r:Realm,q:Approach):readonly StoryStep[]{
  const line=r.trails.lines[q.id], prev=line?.at(-2);
  // 沿用完整路網的索引，關閉道路後留下的空列不可接到下一條支路。
  if(!prev || q.site.dock || !r.spots.includes(q.spot))return [];
  const known=bends.get(q);
  if(known)return known;
  const p=q.path[0]!, end=q.path.at(-1)!;
  const x=p.x-prev[0]*SCALE,y=p.y-prev[1]*SCALE,len=Math.hypot(x,y);
  if(!len)return [];
  const dx=x/len,dy=y/len, back=Math.min(18,len*.8);
  // 以進路方向為第一軸，朝彎內為第二軸。切線長度由圓心到圖腳的直角三角形求得。
  const u=end.x-p.x,v=end.y-p.y, side=dx*v>=dy*u?1:-1;
  const nx=-dy*side,ny=dx*side, alongEnd=u*dx+v*dy, offset=u*nx+v*ny;
  // 主景在身後時，讓路稍微偏向主景，在光圈旁散成乾土空地，餘下留腳印。
  const court=alongEnd<0;
  const forward=back+(court?21:alongEnd), across=court?Math.min(26,offset*.33):offset;
  const square=forward**2+across**2;
  const radius=Math.min(32+forward*.75, .4*square/Math.max(.001,across));
  const tail=Math.sqrt(square-2*across*radius);
  const angle=2*Math.atan2(across, forward+tail), arc=radius*angle;
  const count=Math.ceil((arc+tail)/3), step=(arc+tail)/count;
  const path:StoryStep[]=[];
  for(let i=0;i<=count;i++){
    const t=i/count, d=step*i, a=Math.min(angle,d/radius);
    const c=Math.cos(a),s=Math.sin(a), left=Math.max(0,d-arc);
    const along=radius*s+left*c-back, off=radius*(1-c)+left*s;
    const x=p.x+dx*along+nx*off,y=p.y+dy*along+ny*off;
    // 內側邊緣不能折回圓心。臨岸另外留下兩像素，容納取樣間距與反鋸齒。
    let room=radius-1;
    if(!q.ditch)for(const b of q.bed)room=Math.min(room,Math.hypot(x-b.x,y-b.y)-b.radius-2);
    const width=HALF.trail*SCALE+(court?3:2)*Math.sin(t*Math.PI*2)-14*t*t;
    path.push({x,y,nx:nx*c-dx*s,ny:ny*c-dy*s,room,radius:Math.max(0,Math.min(room,width))});
  }
  // 岸線逼近時提前收窄，避免最後一小段被水面直切。
  for(let i=count-1;i>=0;i--)path[i]!.radius=Math.min(path[i]!.radius,path[i+1]!.radius+step*.44);
  bends.set(q,path);
  return path;
}
