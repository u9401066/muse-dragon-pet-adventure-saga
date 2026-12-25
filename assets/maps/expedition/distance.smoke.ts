/** 舊圖走路時間估算與新圖的路線驗收。另加 SHOW_ROADS=1 即可印出比較表。 */
import { expect, test } from 'bun:test';
import kingdom from '../../../src/content/maps/kingdom.json';
import terrain from '../../../src/content/maps/kingdom-terrain.json';
import { paceAt } from '../../../src/engine/map.ts';
import { branches, HEIGHT, roadY, SPEED, WIDTH } from './route.ts';

type Stop = { name: string; at: number[] };
type Cost = { id: number; seconds: number };
// 舊版 KingdomScene，無靴子加成。每格再分割，格心計速；兩端各補上站點到格心的距離。
const legacySpeed = 74 / 2.2, step = terrain.cell / 2;
const cols = kingdom.size[0]! / step, rows = kingdom.size[1]! / step;
const xOf = (i: number) => (i % cols + .5) * step;
const yOf = (i: number) => (Math.floor(i / cols) + .5) * step;
const index = (s: Stop) => Math.floor(s.at[1]! / step) * cols + Math.floor(s.at[0]! / step);
const offset = (s: Stop, i: number) => Math.hypot(xOf(i) - s.at[0]!, yOf(i) - s.at[1]!);
const cost = Float64Array.from({length: cols * rows}, (_, i) => {
  const pace = paceAt(terrain, xOf(i), yOf(i));
  return pace ? 1 / (legacySpeed * pace) : Infinity;
});

/** Dijkstra，八方向移動。斜走時兩個鄰邊都必須可通行，禁止從山崖角落穿過。 */
function timesFrom(origin: Stop) {
  const best = new Float64Array(cost.length).fill(Infinity);
  const queue: Cost[] = [];
  function visit(id: number, seconds: number) {
    if (!(seconds < best[id]!)) return;
    best[id] = seconds;
    let i = queue.length;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (queue[up]!.seconds <= seconds) break;
      queue[i] = queue[up]!; i = up;
    }
    queue[i] = {id, seconds};
  }
  const start = index(origin);
  visit(start, offset(origin, start) * cost[start]!);
  while (queue.length) {
    const {id, seconds} = queue[0]!, last = queue.pop()!;
    if (queue.length) {
      let i = 0;
      while (2*i + 1 < queue.length) {
        let child = 2*i + 1;
        if (child+1 < queue.length && queue[child+1]!.seconds < queue[child]!.seconds) child++;
        if (last.seconds <= queue[child]!.seconds) break;
        queue[i] = queue[child]!; i = child;
      }
      queue[i] = last;
    }
    if (seconds > best[id]!) continue;
    for (let dy=-1; dy<=1; dy++) for (let dx=-1; dx<=1; dx++) {
      if ((!dx && !dy) || id%cols+dx < 0 || id%cols+dx >= cols) continue;
      const next = id + dx + dy*cols;
      if (!Number.isFinite(cost[next])) continue;
      if (dx && dy && (!Number.isFinite(cost[id+dx]) || !Number.isFinite(cost[id+dy*cols]))) continue;
      const length = step * (dx && dy ? Math.SQRT2 : 1);
      visit(next, seconds + length * (cost[id]! + cost[next]!) / 2);
    }
  }
  return (destination: Stop, approach = false) => {
    const target = index(destination);
    if (!approach) return best[target]! + offset(destination, target) * cost[target]!;
    let prompt = Infinity;
    for (let i=0;i<best.length;i++) {
      if (best[i]! < prompt && offset(destination, i) < 34) prompt = best[i]!;
    }
    return prompt;
  };
}

const log = (...values: number[]) => values.map(v => v.toFixed(2)).join(' ｜ ');
const verbose = process.env.SHOW_ROADS === '1';
test('舊圖的長明城、各站、五塔相通。比較直奔塔樓與逐站造訪的步行時間', () => {
  const home = timesFrom(kingdom.center);
  for (const region of kingdom.regions) {
    const tower = region.stops.at(-1)!;
    expect(tower.name).toBe(region.tower);
    const first = timesFrom(region.stops[0]!);
    const legs = region.stops.map((stop,i) => (i===0 ? home : i===1 ? first : timesFrom(region.stops[i-1]!))(stop));
    const total = legs.reduce((a,b)=>a+b,0);
    const direct = home(tower), prompt = home(tower,true);
    expect(legs.every(v=>v>0 && Number.isFinite(v))).toBe(true);
    expect(prompt).toBeLessThan(direct);
    expect(direct).toBeLessThanOrEqual(total);
    expect(first(tower)).toBeLessThanOrEqual(total - legs[0]! + .001);
    if (verbose) console.log(region.name,log(direct,prompt,first(tower),...legs,total));
  }
});

for (const [r,region] of kingdom.regions.entries()) {
  test(`${region.name}的主路約五分鐘，十條支線可來回`, () => {
    expect(kingdom.regions).toHaveLength(5);
    expect(WIDTH / SPEED).toBeCloseTo(300, 3);
    const ends = branches(r);
    expect(ends).toHaveLength(10);
    let arc = 0, last = roadY(r,0), slope = 0, margin = Math.min(last,HEIGHT-last);
    for (let x=1;x<=WIDTH;x++) {
      const y = roadY(r,x), dy = y-last;
      margin = Math.min(margin,y,HEIGHT-y);
      slope = Math.max(slope,Math.abs(dy));
      arc += Math.hypot(1,dy); last = y;
    }
    expect(margin).toBeGreaterThanOrEqual(100);
    expect(slope).toBeLessThan(.65);
    expect(arc / SPEED).toBeGreaterThanOrEqual(300);
    expect(arc / SPEED).toBeLessThanOrEqual(315);
    let extra = 0, prior = 0;
    for (const end of ends) {
      expect(end.x-prior).toBeGreaterThan(500);
      expect(Math.min(end.y, HEIGHT-end.y)).toBeGreaterThan(80);
      const detour = Math.abs(end.y - roadY(r,end.x));
      expect(detour/SPEED).toBeGreaterThan(3);
      expect(detour/SPEED).toBeLessThan(6);
      extra += 2*detour; prior = end.x;
    }
    expect(WIDTH-prior).toBeGreaterThan(500);
    if (verbose) console.log(region.name,log(arc,arc/SPEED,extra/SPEED,(WIDTH+extra)/SPEED,(arc+extra)/SPEED));
  });
}
