import type {Pt} from './realm.ts';

export interface Crossroad { id: string; name: string; pts: readonly Pt[] }
export type Corridor = { id: string; name: string; knots: readonly number[][] };

/** 規劃器已把地形與沿線物件算入。手機只展開短折線，轉彎時內切，不向河岸甩尾。 */
export function expandRoad({id,name,knots}:Corridor):Crossroad {
  const points:Pt[] = knots.map(([x,y]) => [x!,y!]);
  const mix=(a:Pt,b:Pt,t:number):Pt => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const dist=(a:Pt,b:Pt) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const pts:Pt[] = [points[0]!];
  const append=(end:Pt) => {
    const start=pts.at(-1)!, n=Math.ceil(dist(start,end));
    for (let j=1;j<=n;j++) pts.push(mix(start,end,j/n));
  };
  for (let i=1;i<points.length-1;i++) {
    const a=points[i-1]!, b=points[i]!, c=points[i+1]!;
    const run=Math.min(7,dist(a,b)*.45,dist(b,c)*.45);
    const from=mix(b,a,run/dist(a,b)), to=mix(b,c,run/dist(b,c));
    append(from);
    const n=Math.ceil(2*run);
    for(let j=1;j<=n;j++) {
      const t=j/n;
      append(mix(mix(from,b,t),mix(b,to,t),t));
    }
  }
  append(points.at(-1)!);
  return {id,name,pts};
}
