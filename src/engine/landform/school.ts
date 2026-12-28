import type { Pt } from '../realm.ts';

// 跳地圖的座標就是谷底校場。北門循既有的大道，南口沿沖溝通往海岸。
export const school: Pt = [770,1100];
export const schoolGate: Pt = [761.16,1071.12];
export const southGate: Pt = [school[0],school[1]+30];
export const cleftEnds: [Pt,Pt] = [[744.4,1074.4],[751.1,1081.1]];
// 路肩在環壁兩側漸漸展開，避免在路磚旁切出垂直山壁。
export function northPass(dx:number,dy:number) {
  if (dy>=0) return 1;
  const side=Math.abs(dx-.355*dy-1.45);
  const t=Math.min(1,Math.max(0,(side-2.6)/5.4));
  return t*t*(3-2*t);
}
