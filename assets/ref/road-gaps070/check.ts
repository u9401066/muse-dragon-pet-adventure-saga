import { proposed } from './plan.ts';
/** 雙向複核。依 KingdomScene.walkTo / steer 的選點和轉彎半徑走，忽略讀取、等候及點選時間。 */
import { strict as assert } from 'node:assert';
import { SCALE, STROLL, type Pt } from '../../../src/engine/realm.ts';
import { START } from '../../../src/ui/flow.ts';
import { realm } from '../../../src/ui/realm.ts';
import { routes, all, need } from './audit.ts';

const r = realm();
const d = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function replay(i: number, reverse: boolean, fps: number, trial = false, early = false) {
  r.retreat(early ? 0 : 3);
  const line = r.roads.lines[i]!;
  const src = reverse ? line.at(-1)! : line[0]!,
    to = reverse ? line[0]! : line.at(-1)!;
  let p: Pt = d(src, r.k.center.at) < 0.1 ? START : src;
  const path = r.route(p, to).filter((_, n) => n % 2 === 0);
  assert(path.length);
  path.push(to);
  const trace = [p];
  let j = 0;
  const v = STROLL / SCALE / fps;
  while (j < path.length) {
    const dest = path[j]!,
      dist = d(p, dest);
    if (dist < 0.55) {
      j++;
      continue;
    }
    const q = r.step(...p, ((dest[0] - p[0]) * v) / dist, ((dest[1] - p[1]) * v) / dist);
    p = [q.x, q.y];
    trace.push(p);
    assert(trace.length < 600 * fps, '未走到 ' + to);
  }
  const route = routes[i]!;
  const candidates = [
    ...route.events.filter((e) => ['地點', '小站'].includes(e.kind) && (!early || e.name !== '梨坡關')),
    ...(trial ? proposed.filter((p) => p.road === i).map((p) => ({ ...p, name: p.theme, kind: '候選' })) : []),
  ];
  const hits = candidates
    .map((e) => {
      // 每隔約 140 ms 掃描一次。到達半徑的第一刻記錄。
      const step = Math.ceil(fps * 0.14);
      for (let n = 0; n < trace.length; n += step)
        if (d(trace[n]!, e.at) < e.reach) return { t: n / fps, name: e.name };
      throw new Error('未進入互動範圍 ' + e.name);
    })
    .sort((a, b) => a.t - b.t);
  return hits.slice(1).map((b, k) => ({ i, from: hits[k]!.name, to: b.name, sec: b.t - hits[k]!.t }));
}
if (import.meta.main) {
  for (const fps of [30, 60])
    for (const reverse of [false, true]) {
      const gaps = routes.flatMap((_, i) => replay(i, reverse, fps));
      const after = routes.flatMap((_, i) => replay(i, reverse, fps, true));
      const early = replay(3, reverse, fps, true, true);
      assert([...after, ...early].every((g) => g.sec <= 30));
      const short = after.filter((g) => g.sec < 15 - 1e-6);
      assert(short.every((g) => gaps.some((x) => x.from === g.from && x.to === g.to && x.sec < 15)));
      assert.equal(after.length, gaps.length + proposed.length);
      console.log(
        '試排',
        after.length,
        Math.max(...after.map((g) => g.sec)),
        after.filter((g) => g.sec > 30),
      );
      console.log({
        fps,
        reverse,
        段數: gaps.length,
        超過30: gaps.filter((x) => x.sec > 30).length,
        補點: gaps.reduce((s, x) => s + need(x.sec), 0),
        最長: Math.max(...gaps.map((x) => x.sec)),
      });
      for (const x of gaps) {
        const e = all.帶路可點.find(
          (e) => x.i === e.road && e.from === (reverse ? x.to : x.from) && e.to === (reverse ? x.from : x.to),
        )!;
        assert(e, x.from + ' ' + x.to);
        if (need(x.sec) !== e.n || Math.abs(x.sec - e.sec) > 2)
          console.log(x.from, x.to, x.sec.toFixed(2), e.sec.toFixed(2));
      }
    }
}
