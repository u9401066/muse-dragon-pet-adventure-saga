/**
 * 一盤沙：48×72 格，一格 1 公分見方。沙高與水深用公分，所以一格深 1 公分的水就是 1 立方公分（1 毫升）。
 * 純規則，不碰畫面；時間由外面一步一步推。算法與簡化見 docs/sand.md。
 */
export const W = 48, H = 72, N = W * H;
/** 沙最高堆到幾公分；一步是幾秒 */
export const TOP = 14, DT = 1 / 120;
/** 推力最多只算這麼深：一步固定 1/120 秒，超過約 7 公分就會愈推愈大，水面變成一格高一格低；取 3，深水的小波紋也平得比較快 */
const PUSH = 3;
const G = 981, ROUGH = 1.2, DRAG = .02, THIN = .002, FAST = 40;

export interface Tray {
  /** 沙高 */ z: Float32Array; /** 水深 */ h: Float32Array;
  /** 往右、往下一格的水流量（每秒立方公分） */ qx: Float32Array; qy: Float32Array;
  /** 限流用的暫存 */ keep: Float32Array;
  /** 從盤尾每一欄流出去多少 */ out: Float64Array; /** 一共放進多少水 */ poured: number;
}
/** 一直冒水的地方：哪一格、每秒幾毫升 */
export type Spring = readonly [cell: number, rate: number];
export type Shape = (x: number, y: number) => number;

export const at = (x: number, y: number): number => y * W + x;
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const total = (a: ArrayLike<number>): number => { let n = 0; for (let i = 0; i < a.length; i++) n += a[i]!; return n; };

export function tray(shape: Shape): Tray {
  const z = new Float32Array(N), f = () => new Float32Array(N);
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) z[p] = clamp(shape(x, y), 0, TOP);
  return { z, h: f(), qx: f(), qy: f(), keep: f(), out: new Float64Array(W), poured: 0 };
}

/** 兩格之間的水：水面高的推向低的，水愈淺摩擦愈大 */
function face(q: number, zp: number, hp: number, zr: number, hr: number): number {
  const e = zp + hp, er = zr + hr, d = (e > er ? e : er) - (zp > zr ? zp : zr);
  if (d <= THIN) return 0;
  q = (q - G * DT * (d > PUSH ? PUSH : d) * (er - e)) / (1 + (DT * (ROUGH + DRAG * Math.abs(q))) / (d * d));
  const most = d * FAST;
  return q > most ? most : q < -most ? -most : q;
}

/** 往前一步（DT 秒）。rain：整盤每秒下幾公分；springs：冒水的地方 */
export function step(t: Tray, rain: number, springs: readonly Spring[]): void {
  const { z, h, qx, qy, keep, out } = t;
  if (rain > 0) { const add = rain * DT; for (let p = 0; p < N; p++) h[p]! += add; t.poured += add * N; }
  for (const [p, rate] of springs) { h[p]! += rate * DT; t.poured += rate * DT; }
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) {
    if (x < W - 1) qx[p] = face(qx[p]!, z[p]!, h[p]!, z[p + 1]!, h[p + 1]!);
    if (y < H - 1) qy[p] = face(qy[p]!, z[p]!, h[p]!, z[p + W]!, h[p + W]!);
  }
  // 一格流出去的，不能比它現有的多，所以水不會變成負的
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) {
    const a = qx[p]!, b = qy[p]!, c = x ? qx[p - 1]! : 0, d = y ? qy[p - W]! : 0;
    const go = ((a > 0 ? a : 0) + (b > 0 ? b : 0) - (c < 0 ? c : 0) - (d < 0 ? d : 0)) * DT;
    keep[p] = go > h[p]! ? h[p]! / go : 1;
  }
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) {
    let q = qx[p]!;
    if (q !== 0) { q *= q > 0 ? keep[p]! : keep[p + 1]!; qx[p] = q; h[p]! -= q * DT; h[p + 1]! += q * DT; }
    q = qy[p]!;
    if (q !== 0) { q *= q > 0 ? keep[p]! : keep[p + W]!; qy[p] = q; h[p]! -= q * DT; h[p + W]! += q * DT; }
    if (h[p]! < 0) h[p] = 0; // 只剩捨入的零頭
  }
  // 盤尾是開口，流到那裡就離開盤子
  for (let x = 0, p = N - W; x < W; x++, p++) { const o = h[p]! * 25 * DT; h[p]! -= o; out[x]! += o; }
}

/** 水流過沙面時帶走一點沙，流得慢的地方就放下。沙只從高的一格搬到低的一格，搬不到一半，所以不會亂跳，總量也不變 */
export function wash(t: Tray): void {
  const { z, h, qx, qy } = t;
  const move = (p: number, r: number, q: number): void => {
    const drop = z[p]! - z[r]!, [from, to] = drop > 0 ? [p, r] : [r, p], fall = Math.abs(drop);
    if (h[from]! < .02) return;
    const carried = (drop > 0) === (q > 0) ? .004 * Math.max(0, Math.abs(q) - 1.5) * fall : 0, slide = fall > 1.4 ? .12 * (fall - 1.4) : 0;
    const m = Math.min(carried + slide, fall * .2);
    if (m > 0) { z[from]! -= m; z[to]! += m; }
  };
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) {
    if (x < W - 1) move(p, p + 1, qx[p]!);
    if (y < H - 1) move(p, p + W, qy[p]!);
  }
}

/** 用圓圓的筆刷推高（amount 是正的）或挖低（負的）。回傳動了幾立方公分的沙 */
export function press(t: Tray, x: number, y: number, r: number, amount: number): number {
  let moved = 0;
  for (let j = Math.max(0, Math.ceil(y - r)); j <= Math.min(H - 1, y + r); j++) for (let i = Math.max(0, Math.ceil(x - r)); i <= Math.min(W - 1, x + r); i++) {
    const far = ((i - x) ** 2 + (j - y) ** 2) / (r * r);
    if (far >= 1) continue;
    const p = at(i, j), was = t.z[p]!;
    t.z[p] = clamp(was + amount * (1 - far), 0, TOP);
    moved += Math.abs(t.z[p]! - was);
  }
  return moved;
}
/** 手指從一點畫到另一點，每半格按一下。power 是整筆劃過去，中間大約會改變幾公分 */
export function stroke(t: Tray, [x0, y0]: readonly [number, number], [x1, y1]: readonly [number, number], r: number, power: number): number {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  let moved = 0;
  for (let i = 1; i <= n; i++) moved += press(t, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r, power / (r * 2.6));
  return moved;
}
