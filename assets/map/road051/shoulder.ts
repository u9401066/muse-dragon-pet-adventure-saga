import { HALF, SCALE, sample, type Realm } from '../../../src/engine/realm.ts';
import type { Look } from '../../../src/ui/world/land-art.ts';
import { trailMargins, turnSpace } from './tread.ts';
import { vergePlants, type SamplePoint, type Verge } from './verge.ts';

type Brush = CanvasRenderingContext2D;
type Wash = (x: number, y: number, w: number, h: number, color: string, alpha: number) => void;
type Point = { x: number; y: number };
type Row = SamplePoint & { edges: readonly [Edge, Edge]; wheel: number };
type Edge = Point & { rise: number };
const sides = [-1, 1] as const;
const half = HALF.road * SCALE;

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
  const steps: Row[] = [], rim = new Path2D(), tracks = [new Path2D(), new Path2D()];
  const paths: SamplePoint[] = [], wear=turnSpace(realm.roads);
  function trail(x: number, y: number, n: number, angle: number) {
    paths.push({x,y,n,nx:-Math.sin(angle),ny:Math.cos(angle)});
  }
  let previous: Row | undefined;
  function collect(x: number, y: number, n: number, angle: number) {
    const step = { x, y, n, nx: -Math.sin(angle), ny: Math.cos(angle) };
    const p: Row = { ...step, edges: [edge(step, -1), edge(step, 1)], wheel: 9 * drift(n, 0, 17, 111) - 4.5 };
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
      const amount=wear(x,y);
      for (let i = 0; i < 2; i++) {
        const side = sides[i]!, track = tracks[i]!;
        const rut = (q: Row) => side * (14 + drift(q.n, side, 12, 77) * 4) + q.wheel;
        const u = rut(previous), v = rut(p);
        if (facing>.94 && (side===-1?forward(a,b):forward(d,c)) && amount*drift(n, side, 8, 111) > .3) {
          track.moveTo(previous.x + previous.nx * u, previous.y + previous.ny * u);
          track.lineTo(x + p.nx * v, y + p.ny * v);
        }
      }
    }
    previous = p;
  }
  function lay() {
    trailMargins(g,paths,soil);
    if (!steps.length) return;
    g.save();
    for (const [dx, dy, color] of [[6, 7, '#37270f25'], [3, 3, '#38270e30'], [-1, -2, '#f6df973b']] as const) {
      g.save(); g.translate(dx, dy); g.fillStyle = color; g.fill(rim); g.restore();
    }
    g.globalAlpha = .88; g.fillStyle = soil; g.fill(rim);
    g.fillStyle = '#8f622c38'; g.fill(rim); g.restore();
  }
  function dress() {
    if (!steps.length) return;
    g.save();
    for (const path of tracks) {
      for (const [width, ink] of [[11, '#91572a13'], [4, '#7143201c'], [1.4, '#5e3d2119']] as const) {
        g.lineWidth = width; g.strokeStyle = ink; g.stroke(path);
      }
    }
    for (const p of steps) for (const side of sides) {
      const { x, y, n, nx, ny } = p, t = (k: number) => sample(n, side, k);
      const bank = p.edges[side === -1 ? 0 : 1];
      const u = bank.x, v = bank.y, l = look(u, v, .5);
      if (realm.verge(u / SCALE, v / SCALE, 1) < .01) continue;
      const light = side * (nx * .65 + ny);
      const tuft = drift(n, side, 9, 531);
      wash(u, v, 12 + bank.rise * 17, 9 + t(3) * 10, light > 0 ? l.edge : l.dust, (.14 + .28 * bank.rise) * (.48 + .52 * tuft));
      if (t(7) < .6) wash(u - nx * side * 10, v - ny * side * 10, 16, 11, l.road, .42);
      // 車道內只留砂礫與磨損痕，較大的石塊和草叢留在道路淨空範圍外。
      const radius = half * t(41), a = x + nx * side * radius, b = y + ny * side * radius;
      g.fillStyle = l.edge + '40'; g.fillRect(a, b, .9 + t(8) * 3, 1);
      g.fillStyle = l.dust + '63'; g.fillRect(a, b - 1, .7 + t(8) * 2, .8);
      if (tuft < .25 || !realm.dryLand(u / SCALE, v / SCALE, .4)) continue;
      for (let i = 0; i < 1 + 4 * t(99) * tuft; ++i) {
        const off = t(100 + i) * 16 - 5, slip = t(110 + i) * 14 - 7;
        const px = u + off * nx * side - slip * ny, py = v + off * ny * side + slip * nx;
        const r = .8 + t(120 + i) ** 2 * 3.7;
        g.beginPath(); g.ellipse(px, py, r, r * .62, .25, 0, Math.PI * 2);
        g.fillStyle = l.edge + '95'; g.fill();
        g.fillStyle = l.dust + '88'; g.fillRect(px - r * .75, py - r * .55, r, .8);
      }
    }
    g.restore();
  }
  type Stamp = (key: string, x: number, y: number, w: number, h: number, flip: boolean) => void;
  function grow(view: Verge & { stamp: Stamp }) {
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
