import { sample, SCALE, type Realm } from '../../../src/engine/realm.ts';
import { annualRain, forestLimit, habitatElevation } from '../../../src/engine/landform/ecology.ts';
import { lowestSnow, snowCover } from '../../../src/engine/landform/snow.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';
import type { Term } from '../../../src/engine/weather.ts';
import type { LandUse } from './land-use.ts';
import { nearSediment, sedimentMix } from './mix.ts';
import { terrainTones } from './transition.ts';
import type { Art } from '../../../src/ui/world/land.ts';
import { forestBelt } from '../../maps/turns/stand.ts';
import { forestFloor } from '../../maps/grounding/understory.ts';
import { cultivated } from '../../maps/route-land/fields.ts';
import { sun } from '../daylight/sun.ts';
import { lyingOn } from '../daylight/weather.ts';

type Brush = CanvasRenderingContext2D;
const { min, max, floor, sin, cos } = Math;
function rise(start: number, end: number, value: number) {
  const t = min(1,max(0,(value-start)/(end-start)));
  return t*t*(3-2*t);
}

// 低地的青葉、乾坡的芒草和林下的短葉。根隙、背光、葉面、受光葉緣、枯莖。
const inks = [
  ['#1a2211', '#30431c', '#758e32', '#eced83', '#c89848'],
  ['#30200d', '#584619', '#9c8236', '#ffe693', '#e7bd70'],
  ['#101908', '#142e1b', '#476c29', '#c5d65a', '#ae7935'],
] as const;
const width = 80, height = 52, variants = 8;
let sheet: HTMLCanvasElement | undefined;

// 同一筆裡有幾處密生的根、旁逸的小叢和落在地上的乾葉。每叢先壓出右下的影，
// 再由後往前疊上曲葉。連最細的亮面都只在建圖集時畫一次。
function dab(g: Brush, row: number, col: number) {
  const [soil, shade, leaf, light, straw] = inks[row]!;
  let n = 0;
  const roll = () => sample(col, ++n, 8631);
  const wind = roll() * .62 - .31, spread = 14 + roll() * 6;
  const count = 15 + floor(roll() * 9);
  const tilt = roll() * .46 - .23;
  const roots = Array.from({length:count}, (_, i) => {
    const x = (roll() * 2 - 1) * (i < 7 ? spread : 29);
    const y = (roll() * 2 - 1) * (i < 7 ? 6 : 13) + x * tilt;
    const h = i < 7 ? 11 + 7 * roll() : 4 + 6 * roll();
    return {x, y, h};
  }).sort((a,b) => a.y - b.y);
  const shadow = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  shadow.addColorStop(0, soil + 'f7');
  shadow.addColorStop(.5, shade + '93');
  shadow.addColorStop(1, soil + '00');
  // 相連的草根在凹處積成暗底。草葉長短錯開，最外層只有幾片葉尖。
  g.save();
  g.scale(39, 22);
  g.fillStyle = shadow;
  g.fillRect(-1,-1,2,2);
  g.restore();
  for (const {x, y, h} of roots) {
    g.save();
    g.translate(x + h * .19, y + 1);
    g.scale(3 + h * .8, h * .38);
    g.fillStyle = shadow;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
    const blades = 4 + floor(h * .62);
    for (let k = 0; k < blades; ++k) {
      const splay = roll() * 2 - 1, a = x + splay * h * .38;
      const rise = h * (.66 + roll() * .51) * (1 - .56 * Math.abs(splay));
      const bend = (splay * .72 + wind) * h;
      const u = a + bend, v = y - rise, b = a + bend * .28, c = y - h * (.68 + roll() * .38);
      const w = .52 + roll() * (row === 2 ? 2.2 : 1.27);
      g.fillStyle = k < 4 ? shade : roll() < (row===1 ? .32 : .09) ? straw + 'ca' : leaf + 'ed';
      g.beginPath(); g.moveTo(a,y);
      g.quadraticCurveTo(b - w, c, u, v);
      g.quadraticCurveTo(b + w, c, a + .5, y); g.fill();
      if (k < 3 || roll() < .47) continue;
      g.strokeStyle = light + 'd0';
      g.lineWidth = .45 + roll() * .43;
      g.beginPath(); g.moveTo(u, v);
      g.quadraticCurveTo((u+b-w)*.5, (v+c)*.5, (u+2*(b-w)+a)*.25, (v+2*c+y)*.25); g.stroke();
    }
  }
  // 零星的白花與紫花只開在向陽草叢中。花序位置跟著同一支花莖。
  if (row===0 && col%4===1) for (let k=0; k<8; ++k) {
    const x=roll()*21-11, y=roll()*7;
    const a=x+roll()*9-4, b=y-11-10*roll();
    g.strokeStyle=shade;
    g.lineWidth=.9;
    g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x,b+4,a,b); g.stroke();
    for (let i=0;i<3;i++) {
      const u=a+roll()*4-2, v=b+roll()*4-2;
      g.fillStyle=col===1 ? '#b296b0' : '#ded8bf';
      g.beginPath(); g.arc(u,v,1.25,0,Math.PI*2); g.fill();
      g.fillStyle='#fff7c4'; g.fillRect(u-1,v-1.4,1.25,1.25);
    }
  }
  for (let k = 0; k < 32; ++k) {
    const a = 64 * roll() - 32, b = 31 * roll() - 16;
    const dx = 1 + roll() * 4, dy = 5 * roll() - 2.5;
    g.beginPath(); g.moveTo(a,b); g.lineTo(a+dx,b+dy);
    g.lineWidth = .68 + roll() * 1.3;
    g.strokeStyle = k % 3 ? shade + '9f' : straw + 'd6'; g.stroke();
    g.strokeStyle = light + '8c'; g.lineWidth = .58;
    g.beginPath(); g.moveTo(a,b-.6); g.lineTo(a+dx*.7,b+dy*.7-.6); g.stroke();
  }
}

// 同時只留目前地面解析度的一張。低記憶體 390 KiB，其他裝置最高 878 KiB。
function brushes(density: number) {
  if (sheet?.width === width * variants * density) return sheet;
  const el = document.createElement('canvas');
  el.width = width * variants * density;
  el.height = height * inks.length * density;
  const g = el.getContext('2d')!;
  g.scale(density, density);
  g.lineCap = 'round';
  for (let row = 0; row < inks.length; ++row) for (let col = 0; col < variants; ++col) {
    g.save();
    g.translate(width * (col + .5), height * row + 29);
    g.beginPath(); g.rect(1-width/2,-28,width-2,height-2); g.clip();
    dab(g, row, col);
    g.restore();
  }
  return sheet = el;
}

/** 在腐植土上、農田與水陸邊界下方鋪草。地磚重畫、換季與改變畫質時共用世界座標。 */
export function paintMeadow(g: Brush, r: Realm, X: number, Y: number, tile: number, art: Art,
  density: number, term: Term | undefined, white: Term, use: LandUse) {
  // 路肩淨空最多查一格，整叢寬度不超過 1.55 格。外圈含地磚接縫的兩個像素。
  const step = 25, pad = SCALE*.8+2;
  // 洲灘外先矮一圈，灘內只有背風處留幾簇短草。四鄰只在有沉積帶的地磚取樣。
  const reach=2.25, edge=reach+pad/SCALE;
  const fringes=nearSediment(X/SCALE-edge,Y/SCALE-edge,(X+tile)/SCALE+edge,(Y+tile)/SCALE+edge);
  const exposed=({badland,mudflat,silt}:ReturnType<typeof sedimentMix>)=>min(1,badland+mudflat+silt);
  const bank=(u:number,v:number)=>exposed(sedimentMix(r,u,v));
  let brush: HTMLCanvasElement | undefined;
  g.save();
  for (let j = floor((Y-pad)/step); j*step < Y+tile+pad; ++j) {
    for (let i = floor((X-pad)/step); i*step < X+tile+pad; ++i) {
      const t = (k: number) => sample(i, j, 8541+k);
      const x = (i+t(1))*step, y = (j+t(2))*step;
      if (x<X-pad || x>X+tile+pad || y<Y-pad || y>Y+tile+pad) continue;
      if (use.byDitch(x,y) || cultivated(use.farms,x,y)) continue;
      const u = x/SCALE, v = y/SCALE, z = habitatElevation(u,v);
      if (z >= 4000) continue;
      const snow = snowCover(u,v,z,white,lyingOn(sun,u,v));
      // 融雪時先露出枯草尖，再長成低草叢。保留每叢的位置，直到厚雪蓋住。
      if (snow >= .92 || t(3) < snow*snow) continue;
      const soil = sedimentMix(r,u,v);
      const bare=fringes ? .4*exposed(soil)+.15*(bank(u-reach,v)+bank(u+reach,v)+bank(u,v-reach)+bank(u,v+reach)) : 0;
      if (bare >= .999) continue;
      // 隨當地林線逐漸矮化，越過高山草坡才露出裸岩。海岸也沿用沉積圖的沙丘比例。
      const high = z<2600 ? 0 : z>=3500 ? 1 : rise(-230,180,z-forestLimit(u,v));
      const coast = use.shore(x,y);
      const sparse = (1-.72*high)*(1-rise(3500,4000,z))*(1-.62*soil.dune)*(1-bare)*(1-.27*coast);
      // 先略過連最茂密的草坡也容不下的點，再查這一叢的林蔭、坡向、年雨量。
      const chance = t(4);
      if (chance > 1.34*sparse) continue;
      const margin = r.verge(u,v,1)*SCALE;
      if (margin*1.55<15) continue;
      const ground = r.ground(u,v);
      if (ground !== '.' && ground !== 't') continue;
      // 用積雪前的林蔭決定長在哪裡、長多高。下雪時仍然是原來那叢蕨、那顆石頭。
      const cover = terrainTones(r,u,v), belt = forestBelt(x,y), shade = forestFloor(cover,belt,x,y);
      // 林帶以下的風痕是斜向的。長草集在背風窪地，短葉穿插在乾草之間。
      const drift = .5 + .22*sin(x/91+y/55) + .17*cos(y/28-x/53) + .11*sin(x/23+y/17);
      const open = use.wild(x,y);
      const rain = annualRain(u,v);
      const wet = min(1,max(soil.marsh,(rain-850)/650+shade*.28+.32*(drift-.5)));
      // 城外田埂也會積水；常修剪的路旁仍有低矮草皮，朝林緣逐漸長高。
      const growth = min(1,(.08+drift*.78+belt*.31+wet*.26)*(.81+.19*open));
      if (chance > (.43 + growth*.91)*sparse) continue;
      const span = min(margin*1.55, (42 + growth*33 + 19*t(5)) * (1-.34*high)*(1-.48*bare));
      if (span < 15 || !r.dryLand(u,v,.65*span/SCALE) || inCreek(u,v,.65*span/SCALE)) continue;
      // 低地四季沿用常綠底色，只有換季時會重畫的高地和沙丘換葉。
      const seasonal = max(rise(lowestSnow,lowestSnow+250,z),soil.dune,soil.marsh);
      const autumn = seasonal*(term === 'winter' ? .42 : term === 'first' ? .19 : 0);
      const dry = .04 + cover[2]!*.36 + cover[4]!*.35 + coast*.24 + bare*.53 + autumn + .2*(1-growth)
        + min(.24,max(-.2,(1080-rain)/1100));
      const row = t(21)<min(1,snow*1.9) ? 1 : t(6) < max(shade,.55*wet)*(1-bare) ? 2 : t(7) < dry ? 1 : 0;
      const col = floor(t(8)*variants), tall = span*(.49 + t(9)*.22);
      brush ??= brushes(density);
      const alpha = (.73 + t(10)*.25) * (1-snow) * (1-.2*shade);
      g.globalAlpha = alpha;
      g.drawImage(brush, col*width*density, row*height*density, width*density, height*density,
        x-span/2, y-tall*.56, span, tall);
      if (t(22)<snow*2 || span<39 || t(11)>=(.08+.45*growth)*(1-high) || use.nearMarker(u,v)) continue;
      const inland = 1-max(coast,soil.dune,cover[4]!,bare);
      const damp = t(12)<(wet*.73+shade*.27)*inland*(1-rise(2000,2600,z));
      const litter = art['ground-litter'];
      if (litter?.naturalWidth && snow<.1 && t(13)<(.34+shade*.42)*inland) {
        const bed = t(23)<rise(2000,2570,z) ? 2 : damp ? t(14)<.48 ? 3 : 0 : 1;
        if (snow>0) g.globalAlpha = alpha*(1-snow*10);
        g.drawImage(litter,floor(t(15)*3)*256,bed*128,256,128,x-span*.44,y-span*.19,span*.88,span*.42);
        if (snow>0) g.globalAlpha = alpha;
      }
      const accent = damp ? art.fern : t(16)<.4 ? art[t(17)<.48?'rock-a':'rock-b']
        : t(18)<.45*(1-rise(1700,2400,z)) ? art.lily : art.reed;
      if (!accent?.naturalWidth || !accent.naturalHeight) continue;
      const w = span*(damp ? .31+.24*t(19) : .13+.17*t(19)), h = w*accent.naturalHeight/accent.naturalWidth;
      g.drawImage(accent,x-w*.5,y-h*.73,w,h);
    }
  }
  g.restore();
}
