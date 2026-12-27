import { SCALE, type Lines } from '../../../src/engine/realm.ts';

type Span = { first: number; end: number; line: number; rest: number; n: number; left: number; right: number; top: number; bottom: number };
const intervals = new WeakMap<Lines, Map<number, Span[]>>();

/** 每 32 段記下沿路的取樣進度和範圍，後續圖塊跳過整段遠處的河道或道路。
 * 延續原有的加減順序，直接累計全長再取餘數會讓兩側圖塊的砂礫錯位。 */
export function spans(lines: Lines, gap: number) {
  let cache = intervals.get(lines);
  if (!cache) intervals.set(lines, cache = new Map());
  const old = cache.get(gap);
  if (old) return old;
  const out: Span[] = [];
  lines.lines.forEach((points, line) => {
    let rest = 0, n = 0;
    for (let first = 1; first < points.length; first += 32) {
      const end = Math.min(points.length, first + 32);
      const block = { first, end, line, rest, n, left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
      for (let i = first; i < end; i++) {
        const a = points[i - 1]!, b = points[i]!, x = a[0] * SCALE, y = a[1] * SCALE;
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) * SCALE;
        block.left = Math.min(block.left, x - len); block.right = Math.max(block.right, x + len);
        block.top = Math.min(block.top, y - len); block.bottom = Math.max(block.bottom, y + len);
        for (; rest < len; rest += gap) n++;
        rest -= len;
      }
      out.push(block);
    }
  });
  cache.set(gap, out);
  return out;
}
