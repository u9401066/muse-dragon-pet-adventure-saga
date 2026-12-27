/** 王國大道走路節奏。只做離線量測，不載入遊戲。從專案根目錄以 Bun 執行。 */
import { strict as assert } from 'node:assert';
import { paceOf, SCALE, STROLL, type Pt } from '../../../src/engine/realm.ts';
import { CAP } from '../../../src/engine/gear.ts';
import { kingdom, FAR, places } from '../../../src/ui/content.ts';
import { realm, roadTraces, taleAt, waysides } from '../../../src/ui/realm.ts';

const r = realm().retreat(3);
const names = [
  ...kingdom.regions.map((x) => x.name),
  '玻璃匠村支路',
  '騎士校場支路',
  '三燈港沿岸',
  '梨坡關至灰渡',
];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const round = (t: number) => +t.toFixed(2);
const point = (a: Pt, b: Pt, f: number): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
type Kind = '地點' | '小站' | '觀察牌' | '岔路' | '痕跡';
interface Mark {
  name: string;
  at: Pt;
  kind: Kind;
  reach: number;
}
const marks: Mark[] = [
  ...[...places, ...FAR].map(({ name, at }): Mark => ({ name, at, kind: '地點', reach: 3.6 })),
  ...r.stations.map(({ name, at }): Mark => ({ name, at, kind: '小站', reach: 3.6 })),
  ...waysides.map(({ name, at }): Mark => ({ name, at, kind: '觀察牌', reach: 1.5 })),
  ...r.spots.map((s): Mark => ({ name: taleAt(s)!.title, at: s.mouth, kind: '岔路', reach: 1.1 })),
  ...roadTraces.map(({ name, at }): Mark => ({ name, at, kind: '痕跡', reach: 1.5 })),
];
interface Tick {
  at: Pt;
  t: number;
  water: boolean;
}
function trace(line: readonly Pt[], step: number) {
  const ticks: Tick[] = [{ at: line[0]!, t: 0, water: r.ground(...line[0]!) === 'b' }];
  let t = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!,
      b = line[i]!,
      d = dist(a, b),
      n = Math.ceil(d / step);
    for (let j = 1; j <= n; j++) {
      const g = r.ground(...point(a, b, (j - 0.5) / n)),
        pace = paceOf(g);
      assert(pace > 0, '道路中斷 ' + a);
      t += ((d / n) * SCALE) / (STROLL * pace);
      ticks.push({ at: point(a, b, j / n), t, water: g === 'b' });
    }
  }
  return ticks;
}
function nearest(ticks: Tick[], at: Pt) {
  let d = Infinity,
    idx = 0;
  for (let i = 0; i < ticks.length; i++) {
    const p = ticks[i]!.at;
    if (Math.abs(p[0] - at[0]) > d || Math.abs(p[1] - at[1]) > d) continue;
    const e = dist(at, p);
    if (e < d) {
      d = e;
      idx = i;
    }
  }
  return { t: ticks[idx]!.t, d, idx };
}
export const routes = r.roads.lines.map((line, i) => {
  const ticks = trace(line, 0.08);
  const events = marks
    .map((m) => ({ ...m, ...nearest(ticks, m.at) }))
    .filter((m) => m.d < m.reach)
    .sort((a, b) => a.t - b.t);
  assert(events[0]!.t < 2 && ticks.at(-1)!.t - events.at(-1)!.t < 2, names[i] + ' 缺端點');
  return { name: names[i]!, ticks, events, seconds: ticks.at(-1)!.t };
});
assert.equal(names.length, routes.length);
const modes = {
  含岔路提醒: ['地點', '小站', '岔路'],
  帶路可點: ['地點', '小站'],
  手動直走: ['地點', '小站', '觀察牌'],
  探索含岔路: ['地點', '小站', '岔路', '觀察牌'],
  手動含所有痕跡: ['地點', '小站', '觀察牌', '痕跡'],
} satisfies Record<string, Kind[]>;
type Mode = keyof typeof modes;
export const need = (sec: number, limit = 30) => Math.max(0, Math.ceil(sec / limit) - 1);
export function audit(mode: Mode, boost = 0) {
  const use: readonly Kind[] = modes[mode];
  return routes.flatMap(({ name, ticks, events }, road) => {
    const seq = events.filter((e) => use.includes(e.kind));
    return seq.slice(1).map((b, i) => {
      const a = seq[i]!,
        sec = (b.t - a.t) / (1 + boost),
        n = need(sec);
      const span = ticks.slice(a.idx, b.idx + 1);
      const picks = Array.from({ length: n }, (_, j) => {
        const aim = a.t + ((j + 1) * (b.t - a.t)) / (n + 1);
        const p = span.find((k) => k.t >= aim)!;
        return { at: p.at.map(round), water: p.water, after: round((aim - a.t) / (1 + boost)) };
      });
      return {
        road,
        name,
        start: a.t,
        end: b.t,
        from: a.name,
        to: b.name,
        fromType: a.kind,
        toType: b.kind,
        sec,
        n,
        picks,
        blank: Math.max(
          0,
          ((span
            .slice()
            .reverse()
            .find((k) => dist(b.at, k.at) >= b.reach)?.t ?? a.t) -
            (span.find((k) => dist(a.at, k.at) >= a.reach)?.t ?? b.t)) /
            (1 + boost),
        ),
      };
    });
  });
}
type Gaps = ReturnType<typeof audit>;
export const sum = (g: Gaps) => ({
  間隔: g.length,
  未滿15: g.filter((e) => e.sec < 15).length,
  符合: g.filter((e) => e.sec >= 15 && e.sec <= 30).length,
  超過30: g.filter((e) => e.n).length,
  超過60: g.filter((e) => e.sec > 60).length,
  最長秒: round(Math.max(...g.map((e) => e.sec))),
  離開範圍超30: g.filter((e) => e.blank > 30).length,
  補至30: g.reduce((s, e) => s + e.n, 0),
  補至28: g.reduce((s, e) => s + need(e.sec, 28), 0),
});
export const all = Object.fromEntries((Object.keys(modes) as Mode[]).map((mode) => [mode, audit(mode)])) as Record<
  Mode,
  Gaps
>;
const report = Object.entries(all).map(([mode, g]) => ({ 模式: mode, ...sum(g) }));
if (import.meta.main) {
  console.table(report);
  console.table(
    routes.map(({ name, seconds }, i) => ({
      name,
      秒: round(seconds),
      ...sum(all.帶路可點.filter((e) => e.road === i)),
      手動補: sum(all.手動直走.filter((e) => e.road === i)).補至30,
      探索補: sum(all.探索含岔路.filter((e) => e.road === i)).補至30,
    })),
  );
  console.log('加速上限', CAP.pace, sum(audit('帶路可點', CAP.pace)));
  for (const [i, route] of routes.entries())
    console.log(
      route.name,
      route.events
        .filter((e) => e.kind !== '痕跡')
        .map((e) => e.name + ' ' + Math.round(e.t))
        .join('／'),
    );
  console.table(
    all.帶路可點
      .filter((e) => e.n)
      .sort((a, b) => b.sec - a.sec)
      .map((e) => ({ 路: e.name, 起: e.from, 迄: e.to, 秒: round(e.sec), 補: e.n })),
  );
  const trail = r.trails.lines.map((l) => trace(l, 0.08).at(-1)!.t);
  console.log(
    '岔路',
    trail.length,
    Math.min(...trail),
    Math.max(...trail),
    '全長',
    routes.reduce((s, e) => s + e.seconds, 0),
  );
}
