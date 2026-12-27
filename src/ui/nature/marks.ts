import {expandRoad} from '../../engine/crossroads.ts';
import connectors from '../../content/maps/kingdom-crossroads.json';

export type Observation = { route: string; at: [number,number]; art: [number,number] };
/** 依沿途彎道與既有路口安排遠近，正負號代表路的兩側。圖心偏向路外，讀取點仍在路中央。 */
const stops:Record<string,number[]>={
  grain:[.125,-.365,-.59,.845], wax:[.35,.68], tea:[-.22,.53,-.75], pond:[.196,-.5,.795],
};
const point=(x:number,y:number):[number,number]=>[Math.round(x*100)/100,Math.round(y*100)/100];

export const observations:Observation[]=connectors.flatMap(road=>{
  const {pts,id}=expandRoad(road);
  let total=0;
  const distances=pts.map(([x,y],i)=>{
    if(i) total+=Math.hypot(x-pts[i-1]![0],y-pts[i-1]![1]);
    return total;
  });
  return (stops[id]??[]).map(f=>{
    const i=distances.findIndex(s=>s>=Math.abs(f)*total);
    const [x,y]=pts[i]!, [a,b]=pts[i-2]!, [u,v]=pts[i+2]!;
    const offset=Math.sign(f)*2.7/Math.hypot(u-a,v-b);
    return {route:id,at:point(x,y),art:point(x-(v-b)*offset,y+(u-a)*offset)};
  });
});
