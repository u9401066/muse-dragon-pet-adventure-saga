import { crater, rimRadius } from './south.ts';

function smooth(t:number){
  return t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t);
}

/** 瘦羊縫兩端的落腳處。裂縫穿過岩壁下方，地表仍沿環形谷西北緣連成一道稜。 */
export function cleft(x:number,y:number,z:number):number {
  const dx=x-crater.center[0],dy=y-crater.center[1];
  if(dx>=0 || dy>=0 || dx < -35 || dy < -35) return z;
  const along=Math.abs(dx-dy)*Math.SQRT1_2;
  if(along>=14) return z;
  const across=Math.hypot(dx,dy)-rimRadius(Math.atan2(dy,dx));
  // 沿既有岩壁頂線增高 120 公尺，兩側各 375 公尺內接回原坡。
  const wall=smooth((14-along)/8)*smooth(1.5-Math.abs(across));
  // 洞前石臺微向山腳傾斜。只修整兩端，不沿穿山方向削低岩壁。
  const offset=across>0 ? -25.6 : -18.9;
  const u=dx-offset,v=dy-offset;
  const landing=smooth((2.7-Math.hypot(u,v))/2.3);
  const grade=(across>0 ? 1 : -1)*(u+v)*Math.SQRT1_2;
  return z+120*wall+(670+5*grade-z)*landing;
}
