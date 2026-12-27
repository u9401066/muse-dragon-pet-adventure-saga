/** 雷痕崖北方兩段淺鞍，及東支稜通往海灣的谷地。 */
export function passes(x:number,y:number,z:number){
  z=village(x,y,spur(x,y,z));
  if(x>579 && x<589 && y>1098 && y<1106){
    // 三燈港西北岸的岩丘。頂上留半徑 45 公尺的緩坡平地，東側收在街面以前。
    const a=x-584,b=y-1102;
    const t=Math.hypot((a+.24*b)/4.25,b/3.35);
    z+=(90-z)*smooth((1-t)/.94);
  }
  if(x>1014 && x<1016 && y>589 && y<591)
    z+=3*Math.max(0,1-((x-1015)**2+(y-590)**2)/.36)**2;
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

// 四一二年石磨鎮北側。東南坡順著原來的支稜下降，下方的岩棚留下村址。
// d 為沿坡向東南的距離，s 為橫距。每格 250 公尺。
function village(x:number,y:number,z:number){
  if(x<567 || x>598 || y<526 || y>562)return z;
  const d=(x-576)*.6+(y-535)*.8,s=(y-535)*.6-(x-576)*.8;
  if(d<=-3 || d>=26 || Math.abs(s)>=6)return z;
  const w=smooth((d+3)/3)*smooth((26-d)/5)*smooth((6-Math.abs(s))/4);
  // 上端 2320 公尺，連續兩格坡度 34 度。坡腳逐漸放緩，沿谷向外排水。
  const t=Math.max(0,Math.min(1,d-2));
  const h=d<2 ? 2320-169*d*(d<0 ? Math.max(0,1+d*2)**2 : 1) : 1982-6*(d-2)-163*t*(1-t/2);
  return mixLevel(z,d>3?Math.min(z,h+1.4*s*s):h+1.4*s*s,w);
}
const smooth=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t);
const mixLevel=(a:number,b:number,w:number)=>a+(b-a)*w;
