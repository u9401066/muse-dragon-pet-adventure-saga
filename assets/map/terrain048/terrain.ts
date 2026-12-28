import type { Zone } from '../../../src/content/schema.ts';
import { groundAt, TILE as T, type Ground } from '../../../src/engine/map.ts';
import type { Tile } from '../../../src/ui/world/ground.ts';

type Paint = CanvasRenderingContext2D;
type Has = (c: number, r: number) => boolean;

/** 一張地圖建地板時只查一次各格的地貌。外面多查一圈，街道才能跨過畫面邊界。 */
export function surface(zone: Zone, rows: number) {
  const cols = zone.rows[0]!.length, stride = cols + 2;
  const cells: Ground[] = [], kinds = new Set<Ground>();
  for (let r = -1; r <= rows; r++) for (let c = -1; c <= cols; c++) {
    const kind = groundAt(zone, c, r);
    cells.push(kind);
    kinds.add(kind);
  }
  const is = (...allowed: Ground[]): Has => (c, r) => allowed.includes(cells[(r+1)*stride+c+1]!);
  return { is, kinds };
}

export function texture(g: Paint, tile: Tile, stretch = 1, depth = 1) {
  const p = g.createPattern(tile.img, 'repeat')!;
  p.setTransform(new DOMMatrix().scale(stretch/tile.unit, depth/tile.unit));
  return p;
}

/** 相鄰格共用一條邊。沿外輪廓削圓角，改變石板、泥路、河床的破邊程度。 */
function outline(cols: number, rows: number, has: Has, grow: number, ragged: number, lift: number) {
  const path = new Path2D();
  let seed = 373;
  const rnd = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const edge = (x: number, y: number, dx: number, dy: number, rough: boolean) => {
    if (rough) {
      const steps = Math.ceil(Math.abs(dx+dy)/2.8);
      const bend = (rnd()-.5)*ragged;
      for (let n=1; n<steps; n++) {
        const t=n/steps, d=(rnd()-.5)*ragged*.58 + 4*t*(1-t)*bend;
        path.lineTo(x+t*dx+(dy ? d : 0), y+t*dy+(dx ? d : 0));
      }
    }
    path.lineTo(x+dx, y+dy);
  };
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
    if (!has(c,r)) {
      // 彎道內側也磨出弧度。只有三格相連時才延伸，對角的兩條巷子仍分開。
      for (let side=0; side<4; side++) {
        const a = side===0 || side===3 ? -1 : 1, b = side<2 ? -1 : 1;
        if (!has(c+a,r) || !has(c,r+b) || !has(c+a,r+b)) continue;
        const x=(c+.5+a*.5)*T, y=(r+.5+b*.5)*T+lift;
        const d=13+grow+rnd()*5, z=grow-2;
        path.moveTo(x,y);
        if (a===b) path.lineTo(x-a*d,y); else path.lineTo(x,y-b*d);
        path.quadraticCurveTo(x-a*z,y-b*z,a===b?x:x-a*d,a===b?y-b*d:y);
        path.closePath();
      }
      continue;
    }
    const n=!has(c,r-1), s=!has(c,r+1), w=!has(c-1,r), e=!has(c+1,r);
    const x=c*T, y=r*T+lift;
    if (!n && !s && !w && !e) { path.rect(x,y,T,T); continue; }
    const a=x-(w?grow:0), b=x+T+(e?grow:0), u=y-(n?grow:0), v=y+T+(s?grow:0);
    const arc = () => 11+rnd()*9;
    const nw = n&&w ? arc() : 0, ne = n&&e ? arc() : 0;
    const se = s&&e ? arc() : 0, sw = s&&w ? arc() : 0;
    path.moveTo(a+nw,u);
    edge(a+nw,u,b-a-ne-nw,0,n);
    if (ne) path.quadraticCurveTo(b,u,b,u+ne);
    edge(b,u+ne,0,v-u-ne-se,e);
    if (se) path.quadraticCurveTo(b,v,b-se,v);
    edge(b-se,v,a-b+se+sw,0,s);
    if (sw) path.quadraticCurveTo(a,v,a,v-sw);
    edge(a,v-sw,0,u-v+sw+nw,w);
    if (nw) path.quadraticCurveTo(a,u,a+nw,u);
    path.closePath();
  }
  return path;
}

/** 原圖直接沿輪廓填進地板。只有柔邊陰影需要縮圖，畫完立刻歸還。 */
export function cover(g: Paint, cols: number, rows: number, has: Has, style: string | CanvasPattern,
  grow: number, ragged: number, rim: string, blur: number, lift = 0) {
  const shape = outline(cols, rows, has, grow, ragged, lift);
  if (blur) {
    const soft = document.createElement('canvas');
    soft.width = Math.ceil(cols*T/blur);
    soft.height = Math.ceil(rows*T/blur);
    const brush = soft.getContext('2d')!;
    brush.scale(1/blur,1/blur);
    brush.fillStyle = rim;
    brush.fill(shape);
    g.drawImage(soft,0,0,soft.width*blur,soft.height*blur);
    soft.width = 0;
  }
  g.fillStyle = style;
  g.fill(shape);
}

/** 石階迎光、背光面，林下泥路的潮溼溝緣。避開相接的道路與門檻。 */
export function vergeLight(g: Paint, zone: Zone, is: (...kinds: Ground[]) => Has) {
  const green = is('grass'), stone = is('flag','cobble'), dirt = is('dirt');
  const snow = zone.ground === 'snow';
  // 雪地上的石階邊用淡藍的影子，黑影會變成一圈黑帶
  const dirtShade = snow ? '#49342672' : '#48362168';
  const edge = (x: number,y: number,dx: number,dy: number,cut: boolean) => {
    const dark = dx+dy>0, angle = dx ? dx*Math.PI/2 : dy>0 ? Math.PI : 0;
    g.save(); g.translate(x,y); g.rotate(angle);
    g.scale(T*.77,cut?9:12);
    const band=g.createRadialGradient(0,0,0,0,0,1);
    band.addColorStop(0,cut ? (dark ? (snow ? '#5a6d9073' : '#342517ce') : '#fff4c49c') : dirtShade);
    band.addColorStop(.4,cut && dark ? (snow ? '#5a6d9038' : '#2d201872') : '#48362121');
    band.addColorStop(1,'#48362100');
    g.fillStyle=band; g.fillRect(-1,-1,2,2);
    g.restore();
  };
  for (let r=0; r<zone.rows.length; r++) for (let c=0; c<zone.rows[r]!.length; c++) {
    const cut=stone(c,r);
    if (!cut && !dirt(c,r)) continue;
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]] as const) {
      if (!green(c+dx,r+dy) || zone.rows[r+dy]?.[c+dx]==='H') continue;
      edge((c+.5+dx/2)*T,(r+.5+dy/2)*T,dx,dy,cut);
    }
  }
}
