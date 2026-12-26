import { PER_METER } from '../scale.ts';

export const sheet = 'watch-terrace';
export const frames = {
  ridge: [8,4,1008,214], roofs: [8,224,1008,252],
  threshold: [360,490,360,134],
  guard: [8,482,72,200], cart: [88,482,196,192], banner: [292,482,60,200],
} as const;

// 原點為城門圖的錨點，門外往南為正。身高自鞋底量到盔頂，扣掉槍尖。
export const stalls = [
  {id:'guard', x:-59, y:7, h:PER_METER*1.76*634/546, foot:.986, width:29},
  {id:'cart', x:120, y:10, h:PER_METER*2.18*599/550, foot:.977, width:68},
  {id:'banner', x:-122, y:9, h:PER_METER*2.96, foot:.988, width:28},
] as const;

/** 遠山和屋脊以相機的中心為準。靠近路邊時逐漸減緩位移，避免轉彎拉開接縫。 */
export function overlook(dx:number,dy:number,still:boolean) {
  const u=still?0:Math.tanh(dx/290), v=still?0:Math.tanh(dy/330);
  return {ridgeX:u*32, ridgeY:-259+v*14, roofsX:u*15, roofsY:-207+v*6};
}
