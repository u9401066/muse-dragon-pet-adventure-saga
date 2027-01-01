import { roadVisits } from '../../../src/content/road-visits.ts';
import { PER_METER } from '../scale.ts';
import { HALF, SCALE, sample, type Realm } from '../../../src/engine/realm.ts';
import type { Look } from '../../../src/ui/world/land-art.ts';
import { trailMargins, turnSpace } from './tread.ts';
import { wornEarth, type Rut } from './worn-earth.ts';
import { vergePlants, type SamplePoint, type Verge } from './verge.ts';

type Brush = CanvasRenderingContext2D;
type Wash = (x: number, y: number, w: number, h: number, color: string, alpha: number) => void;
type Point = { x: number; y: number };
type Row = Rut & { edges: readonly [Edge, Edge] };
type Edge = Point & { rise: number };
const sides = [-1, 1] as const;
const half = HALF.road * SCALE;
// 近景沿用人物立牌的尺。車軸兩輪心相距 1.2 公尺，整車跟著路彎偏移。
// 王國一格 48 像素所代表的 250 公尺旅距只用來定位，不能拿來量車寬。
const axle = PER_METER * 1.2;

// 一次製成可平鋪的細砂。大塊壓實的土、碎土和細礫共用世界座標，換磚不移位。
let grit: CanvasPattern | undefined;
function gravel(g: Brush) {
  if (grit) return grit;
  const size = 192, bed = document.createElement('canvas');
  bed.width = bed.height = size;
  const pen = bed.getContext('2d')!, image = pen.createImageData(size, size);
  const grains = new Float32Array(size * size);
  for (const gap of [16, 6, 2]) {
    const at = (a: number, b: number) => sample(a % size, b % size, gap) - .5;
    for (let y = 0; y < size; y += gap) for (let x = 0; x < size; x += gap) {
      const a = at(x,y), b = at(x+gap,y), c = at(x,y+gap), d = at(x+gap,y+gap);
      for (let j = 0; j < gap; j++) {
        const left = a + (c-a) * j/gap, right = b + (d-b) * j/gap;
        for (let i = 0; i < gap; i++) {
          const k = (y+j) * size + x+i;
          grains[k] = grains[k]! + (left + (right-left) * i/gap) * 62;
        }
      }
    }
  }
  for (let i = 0; i < grains.length; i++) {
    const v = grains[i]! + (sample(i % size, Math.floor(i / size), 1) - .5) * 90;
    image.data[i * 4] = v < 0 ? 72 : 255;
    image.data[i * 4 + 1] = v < 0 ? 38 : 233;
    image.data[i * 4 + 2] = v < 0 ? 24 : 195;
    image.data[i * 4 + 3] = Math.abs(v);
  }
  pen.putImageData(image, 0, 0);
  return grit = g.createPattern(bed, 'repeat')!;
}

// 每種筆觸只畫一次，沿著土坡一叢叢落下，避免把碎石排成等距的圓點。
let shale: HTMLCanvasElement | undefined;
function stones() {
  if (shale) return shale;
  const c = document.createElement('canvas');
  c.width = 4 * 80; c.height = 48;
  const g = c.getContext('2d')!;
  g.scale(2, 2);
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i < 86; i++) {
      const t = (n: number) => sample(i, k, n);
      const x = 20 + k * 40 + (t(1) + t(2) - 1) * 18, y = 12 + (t(3) + t(4) - 1) * 10;
      const r = .4 + t(5) ** 4 * (i < 84 ? 1.45 : 3.55);
      g.fillStyle = i < 84 ? '#5130187a' : '#2a2019ad';
      g.beginPath(); g.ellipse(x, y + r * .24, r * 1.17, r * .59, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = i < 84 ? '#f6ce8fa0' : t(6) > .5 ? '#a88866' : '#878072';
      g.beginPath(); g.moveTo(x - r, y); g.lineTo(x - .55*r, y - r*.7);
      g.lineTo(x + .36*r, y - r*.78); g.lineTo(x + r, y); g.lineTo(x, y + r*.26); g.fill();
      if (i >= 84) {
        g.fillStyle = '#ffe9b8bd'; g.fillRect(x - r * .6, y - r * .64, r, .8);
      }
    }
  }
  return shale = c;
}

// n 是從整條路起點量起的採樣編號，圖塊交界和折返時取到相同的坡形。
function drift(n: number, side: number, length: number, seed: number) {
  const a = Math.floor(n / length), t = n / length - a;
  return sample(a, side, seed) * (1 - t) + sample(a + 1, side, seed) * t;
}

export function edge(p: SamplePoint, side: number): Edge {
  const { x, y, n, nx, ny } = p;
  const rise = drift(n, side, 21, 631);
  const spread = 1 + 11 * rise ** 2 + 4 * drift(n, side, 6, 633) + 2 * sample(n, side, 635);
  return { x: x + nx * side * (half + spread), y: y + ny * side * (half + spread), rise };
}

/** 保留原路寬，土坡只往兩側延伸。兩側的缺口、塌土和受光方向各自計算。 */
export function shoulders(g: Brush, realm: Realm, look: (x: number, y: number, t: number) => Look,
  soil: CanvasPattern | string, wash: Wash) {
  const steps: Row[] = [], rim = new Path2D(), tracks = new Path2D(), groove = new Path2D(), lip = new Path2D();
  const paths: SamplePoint[] = [], wear=turnSpace(realm.roads);
  function trail(x: number, y: number, n: number, angle: number) {
    paths.push({x,y,n,nx:-Math.sin(angle),ny:Math.cos(angle)});
  }
  let previous: Row | undefined;
  function collect(x: number, y: number, n: number, angle: number) {
    const step = { x, y, n, nx: -Math.sin(angle), ny: Math.cos(angle) };
    // 沿用同一對輪心。每個里程只量一次轉彎餘裕與兩側偏移，供路線和泥土共用。
    const wheel=9*drift(n,0,17,111)-4.5;
    const p: Row = { ...step, edges: [edge(step, -1), edge(step, 1)], wheel, wear:wear(x,y),
      left:wheel-axle/2, right:wheel+axle/2 };
    steps.push(p);
    // 同方向繞行的四邊形相疊，讓岔路共用一個土面，不在交會處多疊一層暗色。
    if (previous && n === previous.n + 1 && Math.hypot(x - previous.x, y - previous.y) < 13) {
      const [a, d] = previous.edges, [b, c] = p.edges;
      // 回頭彎的內輪會交叉。路肩只接往前的兩片，極窄處留土路本身的圓頭。
      const facing=p.nx*previous.nx+p.ny*previous.ny;
      const forward=(a:Point,b:Point)=>(b.x-a.x)*(x-previous!.x)+(b.y-a.y)*(y-previous!.y)>0;
      if(facing<.68){previous=p;return}
      if(forward(a,b)){
        rim.moveTo(a.x,a.y);rim.lineTo(b.x,b.y);rim.lineTo(x,y);rim.lineTo(previous.x,previous.y);rim.closePath();
      }
      if(forward(d,c)){
        rim.moveTo(previous.x,previous.y);rim.lineTo(x,y);rim.lineTo(c.x,c.y);rim.lineTo(d.x,d.y);rim.closePath();
      }
      const amount=p.wear;
      for (let i = 0; i < 2; i++) {
        const side = sides[i]!;
        const u = side<0?previous.left:previous.right, v = side<0?p.left:p.right;
        if (facing <= .94 || !(side===-1?forward(a,b):forward(d,c))) continue;
        const depth = amount * (.25 + .75 * drift(n, side, 8, 111));
        const mark = (line: Path2D, shift: number) => {
          line.moveTo(previous!.x + previous!.nx * (u + shift), previous!.y + previous!.ny * (u + shift));
          line.lineTo(x + p.nx * (v + shift), y + p.ny * (v + shift));
        };
        // 車轍受光面朝左上，同一條路反向鋪設也不會把亮邊換到另一側。
        const light = p.nx*.65+p.ny;
        if (depth > .26) mark(tracks, 0);
        if (depth > .39) mark(groove, -light);
        if (depth > .49) mark(lip, light*1.6);
        if (depth > .84) mark(groove, -light*2.7);
      }
    }
    previous = p;
  }
  function lay() {
    trailMargins(g,paths,soil);
    if (!steps.length) return;
    g.save();
    for (const [dx, dy, color] of [[5, 6, '#37270f17'], [2, 2, '#38270e1a'], [-1, -2, '#f6df9724']] as const) {
      g.save(); g.translate(dx, dy); g.fillStyle = color; g.fill(rim); g.restore();
    }
    g.globalAlpha = .54; g.fillStyle = soil; g.fill(rim);
    g.fillStyle = '#70422963'; g.fill(rim); g.restore();
  }
  function dress() {
    if (!steps.length && !paths.length) return;
    g.save();
    for (const [line, width, ink] of [[tracks, 10, '#995e291c'], [tracks, 4.4, '#75402438'],
      [groove, 1.35, '#48251b60'], [lip, 1.2, '#ffe4a880']] as const) {
      g.lineWidth = width; g.strokeStyle = ink; g.stroke(line);
    }
    g.strokeStyle = gravel(g);
    for (const [rows, width] of [[steps, half], [paths, HALF.trail*SCALE]] as const) {
      if (!rows.length) continue;
      g.beginPath();
      let last: SamplePoint | undefined;
      for (const p of rows) {
        if (last && last.n + 1 === p.n && Math.hypot(last.x-p.x,last.y-p.y) < 13) g.lineTo(p.x, p.y);
        else g.moveTo(p.x, p.y);
        last = p;
      }
      g.lineWidth = width * 2;
      g.stroke();
    }
    for (const p of steps) for (const side of sides) {
      const { x, y, n, nx, ny } = p, t = (k: number) => sample(n, side, k);
      const bank = p.edges[side === -1 ? 0 : 1];
      const u = bank.x, v = bank.y, l = look(u, v, .5);
      if (realm.verge(u / SCALE, v / SCALE, 1) < .01) continue;
      const light = side * (nx * .65 + ny);
      const tuft = drift(n, side, 9, 531);
      wash(u, v, 12 + bank.rise * 17, 9 + t(3) * 10, light > 0 ? l.edge : l.road, (.28 + .4 * bank.rise) * (.48 + .52 * tuft));
      if (t(7) < .7) wash(u - nx * side * 10, v - ny * side * 10, 16, 11, t(8) < .48 ? l.edge : l.road, .36);
      // 車道內只留砂礫與磨損痕，較大的石塊和草叢留在道路淨空範圍外。
      const radius = half * t(41), a = x + nx * side * radius, b = y + ny * side * radius;
      g.fillStyle = l.edge + '40'; g.fillRect(a, b, .9 + t(8) * 3, 1);
      g.fillStyle = l.dust + '63'; g.fillRect(a, b - 1, .7 + t(8) * 2, .8);
      if (tuft < .16 || !realm.dryLand(u / SCALE, v / SCALE, .4)) continue;
      const off = t(100) * 19 - 11, size = .54 + t(104) * .68;
      g.globalAlpha = .35 + .65 * tuft;
      g.drawImage(stones(), Math.floor(t(101) * 4) * 80, 0, 80, 48,
        u + off * nx * side - 20 * size, v + off * ny * side - 12 * size, 40 * size, 24 * size);
      g.globalAlpha = 1;
    }
    g.restore();
  }
  type Stamp = (key: string, x: number, y: number, w: number, h: number, flip: boolean) => void;
  function grow(view: Verge & { stamp: Stamp }) {
    wornEarth(g, realm, view, steps);
    for (const { key, x, y, w, h, flip, frame } of vergePlants(realm, view, steps, paths)) {
      if (frame!==undefined) {
        g.save();
        g.translate(x,y);
        if (flip) g.scale(-1,1);
        g.globalAlpha = .82;
        g.drawImage(view.art[key]!,frame%3*256,Math.floor(frame/3)*128,256,128,-w/2,-h,w,h);
        g.restore();
      } else {
        wash(x+1,y-h*.13,w*.63,h*.29,'#281c0e',.65);
        view.stamp(key,x,y,w,h,flip);
      }
    }
  }
  return { collect, trail, lay, dress, grow };
}

// 馬車曾靠邊停過。兩條舊輪痕拐進矮草，間距正好夾著石片。以地圖上的圖腳定位，
// 只在烘地磚時畫，不改帶路、增設岔路或疊一整張路口插圖。
const wheelStone = roadVisits.find(v=>v.id==='verge-silver-ridge-rut-chip');
export function wheelTrace(g:Brush,X:number,Y:number,tile:number) {
  if(!wheelStone)return;
  const x=wheelStone.art[0]*SCALE,y=wheelStone.art[1]*SCALE;
  if(x<X-140||x>X+tile+65||y<Y-130||y>Y+tile+112)return;
  const dx=(wheelStone.at[0]-wheelStone.art[0])*SCALE,dy=(wheelStone.at[1]-wheelStone.art[1])*SCALE;
  g.save();
  g.translate(x,y);
  g.lineCap='round';
  for (const side of sides) {
    const trail=new Path2D();
    const d=side*axle/2;
    trail.moveTo(dx*.56+d,dy+85);
    trail.bezierCurveTo(dx*.56+d,dy+41,d-12,dy+38,d,-10);
    trail.quadraticCurveTo(d+4,-34,d+25,-59);
    for(const [w,ink,offset] of [[18,'#bb935237',0],[11,'#c59e6b53',0],[5,'#d8ac7388',0],
      [2,'#552d18bb',0],[1,'#f3d19865',2]] as const){
      const fade=g.createLinearGradient(0,-59,0,dy+85);
      fade.addColorStop(0,ink.slice(0,7)+'00');
      fade.addColorStop(.38,ink);fade.addColorStop(.55,ink);fade.addColorStop(1,ink.slice(0,7)+'00');
      g.setLineDash(w<6 ? [9,1.1,2.6,.7,7,1.2,4,.5] : []);
      g.strokeStyle=fade;g.lineWidth=w;g.translate(offset,0);g.stroke(trail);g.translate(-offset,0);
    }
  }
  g.restore();
}
