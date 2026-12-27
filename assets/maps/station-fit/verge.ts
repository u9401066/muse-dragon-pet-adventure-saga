import type { Lines, Pt, Realm } from '../../../src/engine/realm.ts';

const S = 48;
// 長路的折線有數千小段。每 32 段共用外框，初次進場只建一次，查詢時依原順序略過整段遠路。
type Run = {
  points: readonly Pt[]; first: number; end: number;
  left: number; right: number; top: number; bottom: number;
};
const networks = new WeakMap<Lines, Run[]>();
function runs(network: Lines) {
  const saved = networks.get(network);
  if (saved) return saved;
  const list: Run[] = [];
  for (const points of network.lines) {
    for (let first = 1; first < points.length; first += 32) {
      const end = Math.min(points.length, first + 32);
      let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
      for (let i = first - 1; i < end; i++) {
        const p = points[i]!;
        left = Math.min(left, p[0]); right = Math.max(right, p[0]);
        top = Math.min(top, p[1]); bottom = Math.max(bottom, p[1]);
      }
      list.push({ points, first, end, left: left * S, right: right * S, top: top * S, bottom: bottom * S });
    }
  }
  networks.set(network, list);
  return list;
}

type Point = [number, number];
/** 房屋錨點 (0.5, 0.97)。只在建物初次出現時計算，復訪沿用同一世界的位置。 */
const settled = new WeakMap<Realm, Map<string, Point>>();

export function setback(realm: Realm, x: number, y: number, w: number, h: number, sea: boolean): Point {
  const key = [x, y, w, h, sea].join('/');
  let cache = settled.get(realm);
  if (!cache) settled.set(realm, cache = new Map());
  const hit = cache.get(key);
  if (hit) return hit;
  const radius = Math.max(520, w + 90, h + 90);
  const lines: { x: number; y: number; dx: number; dy: number; rx: number; ry: number; cross: number }[] = [];
  // 道路半寬另留 12 像素給路肩。屋頂、牆和門前都在投影盒內。
  for (const [network, pad] of [[realm.roads, 52], [realm.trails, 36]] as const) {
    const a = w / 2 + pad, b = h / 2 + pad;
    // 多留一像素吸收浮點邊界，精判仍沿用各小段的原始座標。
    const reachX = radius + a + 1, reachY = radius + b + h + 1;
    for (const run of runs(network)) {
      if (run.left > x + reachX || run.right < x - reachX || run.top > y + reachY || run.bottom < y - reachY) continue;
      const pts = run.points;
      for (let i = run.first; i < run.end; ++i) {
        const start = pts[i - 1]!, end = pts[i]!;
        const dx = (end[0] - start[0]) * S / 2, sx = start[0] * S + dx - x;
        if (Math.abs(sx) > radius + a + Math.abs(dx)) continue;
        const dy = (end[1] - start[1]) * S / 2, sy = start[1] * S + dy - y;
        if (Math.abs(sy) > radius + b + Math.abs(dy) + h) continue;
        lines.push({ x: sx, y: sy, dx, dy, rx: a + Math.abs(dx), ry: b + Math.abs(dy), cross: a * Math.abs(dy) + b * Math.abs(dx) });
      }
    }
  }
  // 分離軸：矩形兩軸和線段法線。連斜穿一角的支線都必須避開。
  function blocked(u: number, v: number): boolean {
    for (const line of lines) {
      const a = line.x - u, b = line.y - v;
      if (Math.abs(a) <= line.rx && Math.abs(b) <= line.ry && Math.abs(a * line.dy - b * line.dx) <= line.cross) return true;
    }
    return false;
  }
  let best = Infinity, result: Point = [x, y - 84];
  for (let r = 16; r <= radius && r < best; r += 16) {
    for (let u = -r; u <= r; u += 16) for (let v = -r; v <= r; v += Math.abs(u) === r ? 16 : 2 * r) {
      if ((Math.abs(u) < w / 2 + 60 && v > -68 && v < h + 60) || blocked(u, v - .47 * h)) continue;
      const px = x + u, py = y + v;
      // 優先讓玩家看到門前，避免畫面只剩一角屋頂。
      const cost = Math.hypot(u, v) + Math.abs(v + 84) * .18 + Math.max(0, v) * .38 + Math.max(0, Math.abs(u) - w * .5 - 80) * 3;
      if (cost >= best) continue;
      const dry = (d: number) => realm.dryLand((px + d) / S, py / S, .35);
      let penalty = 0;
      if (!sea) {
        if (!dry(0)) continue;
        if (!dry(-w * .5) || !dry(w * .5)) penalty = 500;
      }
      if (cost + penalty < best) { best = cost + penalty; result = [px, py]; }
    }
  }
  cache.set(key, result);
  return result;
}
