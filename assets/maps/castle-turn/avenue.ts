import type { Pt } from '../../../src/engine/realm.ts';

/**
 * 城門在廣場北緣。以兩條三次曲線分別繞東西兩角，不讓路面切入牆腳。
 * 在風化曲線生成之後接回原線，保留遠端路點、岔路、驛站與地區腳程。
 */
export function aroundGate(line: Pt[], center: Pt, id: string): Pt[] {
  if (!['silver-ridge', 'windcut', 'whisperwood'].includes(id)) return line;
  const [x, y] = center, side = id === 'whisperwood' ? -1 : 1;
  const k = line.findIndex(([a, b]) => Math.hypot(a - x, b - y) >= 19);
  if (k < 1 || !line[k + 1]) return line;
  const out: Pt[] = [center];
  const local = (u: number, v: number): Pt => [x + u * side, y + v];
  const curve = (b: Pt, c: Pt, d: Pt, n: number) => {
    const a = out.at(-1)!;
    for (let j = 1; j <= n; j++) {
      const t = j / n, u = 1 - t;
      const at = (i: 0 | 1) => u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i];
      out.push([at(0), at(1)]);
    }
  };
  const north = id === 'silver-ridge', bend = north ? 0.45 : -0.21;
  curve(local(2, 0), local(4.6, bend), local(6.5, bend), 8);
  const end = line[k]!, after = line[k + 1]!;
  const tail: Pt = [end[0] + (end[0] - after[0]) * 2, end[1] + (end[1] - after[1]) * 2];
  curve(local(north ? 15 : 10.9, bend), tail, end, 19);
  return out.concat(line.slice(k + 1));
}
