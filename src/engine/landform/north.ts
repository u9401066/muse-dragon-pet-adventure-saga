import type { Pt } from '../realm.ts';
import { bands } from './valleys.ts';

function smooth(t:number) {
  return t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t);
}

// 銀脊主脊在內陸連成雪峰，向海一側逐漸降為低丘。
const coast=bands(97);
coast.add([[220,348],[278,326],[312,287],[337,228],[381,220],[456,206],
  [497,187],[540,183],[565,164],[650,156],[700,195],[745,214],[805,267]],()=>0);
// 高地支撐主脊的兩翼。沿岩脊的伸展方向留長坡，陡側由幾條漸寬的溝谷分開。
// 稜線本身另由 divide 與 east 連接，避免底下的隆起蓋過鞍部。
function flank(x:number,y:number,dx:number,dy:number,h:number,azimuth:number,scale=1) {
  const d=(x/dx)**2+(y/dy)**2;
  if(d>=1)return 0;
  const a=Math.atan2(y,x)-azimuth, r=Math.sqrt(d);
  const axis=Math.sin(a+.32*r);
  const ravine=Math.abs(Math.sin(3*a+.63*Math.sin(a*2)+r*1.5));
  const fold=.3+.65*axis*axis+.7*ravine+.31*Math.sin(a);
  return h*(1-d)**2*Math.exp(-1.55*scale*fold*r*r/(r+.065));
}

// 衡塔的長稜朝北倉鎮降。塔前與谷底各留一段緩坡，保留東西兩側不對稱的谷壁。
// 將變化的坡度積分成高程，兩端斜率為零。側向比順稜方向短，西壁臨出海谷。
function granarySpur(x:number,y:number){
  const u=((x-560)*27+(y-300)*37)/Math.hypot(27,37);
  const v=((x-560)*37-(y-300)*27)/Math.hypot(27,37);
  const offset=v-1.3*Math.sin(u/6);
  const side=smooth((Math.abs(v)-2)/9);
  const scale=offset<0?1.43:1.11+(.08+.23*Math.sin(u/6))*smooth((u+7)/13);
  const d=Math.hypot(u<0?u*.64:u,v+side*(offset*scale-v));
  const a=Math.max(0,d-.4);
  // 塔前 100 公尺與山腳 1,000 公尺的縱坡線性漸變，中段漸緩。
  const run=Math.min(39.2,a);
  const fall=run<.4 ? run*run/.8 : run-.2-Math.max(0,run-35.2)**2/8;
  return 890*(1-fall/37)-4*Math.sin(Math.PI*fall/37);
}

// 北倉鎮西緣沿山谷往北出海。河谷保留寬緩的谷底供舊聚落落腳。
export const northValley:Pt[]=[[587,337],[577,339],[568,343],[562,344],[558,343],[555,340],
  [552,334],[547,328],[540,317],[536,305],[528,294],[525,285],
  [515,249],[508,228],[507,217],[502,203],[499,187]];
const drain=bands(15,2,false,0,1);
drain.add(northValley,t=>1140*(1-t));
const upper=bands(7,1.5,false,0,1);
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
    if(d<1){
      const dist=Math.sqrt(d)*(s.w+t*s.dw);
      const drop=smooth((Math.hypot(x-768,y-378)-11)/23)*dist*dist/(dist+2.1)*(46+12*Math.sin(x*.16-y*.09)+9*Math.cos(y*.21+x*.06));
      rise=Math.max(rise,(s.z+t*s.dz-drop-h)*(1-d)**2);
    }
  }
  const rim=smooth((750-x)/23)+smooth((368-y)/20)+smooth((x-780)/17);
  const face=.8*(x-587)-.6*(y-337);
  const opening=smooth((380-y)/18);
  return h+rise*smooth((face-16+4*opening)/(8+6*opening))*smooth((x-625)/11)*Math.min(1,rim);
}
/** 北倉鎮到穀窖的山肩。沿山勢向東南量距，側向正值在東北側。 */
export function north(x:number,y:number,z:number) {
  if(x<120 || x>910 || y>505) return z;
  let h=z*(.38+.62*coast.carve(x,y,1));
  h+=Math.max(
    flank(x-465,y-375,79,69,2244.26,-.76),
    flank(x-405,y-435,55,37,1210,-.95),
    flank(x-575,y-425,52,42,1270,.66),
    flank(x-685,y-295,76,65,1260,.38),
    // 冰斗外圍岩檻留在東峰長坡上，僅西側溢流。
    flank(x-805,y-365,57,54,1010,.84,1-smooth((795-x)/25)*smooth((y-348)/21)),
  );
  if(x<470 || x>735) return east(x,y,h);
  const along=.6*(x-587)+.8*(y-337), side=.8*(x-587)-.6*(y-337);
  // 衡塔下的坡地往北倉鎮收低，再沿山肩爬升。南端從穀窖向王城河下切。
  const r=Math.hypot(side,Math.max(0,-along-48,along-122));
  if(r<57) {
    // 兩側沖積扇交錯伸入谷地，在溝口留出淺凹。沿車道的起伏小、往坡腳逐漸加深。
    const bank=side+2*Math.sin(along/9);
    const lobe=along+.34*side;
    const fans=(9*Math.sin(lobe/5)+6*Math.cos(along/3.2-side/6)
      +smooth((bank-1)/18)*(72+55*Math.sin(lobe/6)+24*Math.cos(along/3.7)))
      *smooth((side+5)/5)*smooth((along+3)/18)*smooth((109-along)/23)*(1-smooth((side-3)/12)*smooth((22-Math.abs(along-86))/13));
    const ramp=1150+4.7*Math.max(0,along)+side*2*smooth((along+18)/18)+granarySpur(x,y)+fans;
    // 接近穀窖時先由岩肩翻越分水稜，再沿河階緩降。
    const shoulder=smooth((along-89)/36);
    const base=ramp+(1700-5*(y-440)-ramp)*shoulder;
    // 穀窖西北方的短稜，面向車道的一坡在中央最陡，向兩端逐漸收窄。
    const gully=along-86;
    const toe=4+smooth(Math.abs(gully)/7)*(1.2*Math.sin(side*.36+along*.18)+.9*Math.cos(along*.5));
    // 北側稜沿中央雪槽向下，近稜頂和雪槽底逐漸收束，保留起滑坡。
    const wing=smooth((-gully-1)/6)*smooth((side-4)/7)*smooth((24-side)/7);
    const runout=gully+wing*(1.24*Math.sin(side*.46+along*.23)+.52*Math.cos(side*.72-along*.52));
    const snow=2410*smooth((side-toe)/(21-toe))*smooth((39-side)/18)*
      smooth((16-Math.abs(runout))/14);
    const ground=base+snow;
    const margin=(3.4*Math.sin(along/9)+2.1*Math.cos(along/4.5+side*.16))
      *smooth((along-5)/16)*smooth((82-along)/18);
    // 山嘴循支溝伸向盆地，越接近谷底起伏越緩。
    const fingers=(54*Math.sin(.26*along+.11*side)+22*Math.sin(.53*along-.08*side))
      *smooth((side-4)/13)*smooth((38-side)/14)*smooth((along+23)/20)*smooth((76-along)/27);
    // 兩側支溝分別通往低地，東岸在雪坡前停下，西岸不越過封閉舊徑。
    const wall=smooth((Math.abs(side)-14)/9)*smooth((45-Math.abs(side))/13);
    const ravine=Math.sin(.32*along-.19*side+.6*Math.sin(.3*side));
    const cuts=wall*smooth((along+14)/25)*smooth((77-along)/26)
      *(34+22*Math.cos(.15*side+.18*along))/(1+5*ravine*ravine);
    h+=(ground+fingers-cuts-h)*smooth((51-r+margin)/36);
  }
  h=east(x,y,h);
  const floor=upper.carve(x,y,h);
  return Math.min(h,floor+(drain.carve(x,y,h)-floor)*smooth((556-x)/24));
}
