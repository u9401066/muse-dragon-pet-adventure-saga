import { afterAll, beforeAll, expect, test } from 'bun:test';
import { spans } from '../../../src/engine/bridges.ts';
import { SCALE as S, type Pt } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { giants } from '../../../src/ui/world/exploration.ts';
import { TILE } from '../../../src/ui/world/land.ts';
import { relicsOf, sitesOf, walkOf } from '../../map/road051/observations.ts';
import { reaches } from '../../map/span080/sheet.ts';
import { inspect } from '../../ref/resolution083/wild/survey.ts';
import { preview } from '../../ref/span080/preview.ts';
import { treeClearance } from './access.ts';
import { blockedByFootprints, footprint, type Footprint } from './footprint.ts';

let survey: ReturnType<typeof inspect>, mist: number;
beforeAll(() => { mist = realm().mistStep; survey = inspect(); });
afterAll(() => { realm().retreat(mist); });

const tree = (x: number, y: number) => ({ x, y, w: 126, h: 174 });
const at = ([x, y]: Pt) => tree(x*S, y*S);

test('勘地清冊的立圖、城門引道、離島與故事支線都保留落腳點', () => {
  const { world, fixtures, marks, plan } = survey;
  const free = (p: ReturnType<typeof tree>) => !treeClearance(p, fixtures, world, marks);
  for (const f of fixtures) expect(free(tree(f.x, f.y)), f.key).toBeTrue();
  for (const [gate, dx] of plan.walls) {
    for (const t of [0, .25, .5, .75, 1]) {
      const x = gate.at.x*(1-t) + (gate.x + dx)*t, y = gate.at.y*(1-t) + (gate.y + 24)*t;
      expect(free(tree(x,y)), '門前 ' + [x,y]).toBeTrue();
    }
  }
  for (const p of world.stations) if (p.isle) expect(free(at(p.isle)), p.id).toBeTrue();
  expect(world.spots.length).toBeGreaterThan(0);
  for (const p of world.spots) {
    expect(free(at(p.at))).toBeTrue();
    expect(free(at(p.mouth))).toBeTrue();
  }
  for (const road of [...world.roads.lines, ...world.trails.lines]) {
    if (road.length) expect(free(at(road[Math.floor(road.length/2)]!))).toBeTrue();
  }
});

test('見聞、痕跡、自然觀察與巨木林徑的兩端和中間都能走', () => {
  const { world, marks } = survey;
  function clear(a: Pt, b: Pt) {
    for (const t of [0, .25, .5, .75, 1]) {
      const g = at([a[0]*(1-t) + b[0]*t, a[1]*(1-t) + b[1]*t]);
      expect(treeClearance(g, [], world, marks), [g.x,g.y].join('/')).toBeFalse();
    }
  }
  for (const m of marks) clear(m.at, m.view?.at ?? m.roadside ?? m.at);
  for (const s of [...sitesOf(world), ...walkOf(world).stops]) clear(s.at, s.mark);
  for (const s of relicsOf(world)) clear(s.stop, s.at);
  for (const s of giants) clear(s.start, s.root);
  // 用原本能設阻擋的野地隔離測試，確定通道由互動點保留。
  const g = at([510,709]);
  expect(treeClearance(g, [], world)).toBeTrue();
  expect(treeClearance(g, [], world, [{id:'trace',at:[507,706],roadside:[513,712]}])).toBeFalse();
  expect(treeClearance(g, [], world, [{id:'view',at:[507,709],reach:3.6}])).toBeFalse();
  expect(treeClearance(g, [{x:g.x, y:g.y+50, key:'resident', url:'', resident:true}], world)).toBeFalse();
  expect(treeClearance({...g, w:0}, [], world)).toBeFalse();
});

test('舊橋的兩側欄杆、橋頭和試接路網的橋、渡口、涵洞都淨空', () => {
  const { world } = survey;
  expect(spans(world).length).toBeGreaterThan(0);
  for (const b of spans(world)) for (const t of [-1,0,1]) for (const d of [-68,0,68]) {
    const p = tree(b.x+b.c*t*b.span/2-b.s*d, b.y+b.s*t*b.span/2+b.c*d);
    expect(treeClearance(p, [], world), b.gate.id).toBeFalse();
  }
  const next = preview();
  for (const b of reaches) for (const t of [-1,0,1]) {
    const x = S*b.at[0] + Math.cos(b.angle)*t*b.beam/2;
    const y = S*b.at[1] + Math.sin(b.angle)*t*b.beam/2;
    expect(treeClearance(tree(x,y), [], next), b.id).toBeFalse();
  }
});

test('以實際樹位檢查碰撞，保留足夠的林內樹幹，互動引道不被截斷', () => {
  const { world, fixtures, marks, plan } = survey;
  const tiles = new Set<string>();
  for (const m of marks) {
    const [x,y] = m.view?.at ?? m.at;
    tiles.add(Math.floor(x*S/TILE) + '/' + Math.floor(y*S/TILE));
  }
  const feet: Footprint[] = [];
  let total = 0;
  for (const tile of tiles) {
    for (const g of plan.sow(tile, fixtures)) {
      const body = footprint(g);
      if (!body) continue;
      total++;
      if (!treeClearance(g, fixtures, world, marks)) continue;
      feet.push(body);
      expect(world.verge(g.x/S, g.y/S)*S - body.rx).toBeGreaterThanOrEqual(.12*S);
    }
  }
  expect(total).toBeGreaterThan(0);
  expect(feet.length).toBeGreaterThan(total/2);
  for (const m of marks) {
    const [x,y] = m.view?.at ?? m.roadside ?? m.at;
    expect(blockedByFootprints(feet, m.at[0]*S, m.at[1]*S, x*S, y*S), m.id).toBeFalse();
  }
  if (process.env.AUDIT_TREE_ACCESS) console.log({tiles:tiles.size,total,allowed:feet.length,marks:marks.length});
});
