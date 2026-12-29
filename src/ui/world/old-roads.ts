/** 封住的舊路、攔路的繩子，和長滿草的路。只有照資料鋪過路網（kingdom-laid.json）才會用到 */
import { ROPE } from '../../engine/laid.ts';
import { HALF, Lines, SCALE as S, sample, type Realm } from '../../engine/realm.ts';

type Paint = CanvasRenderingContext2D;
const { hypot, PI } = Math;
const grown = new WeakMap<Realm, Lines>();
/** 腳下這截路長滿了草，不畫路邊的碎石 */
export function grownOver(r: Realm, x: number, y: number): boolean {
  let known = grown.get(r);
  if (!known) grown.set(r, known = new Lines(r.roads.lines.flatMap((l, i) => (r.bare[i] ?? []).map(([a, b]) => l.slice(a, b + 1)))));
  return !!known.near(x, y, 1);
}

/** 舊路：泥土淡淡的，一截有、一截沒有，草從兩邊長進來 */
export function paintOldRoads(g: Paint, r: Realm, X: number, Y: number, tile: number, soil: string | CanvasPattern): void {
  for (const { pts } of r.old) {
    let gone = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!, b = pts[i]!, long = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(long / 0.5);
      for (let j = 0; j < n; j++) {
        const t = j / n, x = (a[0] + (b[0] - a[0]) * t) * S, y = (a[1] + (b[1] - a[1]) * t) * S, k = Math.round((gone + long * t) * 2);
        if (x < X - 60 || y < Y - 60 || x > X + tile + 60 || y > Y + tile + 60 || sample(k >> 2, i, 71) < 0.24) continue;
        const angle = Math.atan2(b[1] - a[1], b[0] - a[0]), wide = HALF.road * S * (0.5 + sample(k, i, 72) * 0.3);
        g.save(); g.translate(x, y); g.rotate(angle); g.globalAlpha = 0.34; g.fillStyle = soil;
        g.beginPath(); g.ellipse(0, 0, S * 0.52, wide, 0, 0, PI * 2); g.fill();
        // 兩道淺淺的車輪印
        g.globalAlpha = 0.24; g.fillStyle = '#5b4226';
        for (const side of [-1, 1]) g.fillRect(-S * 0.28, side * wide * 0.52 - 2, S * 0.5, 4);
        g.restore();
      }
      gone += long;
    }
  }
}

/** 涵洞：路底下過小溪，兩邊路肩各壓一塊石板 */
export function paintCulverts(g: Paint, r: Realm, X: number, Y: number, tile: number): void {
  for (const { at, angle } of r.laid?.culverts ?? []) {
    const x = at[0] * S, y = at[1] * S;
    if (x < X - 140 || y < Y - 140 || x > X + tile + 140 || y > Y + tile + 140 || !r.roads.near(...at, 1)) continue;
    g.save(); g.translate(x, y); g.rotate(angle);
    for (const side of [-1, 1]) {
      const v = side * HALF.road * S;
      g.fillStyle = '#2b1d1155'; g.fillRect(-S * 0.62, v - 7, S * 1.24, 17);
      g.fillStyle = '#8d8574'; g.fillRect(-S * 0.6, v - 8, S * 1.2, 13);
      g.fillStyle = '#b9b09a'; g.fillRect(-S * 0.6, v - 8, S * 1.2, 4);
      g.fillStyle = '#5f594d'; for (const u of [-0.2, 0.2]) g.fillRect(S * u - 1, v - 8, 2, 13);
    }
    g.restore();
  }
}

/** 兩根木樁拉一條紅繩。正式的圖還沒畫，先用筆畫代替 */
export function paintBarriers(g: Paint, r: Realm, X: number, Y: number, tile: number): void {
  for (const { at, angle } of r.barriers) {
    const x = at[0] * S, y = at[1] * S;
    if (x < X - 140 || y < Y - 140 || x > X + tile + 140 || y > Y + tile + 140) continue;
    const dx = -Math.sin(angle) * ROPE.half * S, dy = Math.cos(angle) * ROPE.half * S, ends = [[x - dx, y - dy], [x, y], [x + dx, y + dy]] as const;
    g.save(); g.lineCap = 'round';
    for (const [u, v] of ends) {
      g.fillStyle = '#2b1d1152'; g.beginPath(); g.ellipse(u + 6, v, 15, 5, 0, 0, PI * 2); g.fill();
      g.strokeStyle = '#3d2716'; g.lineWidth = 12; g.beginPath(); g.moveTo(u, v); g.lineTo(u, v - 48); g.stroke();
      g.strokeStyle = '#8a623a'; g.lineWidth = 7; g.stroke();
    }
    for (const [lift, sag] of [[40, 12], [22, 9]] as const) for (const [k, ink, w] of [[2, '#4c100b', 7], [0, '#b3302a', 4.5]] as const) {
      g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); g.moveTo(ends[0][0], ends[0][1] - lift + k);
      for (const i of [1, 2] as const) { const [p, q] = [ends[i - 1]!, ends[i]!]; g.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - lift + sag * 2 + k, q[0], q[1] - lift + k); }
      g.stroke();
    }
    g.restore();
  }
}
