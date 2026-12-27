import { expect, test } from 'bun:test';
import { boroughs } from '../assets/maps/boroughs/index.ts';
import { setback } from '../assets/maps/station-fit/verge.ts';
import { SCALE as S, paceOf, type Pt } from '../src/engine/realm.ts';
import { TownPaths } from '../src/engine/walls.ts';
import { realm } from '../src/ui/realm.ts';

const r = realm();
function town(name: string) {
  const [a, b] = r.stops.find(s => s.name === name)!.at;
  const at = { x: a*S, y: b*S }, { width, height, dx } = boroughs[name] ?? { width: 362, height: 362*2/3, dx: -6 };
  const [x, y] = setback(r, at.x, at.y, width, height, false);
  const paths = new TownPaths(r);
  paths.add({ x, y, at, width, height }, dx);
  return { paths, x, y, width, height, dx, at: [a, b] as Pt };
}

test('石磨鎮二樓的舊座標移到門外，原路口和門前都能停，屋後不隔牆互動', () => {
  const { paths, x, y, dx, height, at } = town('石磨鎮');
  const p = paths.restore([x/S, (y-106)/S]);
  expect(p).toEqual([(x+dx)/S, (y+24)/S]);
  expect(paths.restore(at)).toBe(at);
  expect(paths.approach(at, ...p)).toBeLessThan(3.6);
  expect(paths.approach(at, x/S, (y-height-40)/S)).toBe(Infinity);
  const guide = { x, y: y-8 };
  paths.constrain(guide);
  expect(guide.y).toBeGreaterThan(y);
});

test('手動直推能繞屋到門，放手、反推和經過屋旁不接管', () => {
  const { paths, x, y, width, height, at } = town('石磨鎮');
  const inward = { x: -1, y: 0 };
  const start = { x: (x+width/2+38)/S, y: (y-height*.4)/S };
  expect(paths.assist(start.x, start.y, { x: 0, y: 1 })).toBeNull();
  for (const input of [{ x: 0, y: 0 }, { x: 1, y: 0 }]) {
    expect(paths.assist(start.x,start.y,inward)).toBeTruthy();
    expect(paths.assist(start.x,start.y,input)).toBeNull();
  }
  for (const first of [start, { x: x/S, y: (y-height-29)/S }]) {
    paths.release();
    const stick = first === start ? inward : { x: 0, y: 1 };
    let p = first;
    for (let i=0; i<600; i++) {
      const d = paths.assist(p.x, p.y, stick)!;
      expect(d).toBeTruthy();
      if (!d.x && !d.y) break;
      p = paths.step(p.x, p.y, d.x*3/S, d.y*3/S);
      const pos: Pt = [p.x, p.y];
      expect(paths.restore(pos)).toBe(pos);
    }
    expect(paths.approach(at,p.x,p.y)).toBeLessThan(3.6);
    expect(paths.assist(p.x,p.y,stick)).toEqual({ x: 0, y: 0 });
  }
});

test('從屋側按沿路走，繞過石磨鎮和玻璃匠村，走得到路口也不踩水', () => {
  for (const name of ['石磨鎮','玻璃匠村']) {
    const { paths, x, y, width, height, at } = town(name);
    const start: Pt = [(x+width/2+40)/S, (y-height*.4)/S];
    const route = r.route(start,at).filter((_,i) => i%2 === 0);
    const way = paths.join(start, [...route, at]);
    expect(way.at(-1)).toEqual(at);
    let p = { x:start[0], y:start[1] }, steps = 0;
    for (const [i, q] of way.entries()) {
      while (true) {
        const d = Math.hypot(q[0]-p.x,q[1]-p.y);
        if (d < (i<paths.turns ? .18 : .55)) break;
        expect(++steps).toBeLessThan(1200);
        p = paths.step(p.x,p.y,.06*(q[0]-p.x)/d,.06*(q[1]-p.y)/d);
        expect(paceOf(r.ground(p.x,p.y))).toBeGreaterThan(0);
        const pos: Pt = [p.x,p.y];
        expect(paths.restore(pos)).toBe(pos);
      }
    }
  }
});

test('主路和支路不進入聚落建築的投影', () => {
  const nav = new TownPaths(r);
  for (const s of r.stops) {
    if (!r.isLand(...s.at) || !(boroughs[s.name] || s.name === '石磨鎮')) continue;
    const h = town(s.name);
    nav.add({ ...h, at: { x: h.at[0]*S, y: h.at[1]*S } },h.dx);
  }
  for (const line of [...r.roads.lines,...r.trails.lines]) for (const p of line) expect(nav.restore(p)).toBe(p);
});
