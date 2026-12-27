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
export const northDetour:Pt[]=[[587,337],[593,360],[609.8,382.4],[616.8,393.4],
  [622.4,404.2],[630.8,415.4],[626.6,424.8],[625.4,433.2],[630.6,436.8],[647.2,435.6],[655,440]];

// 稜線節點依序為王國座標、高程與兩翼的展寬距離。主脊自北倉東北峰
// 延伸至冰斗東側；西南支稜轉折兩次，最後一段朝向糧道的雪坡。
type Node=[number,number,number,number];
const easternRidges:Node[][]=[
  [[685,295,5028,32],[711,303,4690,35],[729,317,4060,32],
    [746,315,3900,33],[762,327,4310,31],[783,345,4080,25],[805,365,4532,22]],
  [[685,295,5028,32],[678,322,4520,37],[665,344,4170,35],
    [673,357,3890,31],[667,371,3630,28],[668,384,3560,25],[655,395,3847,15]],
  [[665,344,4170,30],[649,349,3650,25],[636,361,2520,15]],
  [[667,371,3630,26],[687,381,3280,23],[696,395,3160,23],[704,421,2770,18]],
];
const ribs=easternRidges.flatMap(ridge=>ridge.slice(1).map(([x,y,h,r],i)=>{
  const [a,b,z,w]=ridge[i]!, dx=x-a,dy=y-b;
  return {a,b,z,w,dx,dy,dz:h-z,dw:r-w,scale:1/(dx*dx+dy*dy)};
}));

function east(x:number,y:number,h:number){
  if(x<=625 || x>840 || y<250 || y>447) return h;
  let rise=0;
  for(const s of ribs){
    const u=x-s.a,v=y-s.b;
    const t=Math.max(0,Math.min(1,(u*s.dx+v*s.dy)*s.scale));
    const d=((u-t*s.dx)**2+(v-t*s.dy)**2)/(s.w+t*s.dw)**2;
    if(d<1) rise=Math.max(rise,(s.z+t*s.dz-h)*(1-d)**2);
  }
  const rim=smooth((750-x)/23)+smooth((368-y)/20)+smooth((x-780)/17);
  const face=.8*(x-587)-.6*(y-337);
  return h+rise*smooth((face-16)/8)*smooth((x-625)/11)*Math.min(1,rim);
}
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
  if(x<470 || x>735) return east(x,y,h);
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
  h=east(x,y,h);
  const floor=upper.carve(x,y,h);
  return Math.min(h,floor+(drain.carve(x,y,h)-floor)*smooth((556-x)/24));
}
