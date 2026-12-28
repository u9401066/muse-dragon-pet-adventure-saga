/** 以山系為單位的地形修整，不讀道路或站牌。軸長為王國座標，每單位 250 公尺。
 * 橢圓中心為 1，到邊緣平順收回 0。 */
function basin(x:number,y:number,cx:number,cy:number,rx:number,ry:number){
  const t=Math.min(1, ((x-cx)/rx)**2 + ((y-cy)/ry)**2);
  return 1-t*t*(3-2*t);
}

/** 北倉鎮所在的山間盆地和西側礦區。南、北仍有高山，中段起伏較小。 */
export function upland(x:number,y:number,h:number){
  if(y<610 && x<740) {
    const north=basin(x,y,611,368,62,72);
    const west=basin(x,y,514,516,81,79);
    return h+.61*north*(1560-h)+.42*west*(1210-h);
  }
  if(x<752 || y>735) return h;
  // 風切高原的牧場及草原保有緩起伏，東西兩側的高山與南緣斷崖仍然明顯。
  const table=basin(x,y,947,561,121,90);
  const valley=1240+35*Math.cos(x/24-y/31);
  const apron=basin(x,y,840,638,41,49);
  const step=1050+(x-840)*7-(y-638)*6;
  const base=h+.68*table*(valley-h)+.72*apron*(step-h);
  const rise=(value:number)=>{const t=Math.max(0,Math.min(1,value)); return t*t*(3-2*t);};
  const shelf=rise((x-790)/123)*rise((724-y)/123)*rise((y-314)/100);
  return base + 1000*shelf;
}

/** 西南山口與東北鞍部留出寬缺口，保留兩側的稜線。 */
export function escarpment(x:number,y:number) {
  return 1-basin(x,y,838,644,25,27)-basin(x,y,1017,475,29,25);
}
