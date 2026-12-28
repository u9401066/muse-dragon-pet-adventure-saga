import type { Pt } from '../realm.ts';

/** 舊河原校場。跟瘦羊縫所在的大環形谷是兩處。每格 250 公尺，北在上。 */
export const school: Pt = [770,1100];
export const schoolGate: Pt = [769.25,1095];
const ease = (v:number) => v<=0 ? 0 : v>=1 ? 1 : v*v*(3-2*v);

// 只在北偏西側留一處缺口，沿入場岔路留路肩。雨溝不能切穿環壁。
function ridge(dx:number,dy:number,r:number) {
  if(r<2.5 || r>7.5) return 0;
  const gap = dy<0 ? ease((Math.abs(dx-.15*dy)-1.12)/1.04) : 1;
  const a = Math.atan2(dy,dx);
  const crest = 5 + .14*Math.sin(3*a) + .11*Math.sin(7*a+.2) + .06*Math.cos(13*a);
  const channel = Math.max(0,Math.sin(8*a + .8*Math.sin(5*a) + .23*(r-5)))**6;
  const flank = r<crest ? (r-2.5)/(crest-2.5) : (7.5-r)/(7.5-crest);
  return gap * ease(flank) * (1-.24*channel);
}
export function schoolFace(x:number,y:number) {
  if(x<762.5 || x>777.5 || y<1092.5 || y>1107.5) return 0;
  const dx=x-school[0], dy=y-school[1];
  return ridge(dx,dy,Math.hypot(dx,dy));
}
export function schoolHeight(x:number,y:number,z:number) {
  if(x<762.5 || x>777.5 || y<1092.5 || y>1107.5) return z;
  const dx=x-school[0], dy=y-school[1], r=Math.hypot(dx,dy);
  if(r>=7.5) return z;
  // 沖積物填平坑底，場地向北緩降，缺口接回原有北流坡面。
  const floor=126.5+.30*dy+.018*(dx-.15*dy)**2;
  return floor+(z-floor)*ease((r-5.5)/2)+ridge(dx,dy,r)*(46+5*Math.sin(dx*.6+dy*.25));
}
