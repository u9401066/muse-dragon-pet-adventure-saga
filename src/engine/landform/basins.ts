import geography from '../../content/maps/kingdom-shape.json';
import type { Pt, Shape } from '../realm.ts';
import { bands, greyBed } from './valleys.ts';
import { watercourses, wind } from './wind.ts';

// 環形谷從谷底切過南側缺口，讓侵蝕溝抵達海灘。
const crater = bands(8, 1.3);
crater.add([[770,1112],[770,1130],[770,1170],[770,1224]], t => 95*(1-t));

// 南口舊槽原有 650 公尺寬的平底。兩側崩積扇把溪心先推向西、再推回東岸，
// 出谷後接西南自然低地。只下切谷底，進出缺口時收淺，不抬高校場與通道。
const notch=bands(1.85,0);
notch.add([[770,1112],[769.8,1119],[769.42,1126],[769.52,1132],[770.32,1140],
  [770.56,1144],[770.22,1148],[769.54,1155],[768.5,1163]],t=>2.2*Math.min(1,t*5,(1-t)*5));

// 南嶺與東支之間的低地。西南鞍部往湖東台地逐漸降低。
export const lakeValley: Pt[] = [[475,1015],[464,1029],[443,1047],[419,1061],[405,1076],[384,1073],[361,1057],[342,1045]];
const valley = bands(15, 1.4);
valley.add(lakeValley, t => 59 - 31 * t);

// 七井南側在 (395,631) 開一條半寬 3.25 公里的谷地。
// 從兩河分水點向西逐漸降低，西端接回通往墨水河的原坡面。
const mine = bands(13, 1);
mine.add([[410,634],[404,631],[395,631],[385,630]], t => 409 - 34 * t);

// 故道的原始點列與行走折線都由北往南，依緯度安排遞降剖面。
// 和現今灰河交會的兩處以現行河床為準，保留原來的通水斷面。
const shape = geography as unknown as Shape;
const old = bands(12, 2.8), modern = bands(4, 1.15);
old.add(wind(shape.oldRiver, 6, .8, []), () => 1);
const grey = watercourses(shape).rivers[1]!;
modern.add(grey, () => 1);
// 故道在兩河相近處不可比灰河河心低，避免向舊河床分流。
const floor = bands(9, 6.1);
floor.add(grey, greyBed);
const bed = [[900,99.7],[950,88],[1040,39.4],[1078,28],[1102,12],[1200,6],[1260,0]] as const;
function oldBed(y: number) {
  for (let i = 1; i < bed.length; i++) {
    const [a,h] = bed[i-1]!, [b,k] = bed[i]!;
    if (y <= b) return h + (k-h)*(y-a)/(b-a);
  }
  return 0;
}

export function basins(x: number, y: number, z: number) {
  // 沖積扇中段略高，讓匯水沿操練地兩側山腳走。以整地後的高度為準。
  if (x>756 && x<784 && y>1079 && y<1119) {
    const side=(x-770.3)/11, along=(y-1099)/17;
    z+=3.1*Math.max(0,1-side*side-along*along)**2;
  }
  if (x > 850 && x < 925 && y > 885 && y < 1275) {
    const w = old.carve(x,y,0);
    if (w) z = Math.max(floor.carve(x,y,0), z + w * (1-modern.carve(x,y,0)) * (oldBed(y)-z));
  } else if (x > 761 && x < 779 && y > 1104 && y < 1233) {
    // 南口西側留一級河階，溪心與東壁不動。舊沖積面順谷降至出口。
    const t=Math.max(0,Math.min(1,(y-1110)/8,(1149-y)/9));
    const shelf=t*t*(3-2*t)*Math.max(0,Math.min(1,(770-x)/3,(x-761)/3));
    const bed=crater.carve(x+1.85*shelf,y,z);
    z=Math.min(z,bed+2.5*shelf)-notch.carve(x,y,0);
  } else if (x > 326 && x < 491 && y > 999 && y < 1092) {
    z = Math.min(z, valley.carve(x,y,z));
  } else if (x > 372 && x < 423 && y > 617 && y < 647) {
    z = Math.min(z, mine.carve(x,y,z));
  }
  return z;
}
