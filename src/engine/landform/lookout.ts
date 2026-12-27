/** 雷痕崖北方兩段淺鞍，及東支稜通往海灣的谷地。 */
export function passes(x:number,y:number,z:number){
  if(x>980 && x<1040 && y>445 && y<590){
    const dip=(a:number,b:number,rx:number,ry:number)=>Math.max(0,1-((x-a)/rx)**2-((y-b)/ry)**2)**2;
    return z-44*dip(1008,475,21,26)-33*dip(1013,566,21,24);
  }
  // 東支稜的東南口，谷底沿海岸方向下降，山肩在兩側各約四公里處接回原稜線。
  if(x>870 && y>790){
    const u=((x-765)*296+(y-690)*259)/(296**2+259**2);
    const side=(259*(x-765)-296*(y-690))/393.31;
    if(u>.35 && u<1.04 && Math.abs(side)<18) {
      const floor=715*Math.max(.001,1-u)**2;
      const blend=Math.max(0,1-(side/18)**2)**2;
      return z+Math.min(0,floor-z)*blend;
    }
  }
  return z;
}
