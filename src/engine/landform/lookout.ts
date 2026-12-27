/** 雷痕崖北方兩段淺鞍，及東支稜通往海灣的谷地。 */
export function passes(x:number,y:number,z:number){
  z=village(x,y,spur(x,y,z));
  if(x>579 && x<589 && y>1098 && y<1106){
    // 三燈港西北岸的岩丘。頂上留半徑 45 公尺的緩坡平地，東側收在街面以前。
    const a=x-584,b=y-1102;
    const t=Math.hypot((a+.24*b)/4.25,b/3.35);
    z+=(160-z)*smooth((1-t)/.94);
  }
  if(x>1014 && x<1016 && y>589 && y<591)
    z+=4*Math.max(0,1-((x-1015)**2+(y-590)**2)/.36)**2;
  if(x>980 && x<1040 && y>445 && y<590){
    const dip=(a:number,b:number,rx:number,ry:number)=>Math.max(0,1-((x-a)/rx)**2-((y-b)/ry)**2)**2;
    return z-44*dip(1008,475,21,26)-33*dip(1013,566,21,24);
  }
  // 東支稜的東南口，谷底沿海岸方向下降，山肩在兩側各約四公里處接回原稜線。
  if(x>845 && y>760){
    const u=((x-765)*296+(y-690)*259)/(296**2+259**2);
    const side=(259*(x-765)-296*(y-690))/393.31;
    if(u>.35 && u<1.04 && Math.abs(side)<18) {
      const floor=715*Math.max(.001,1-u)**2;
      const blend=Math.max(0,1-(side/18)**2)**2;
      const t=Math.min(1,(u-.35)/.08);
      return z+Math.min(0,floor-z)*blend*t*t*(3-2*t);
    }
  }
  return z;
}
// 風切東岸上方一條沿坡向海的堅硬岩脊，中央保留約 18 公尺覆岩。
// 勘查線沿等高線穿過側壁，絕不在底格接縫找岩頂。
function spur(x:number,y:number,z:number){
  if(x<1053 || x>1057 || y<553 || y>557)return z;
  const u=(x-1055)*.7435-(y-555)*.6687;
  const v=(x-1055)*.6687+(y-555)*.7435;
  return z+18.2*Math.max(0,1-(u/1.48)**2-(v/.131)**2)**2;
}

// 四一二年石磨鎮北側的舊村址候選，距起滑面上緣約 965 公尺。
export const villageSite=[578.3,538.1] as const;
function village(x:number,y:number,z:number){
  if(x<567 || x>598 || y<526 || y>562)return z;
  // d 沿坡向東南，每格 250 公尺。岩棚下方的谷線繞過支稜，往西南側接回原溪谷。
  const d=(x-576)*.6+(y-535)*.8;
  if(d<=-3 || d>=26)return z;
  const s=(y-535)*.6-(x-576)*.8;
  const bend=.85*smooth((d-3)/5)-1.4*smooth((d-8)/4)+2.4*smooth((d-12)/6);
  const q=s-bend, side=Math.abs(q);
  const rim=q>0?5.7+.6*Math.sin(d*.51):6.7-.8*Math.cos(d*.47);
  if(side>=rim)return z;
  // 谷頭兩翼繞向下游。中央保留 500 公尺的起滑面，在坡腳逐漸放緩。
  const u=d-.13*Math.max(0,side-.7)**2;
  // 谷頭中央兩側各 10 公尺接圓，校回上緣海拔 2,320 公尺。
  const top=.04, lip=top+1.35*smooth((side-.95)/2);
  const slide=Math.max(0,u)+rounding(u,lip)-top/4*(1-smooth(u/.4));
  const t=Math.max(0,Math.min(1,u-2));
  const floor=u<2?2320-169*slide:1982-6*(u-2)-163*t*(1-t/2);
  const bed=floor+1.4*q*q;
  // 出口在天然地面低於溝底前開始收淺，不在溪口留下折角。
  const cut=Math.min(z,bed)-rounding(z-bed,80);
  const w=smooth((rim-side)/(rim-.9))*smooth((d+3)/3)*smooth((26-d)/5);
  const bottom=bed+(cut-bed)*(1-smooth(1-u/2)*smooth((3-side)/2));
  return z+(bottom-z)*w;
}
const rounding=(d:number,r:number)=>Math.max(0,r-Math.abs(d))**2/(4*r);
const smooth=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t);
