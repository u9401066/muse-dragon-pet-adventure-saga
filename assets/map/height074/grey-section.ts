// 用現況作洪水敏感度試算。剖面斜接兩條河在 y=1044 附近的折點，並非歷史流量重建。
import { realm } from '../../../src/ui/realm.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { crossSection } from '../../../src/engine/landform/river.ts';
import type { Pt } from '../../../src/engine/realm.ts';

function nearest(path:Pt[],[x,y]:Pt){
  const d=([a,b]:Pt)=>Math.hypot(a-x,b-y);
  return path.reduce((a,b)=>d(a)<d(b)?a:b);
}
export function greySection(){
  const r=realm(),h=heights().elevation;
  const grey=r.rivers.lines[1]!,former=r.dry.lines[0]!;
  const a=nearest(grey,[891.57,1044]), b=nearest(former,[888.46,1044]);
  const reach=crossSection(grey,1,a)!;
  const ferry=crossSection(grey,1,[868,950])!;
  const east=crossSection(grey,1,[880,1078])!;
  const max=Math.max(...Array.from({length:501},(_,i)=>h(a[0]+(b[0]-a[0])*i/500,a[1]+(b[1]-a[1])*i/500)));
  const {rough,slope,width,depth}=reach, bottom=width-3*depth;
  // 與 river.section 相同的曼寧式及 1:1.5 梯形邊坡。調水深時固定槽底寬度。
  function discharge(d:number){
    const area=d*(bottom+1.5*d);
    const radius=area/(bottom+2*d*Math.hypot(1,1.5));
    return area*radius**(2/3)*Math.sqrt(slope)/rough;
  }
  const rise=max-h(...a);
  return {a,b,ferry,east,reach,rise,check:discharge(depth),atSill:discharge(rise),atThree:discharge(3)};
}
if(import.meta.main)console.log(greySection());
