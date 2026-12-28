import type { Zone } from '../../../src/content/schema.ts';
import { TILE as T } from '../../../src/engine/map.ts';
import { surface } from '../terrain048/terrain.ts';
import { daylight, sun } from '../daylight/sun.ts';
import type { Brushes } from './brush.ts';

const harbor = 'three-lamps-harbor';
export const routeWater = (zone: Zone) => zone.id === harbor || zone.id === 'millstone';

/** 石磨鎮的溪床與三燈港的潮池。只在建地板時繪一次，橋板、木樁和石滬稍後才蓋上。 */
export function paintWaterBed(g: CanvasRenderingContext2D, zone: Zone, side: number, bottom: number) {
  if (!routeWater(zone)) return;
  const sea = zone.id === harbor, rows = zone.rows, cols = rows[0]!.length;
  const at = (c: number, r: number) =>
    rows[Math.min(rows.length - 1, r)]?.[Math.max(0, Math.min(cols - 1, c))];
  const start = rows.findIndex(row => row.includes('~'));
  if (start < 0) return;
  let seed = 275;
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;

  // 按水道的輪廓裁切。北岸留給泥岸的斷面，向左右和南側延伸到鏡頭邊界。
  const stone = surface(zone, rows.length).is('water');
  const left = -side*T, span = (cols + 2*side)*T, top = start*T;
  g.save();
  g.beginPath();
  for (let r = start; r < bottom; r++) {
    for (let c = -side; c < cols + side; c++) {
      if (at(c,r) !== '~' && !(rows[r]?.[c] === '#' && stone(c,r))) continue;
      const north = at(c,r-1);
      const lip = north === '~' ? 0 : north === 'B' ? 8 : 10;
      g.rect(c*T,r*T+lip,T,T-lip);
    }
  }
  g.clip();
  const tone = g.createLinearGradient(0,top,0,top+(sea ? 435 : 96));
  tone.addColorStop(0, '#112b36ca');
  tone.addColorStop(sea ? .12 : .26, sea ? '#22978570' : '#699c7670');
  tone.addColorStop(sea ? .52 : .59, sea ? '#0e546988' : '#0c5256a3');
  tone.addColorStop(1, sea ? '#0c3553a8' : '#8eb88165');
  g.fillStyle = tone;
  g.fillRect(left,top,span,bottom*T-top);

  // 東部溪谷的淺灘，水面下的扁卵石及向下游伸出的折光。
  for (let i = 0; i < (sea ? 85 : 185); i++) {
    const x = sea ? 142 + rand()*230 : left + rand()*span;
    const y = top + (sea ? 31+rand()*75 : (i%2 ? 15 : 89) + (rand()-.5)*19 + 5*Math.sin(x/57));
    const wide = 1 + 5*rand()**2;
    g.fillStyle = i%2 ? '#22414169' : '#58543c6e';
    g.beginPath(); g.ellipse(x,y,wide,wide*.56,-.19,0,2*Math.PI); g.fill();
    g.fillStyle = i%3 ? '#e8e0ac57' : '#b0dbb959';
    g.fillRect(x-wide*.84,y-wide*.39,wide*1.34,.94);
  }

  // 入海後的長湧浪比溪流寬，數筆相連。波峰和背光的水窪一同烘在地面。
  g.lineCap = 'round';
  for (let i = 0; i < (sea ? 420 : 138); i++) {
    const x = left+rand()*span, y = top+rand()*(sea ? bottom*T-top : 96);
    const w = (sea ? 47 : 36)*(rand()+.15), amp = (sea ? 9 : 4)*(rand()-.5);
    g.strokeStyle = i%2 ? '#052f4438' : '#bcefe64a'; g.lineWidth = i%2 ? 2 : 1;
    g.beginPath(); g.moveTo(x,y);
    g.bezierCurveTo(x+w*.4,y+amp,x+w*.6,y-amp,x+w,y); g.stroke();
    g.fillStyle = i%2 ? '#092f4126' : '#e2fffb5e';
    g.fillRect(x+w+rand()*6,y+rand()*4,2+w*.27,.9);
  }

  // 只投在水裡的橋影。向陽側窄，背光側帶著木樁的倒影。
  for (let r = start; r < rows.length; r++) for (let c = 0; c < cols; c++) {
    if (at(c,r) !== 'B') continue;
    const y = r*T;
    for (const d of [-1,1]) {
      if (at(c+d,r) !== '~') continue;
      const x = (d === 1 ? c+1 : c)*T, w = d*(d === 1 ? 39 : 21);
      const shade = g.createLinearGradient(x,y,x+w,y);
      shade.addColorStop(0,'#0c1a20ef'); shade.addColorStop(.35,'#19353399'); shade.addColorStop(1,'#17363800');
      g.fillStyle = shade; g.fillRect(x,y,w,T);
      for (let j=0;j<9;j++) {
        g.fillStyle = j%3 ? '#241d19a1' : '#c7a46a6e';
        g.fillRect(x+d*(4+rand()*5),y+12+j*2.4,d*(5+rand()*6),1+rand());
      }
    }
    if (at(c,r+1) === '~') {
      const shade = g.createLinearGradient(0,y+T,0,y+T+36);
      shade.addColorStop(0,'#0b1517ed'); shade.addColorStop(1,'#1a2f3200');
      g.fillStyle = shade; g.fillRect(c*T,y+T,T,36);
    }
  }
  g.restore();
}

/** 港燈照在石滬內側，第三根燈柱要等霧鐘回來。 */
function lights(zone: Zone) {
  if (zone.id !== harbor) return [];
  const edge = zone.rows.findIndex(row => row.includes('~'))*T;
  const lamps = zone.objects.filter(o => o.sprite === 'lamp-lit').map(o => ({x:(o.at[0]+.5)*T, y:edge+21, restored:false}));
  if (zone.lamp) lamps.push({x:(zone.lamp[0]+.5)*T, y:edge+21, restored:true});
  return lamps;
}

export class Reflections {
  private lamps: ReturnType<typeof lights>;
  private lastX = 0;
  private lastY = 0;
  private splash = { x:0, y:0, start:-1 };
  constructor(private zone: Zone) { this.lamps = lights(zone); }

  draw(b: Pick<Brushes, 'put'>, t: number, x: number, y: number, restored: boolean, view: {left:number; right:number; top:number; bottom:number}) {
    if (this.lamps.length) {
      const strength = daylight(sun.step(0,false,true)).lamps;
      for (const l of this.lamps) {
        if (strength < .02 || (l.restored && !restored) || l.x < view.left-20 || l.x > view.right+20 || l.y < view.top-48 || l.y > view.bottom+16) continue;
        const sway = Math.sin(t*2.4+l.x);
        b.put('glint',l.x+2*sway,l.y,32+4*sway,21,.93*strength);
        if (l.restored) b.put('glint',l.x-2*sway,l.y+28,26,36,.57*strength);
      }
    }
    // 腳步震動棧橋，水紋貼著最近的樁腳。橋面與河水分開判斷。
    const c = Math.floor(x/T), r = Math.floor(y/T);
    const rows = this.zone.rows;
    const ring = this.splash;
    if (rows[r]?.[c] === 'B' && t-ring.start > .36 && Math.abs(x-this.lastX)+Math.abs(y-this.lastY) > 19) {
      const d = x < (c+.5)*T ? -1 : 1;
      const shore = rows[r]?.[c+d] === '~' ? d : -d;
      if (rows[r]?.[c+shore] === '~') {
        ring.x=(c+.5)*T+shore*(T/2+29);
        ring.y=(r+.5)*T;
        ring.start=t;
        this.lastX=x; this.lastY=y;
      }
    }
    const p = (t-ring.start)/.91;
    if (p<1) b.put('ring',ring.x,ring.y,6+24*p,3+12*p,.72*Math.sin(p*Math.PI));
  }
}
