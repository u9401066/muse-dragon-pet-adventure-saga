import type { Pt } from '../realm.ts';
import { bands } from './valleys.ts';

function smooth(t:number) {
  return t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t);
}

// 銀脊主脊在內陸連成雪峰，向海一側逐漸降為低丘。
const coast=bands(97);
coast.add([[220,348],[278,326],[312,287],[337,228],[381,220],[456,206],
  [497,187],[540,183],[565,164],[650,156],[700,195],[745,214],[805,267]],()=>0);
function crest(x:number,y:number,dx:number,dy:number,h:number) {
  return Math.max(0,1-(x/dx)**2-(y/dy)**2)**2*h;
}

// 北倉鎮西緣沿山谷往北出海。河谷保留寬緩的谷底供舊聚落落腳。
export const northValley:Pt[]=[[587,337],[565,344],[555,345],[540,317],[525,285],[515,249],[499,187]];
const drain=bands(15,2);
drain.add(northValley,t=>1140*(1-t));
const upper=bands(7,1.5);
upper.add(northValley,t=>1140*(1-t));

// 只供勘查的繞山線。避開東北雪坡，跟糧道一樣從北倉鎮到穀窖，不加入路網。
export const northDetour:Pt[]=[[587,337],[592.6,357.8],[613.6,385.8],[625.4,408.2],[636.2,422.6],[655,440]];

/** 北倉鎮到穀窖的山肩。沿山勢向東南量距，側向正值在東北側。 */
export function north(x:number,y:number,z:number) {
  if(x<120 || x>910 || y>505) return z;
  let h=z*(.38+.62*coast.carve(x,y,1));
  h+=Math.max(
    crest(x-465,y-375,79,69,2244.26),
    crest(x-405,y-435,55,37,1210),
    crest(x-575,y-425,52,42,1270),
    crest(x-685,y-295,76,65,1260),
    crest(x-805,y-365,57,54,1010),
  );
  if(x<470 || x>735) return h;
  const along=.6*(x-587)+.8*(y-337), side=.8*(x-587)-.6*(y-337);
  // 衡塔下的坡地往北倉鎮收低，再沿山肩爬升。南端從穀窖向王城河下切。
  const r=Math.hypot(side,Math.max(0,-along-48,along-122));
  if(r<51) {
    // 衡塔的稜端在這條坡上，塔基半徑 112.5 公尺。
    const tower=2040-23.8*Math.max(0,Math.hypot(x-560,y-300)-.45);
    const ramp=Math.max(tower,1150+4.7*Math.max(0,along)+side*2);
    const shoulder=smooth((along-97)/27);
    const base=ramp+(1700-5*(y-440)-ramp)*shoulder;
    // 穀窖西北方的短稜，面向車道的一坡在中央最陡，向兩端逐漸收窄。
    const snow=2410*smooth((side-4)/17)*smooth((39-side)/18)*smooth((14-Math.abs(along-86))/12);
    const ground=base+snow;
    h+=(ground-h)*smooth((51-r)/36);
  }
  const floor=upper.carve(x,y,h);
  return Math.min(h,floor+(drain.carve(x,y,h)-floor)*smooth((556-x)/24));
}
