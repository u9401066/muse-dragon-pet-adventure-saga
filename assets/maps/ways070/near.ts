type Point = readonly [number, number];
type Marker = { at: Point; reach?: number | undefined; view?: { at: Point } };

/** 在路上或靠近圖的腳點都能點。路邊支線與新見聞同時在身邊時，讓最近的那一處先開口。 */
export function nearestMark<T extends Marker>(marks: readonly T[], x: number, y: number, fork?: Point): T | undefined {
  let hit: T | undefined, best = Infinity;
  const limit = fork ? (fork[0] - x) ** 2 + (fork[1] - y) ** 2 : Infinity;
  for (const m of marks) {
    const dx = m.at[0] - x, dy = m.at[1] - y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) continue;
    const path = dx * dx + dy * dy;
    let d = path < (m.reach ?? 1.5) ** 2 ? path : Infinity;
    if (m.reach && m.view) {
      const a = m.view.at, foot = (a[0] - x) ** 2 + (a[1] - y) ** 2;
      if (foot < 1.5 ** 2) d = Math.min(d, foot);
      if (d >= limit) continue;
    }
    if (d < best) { best = d; hit = m; }
  }
  return hit;
}
