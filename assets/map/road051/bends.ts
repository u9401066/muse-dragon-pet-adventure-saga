import { Lines, type Pt } from '../../../src/engine/realm.ts';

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
