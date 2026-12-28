import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { SIDE, SOUTH } from '../horizon/bounds.ts';
import { Reflections, routeWater } from './water.ts';
import { Brushes } from './brush.ts';

type Mark = { kind: 'grass' | 'mist' | 'snow' | 'sea' | 'stream' | 'pool'; x: number; y: number; seed: number; bank: number; wide: boolean };
const { sin, PI } = Math;

// 橋板、棧橋和陸地不產生水紋。鏡頭能看到的兩側與下方延伸也沿同一地形。
export function shore(zone: Zone) {
  const rows = zone.rows, h = rows.length, w = rows[0]!.length;
  const tile = (c: number, r: number) => rows[Math.min(h-1, Math.max(0,r))]![Math.min(w-1, Math.max(0,c))]!;
  const marks: Mark[] = [];
  const occupied = new Set(zone.objects.map(o => o.at.join(',')));
  let seed = 8527;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let r = 0; r < h + SOUTH; r++) for (let c = -SIDE; c < w + SIDE; c++) {
    const cell = tile(c,r), x = (c+.5)*TILE, y = (r+.5)*TILE;
    const add = (kind: Mark['kind'], dx = 0, dy = 0, bank = 0, wide = false) => {
      marks.push({kind, x: x+dx, y: y+dy, seed: rand(), bank, wide});
    };
    if (cell === '~') {
      if (zone.water === 'mist') {
        if ((c+r*2)%4 === 0 || (tile(c-1,r) !== '~' && r%2 === 0)) add('mist',rand()*20-10,rand()*22-11);
        continue;
      }
      // 限制筆觸長度。棧橋入口有外伸木樁，西側石滬和東側水獺也要留白。
      if (zone.id === 'three-lamps-harbor') {
        if (r === 19 && ((c >= 4 && c <= 7) || c === 13)) continue;
        const edge = tile(c,r-1) !== '~' || tile(c,r+1) !== '~';
        const wide = tile(c-1,r) === '~' && tile(c+1,r) === '~' && !(r === 19 && [3,8,12,14].includes(c));
        if (edge || rand()<.54) add('sea', (rand()-.5)*(wide ? 37 : 3), (rand()-.5)*(edge ? 5 : 14),
          edge ? 1 : 0, wide);
        continue;
      }
      if (zone.water === 'sea') {
        const bank = tile(c,r-1) !== '~' ? -1 : tile(c,r+1) !== '~' ? 1 : 0;
        const dx = tile(c-1,r) === '~' && tile(c+1,r) === '~' ? 14 : 3;
        if (bank || rand() < .46) add('sea',(rand()*2-1)*dx,(rand()-.5)*(bank ? 6 : 19),bank);
      } else if (zone.id === 'millstone') {
        for (let i = 0; i < 2; i++) add('stream',0,(tile(c,r-1) === '~' ? -5 : 6) + i*15 - 7 + rand()*8 - 4,
          tile(c-1,r) === 'B' ? 1 : tile(c+1,r) === 'B' ? -1 : 0);
      } else add('pool', rand()*8-4, rand()*11-2);
    } else if (cell === '.' && r < h && c >= 0 && c < w && !occupied.has(c+','+r)) {
      if (zone.ground === 'snow') {
        if (rand() < .23) add('snow');
      } else if (rand() < .16) add('grass',rand()*22 - 11,rand()*16+3);
    }
  }
  return marks;
}

export class ShoreMotion {
  private marks: Mark[];
  private brush: Brushes;
  private reflections?: Reflections;
  constructor(private scene: Phaser.Scene, zone: Zone) {
    if (routeWater(zone)) this.reflections = new Reflections(zone);
    this.marks = shore(zone);
    this.brush = new Brushes(scene, !!this.reflections);
  }

  update(dt: number, px: number, py: number, restored: boolean, halt = false) {
    const b = this.brush, t = b.begin(dt, halt);
    if (t === undefined) return;
    const v = this.scene.cameras.main.worldView;
    this.reflections?.draw(b,t,px,py,restored,v);
    for (const {kind,x,y,seed,bank,wide} of this.marks) {
      const margin = kind === 'mist' ? 118 : 54;
      if (x < v.left-margin || x > v.right+margin || y < v.top-margin || y > v.bottom+margin) continue;
      const phase = seed*2*PI;
      if (kind === 'grass') {
        const gust = sin(2.2*t + x/78 - y/219);
        b.put('reed',x,y,20+seed*13,13+seed*13,.86,-.11+.14*gust+.046*sin(t*5+phase));
      } else if (kind === 'mist') {
        b.put('mist',x+25*sin(.49*t+phase),y+14*sin(.33*t+phase),176,119,.36+.18*sin(.73*t+phase));
      } else if (kind === 'snow') {
        const p = (t*.28 + seed)%1;
        b.put('mist',x+25-50*p,y-4*sin(PI*p),78,13,.66*sin(PI*p),.04);
      } else if (kind === 'stream') {
        // 石磨鎮向東流，兩岸蘆葦及橋頭各留一段空隙。
        const p = (t*(.39+seed*.11)+seed)%1;
        const shift = bank ? 6*bank + 6*(p-.5) : 48*p-24;
        const width = bank ? 23 : 24+35*seed;
        b.put(seed < .46 ? 'streak' : 'ripple',x+shift,y+1.6*sin(phase+t),width,6+6*seed,.76*sin(PI*p),.04*sin(phase));
      } else if (kind === 'pool') {
        const p = (t*.39+seed)%1;
        b.put('ring',x,y,7+p*28,3+p*10,.48*sin(PI*p));
      } else {
        // 浪從南方入灣，沿岸分段接近，再順斜坡回退。留出北岸土壁和防波堤。
        const wave = sin(t*2.1-x/65+y/58);
        if (this.reflections) {
          // 湧浪從南側入港，在防波堤和木樁旁碎開。窄處收短，避免穿過棧橋。
          const edge = !!bank;
          const p = (t*.39+y/146+sin(x/58)*.15+seed*.18)%1;
          const width = wide ? 32+45*seed : 13+10*seed;
          const foam = edge || seed < .23;
          b.put(foam ? 'crest' : 'ripple',x+(wide ? 4 : 1)*wave,
            y+5-10*p,width,foam ? 7+6*seed : 8,
            (edge ? .73 : .51)*sin(PI*p),.07*sin(phase+t));
          continue;
        }
        const pulse = (t*.49+seed)%1;
        const breaking = seed < (bank ? .72 : .32);
        b.put(breaking ? 'crest' : 'streak',x,y+4+wave*5+bank*2,
          19+16*sin(phase+1)**2,breaking ? 8+seed*8 : 6,
          (.05+.57*sin(PI*pulse))*(bank ? 1 : .73),.09*sin(phase+t));
      }
    }
    b.end();
  }
}
