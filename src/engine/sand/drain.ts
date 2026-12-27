/** 看著沙面就能知道的事：水會往哪一格去、哪裡會積水、等高線在哪裡 */
import { H, N, W } from './tray.ts';

export interface Drain {
  /** 積滿以後的水面高度；比沙高的地方就是會積水的窪地 */ full: Float32Array;
  /** 水會流到哪一格；-1 是流出盤尾 */ to: Int32Array;
  /** 有幾格的雨會經過這裡（連自己） */ gather: Float32Array;
}
const around = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const;

/** 從盤尾的開口往上找：每一格最低要漫到多高才流得出去，再順著最陡的方向數雨 */
export function drain(z: Float32Array): Drain {
  const full = Float32Array.from(z), to = new Int32Array(N).fill(-1), seen = new Uint8Array(N), heap = new Int32Array(N);
  let size = 0;
  const push = (i: number): void => {
    let c = size++;
    while (c) { const up = (c - 1) >> 1; if (full[heap[up]!]! <= full[i]!) break; heap[c] = heap[up]!; c = up; }
    heap[c] = i;
  };
  const pop = (): number => {
    const first = heap[0]!, last = heap[--size]!;
    for (let p = 0; ;) {
      let c = 2 * p + 1;
      if (c < size) { if (c + 1 < size && full[heap[c + 1]!]! < full[heap[c]!]!) c++; if (full[heap[c]!]! < full[last]!) { heap[p] = heap[c]!; p = c; continue; } }
      heap[p] = last; return first;
    }
  };
  const next = (i: number, f: (j: number, far: number) => void): void => {
    const x = i % W, y = (i / W) | 0;
    for (const [a, b] of around) { const u = x + a, v = y + b; if (u >= 0 && v >= 0 && u < W && v < H) f(v * W + u, a && b ? Math.SQRT2 : 1); }
  };
  for (let i = N - W; i < N; i++) { seen[i] = 1; push(i); }
  const order: number[] = [];
  while (size) {
    const i = pop();
    order.push(i);
    next(i, (j) => { if (seen[j]) return; seen[j] = 1; to[j] = i; full[j] = Math.max(full[j]!, full[i]! + 1e-4); push(j); });
  }
  for (let i = 0; i < N - W; i++) { let best = 0; next(i, (j, far) => { const s = (full[i]! - full[j]!) / far; if (s > best) { best = s; to[i] = j; } }); }
  // 低的先找到，所以倒著走就是從高到低
  const gather = new Float32Array(N).fill(1);
  for (let k = N; k--;) { const i = order[k]!; if (to[i]! >= 0) gather[to[i]!]! += gather[i]!; }
  return { full, to, gather };
}

export interface Lake { /** 哪幾格 */ cells: number[]; /** 裝得下幾毫升 */ room: number; /** 現在有幾毫升 */ holds: number }
/** 會積水的窪地，大的排前面 */
export function lakes(z: Float32Array, h: Float32Array, { full }: Drain): Lake[] {
  const seen = new Uint8Array(N), list: Lake[] = [], deep = (i: number) => full[i]! - z[i]! > .05;
  for (let s = 0; s < N; s++) {
    if (seen[s] || !deep(s)) continue;
    const cells = [s]; let room = 0, holds = 0; seen[s] = 1;
    for (let k = 0; k < cells.length; k++) {
      const i = cells[k]!, x = i % W, y = (i / W) | 0;
      room += full[i]! - z[i]!; holds += h[i]!;
      for (const [a, b] of around) { const u = x + a, v = y + b, j = v * W + u; if (u >= 0 && v >= 0 && u < W && v < H && !seen[j] && deep(j)) { seen[j] = 1; cells.push(j); } }
    }
    list.push({ cells, room, holds });
  }
  return list.sort((a, b) => b.room - a.room);
}

/** 等高線：每 gap 公分一條，回傳線段 [x0, y0, x1, y1, …]，座標是格子中心 */
export function contours(z: Float32Array, gap: number, only: (n: number) => boolean = () => true): number[] {
  const out: number[] = [];
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const p = y * W + x, a = z[p]!, b = z[p + 1]!, c = z[p + W + 1]!, d = z[p + W]!, hi = Math.max(a, b, c, d);
    for (let n = Math.floor(Math.min(a, b, c, d) / gap) + 1; n * gap <= hi; n++) {
      if (!only(n)) continue;
      const v = n * gap;
      if ((a < v) !== (b < v)) out.push(x + (v - a) / (b - a), y);
      if ((b < v) !== (c < v)) out.push(x + 1, y + (v - b) / (c - b));
      if ((d < v) !== (c < v)) out.push(x + (v - d) / (c - d), y + 1);
      if ((a < v) !== (d < v)) out.push(x, y + (v - a) / (d - a));
    }
  }
  return out;
}
