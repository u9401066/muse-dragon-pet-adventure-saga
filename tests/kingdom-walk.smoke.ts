import { expect, test } from 'bun:test';
import { spans } from '../src/engine/bridges.ts';
import { Boarding } from '../src/engine/ferry.ts';
import { leftRoute, leftStick, ontoDeck, walk } from '../src/engine/kingdom-walk.ts';
import { Lines, paceOf, SCALE as S, type Pt, type Realm } from '../src/engine/realm.ts';
import { TownPaths } from '../src/engine/walls.ts';
import { realm } from '../src/ui/realm.ts';

const STEP = 3 / S;

test('橋頭、白霧都由同一個入口擋下；橋名喚回來就走得過去，兩個方向都一樣', () => {
  const r = realm().retreat(4), walls = new TownPaths(r);
  for (const b of spans(r)) for (const dir of [-1, 1]) {
    const cross = (open: boolean) => {
      const p = { x: b.x - dir * b.c * (b.span / 2 + 20), y: b.y - dir * b.s * (b.span / 2 + 20) }, names: string[] = [];
      for (let i = 0; i < 900; i++) {
        const next = walk(r, walls, p, dir * b.c * STEP, dir * b.s * STEP, () => open);
        if (next.barred) { expect(next).toEqual({ x: p.x / S, y: p.y / S, barred: true }); return { barred: true, names }; }
        if (next.entered) names.push(next.entered.gate.id);
        p.x = next.x * S; p.y = next.y * S;
        if (((p.x - b.x) * b.c + (p.y - b.y) * b.s) * dir > b.span / 2 + 4) return { barred: false, names };
      }
      return { barred: null, names };
    };
    expect(cross(false), b.gate.id).toEqual({ barred: true, names: [] });
    expect(cross(true), b.gate.id).toEqual({ barred: false, names: [b.gate.id] });
  }
  // 第一章的白霧：從大道一路往北走，停下來的地方仍站得住，再走一步就是霧
  const early = realm().retreat(0), start = early.stops.find((s) => paceOf(early.ground(...s.at)))!.at;
  const p = { x: start[0] * S, y: start[1] * S };
  for (let i = 0; i < 40000; i++) { const n = walk(early, walls, p, 0, -STEP, () => true); if (n.y * S === p.y && n.x * S === p.x) break; p.x = n.x * S; p.y = n.y * S; }
  expect(paceOf(early.ground(p.x / S, p.y / S))).toBeGreaterThan(0);
  r.retreat(0);
});

test('讀檔站在橋邊的人靠回橋面；世界暫停時不問船', () => {
  const r = realm().retreat(4), walls = new TownPaths(r), b = spans(r)[0]!, p = { x: b.x - b.s * 60, y: b.y + b.c * 60 };
  ontoDeck(r, p);
  expect(Math.abs((p.y - b.y) * b.c - (p.x - b.x) * b.s)).toBeLessThan(30);
  const hints: string[] = [], still = walk(r, walls, p, 0, 0, () => true, { boarding: new Boarding((t) => hints.push(t)), pushing: false });
  expect(still.offer).toBeUndefined();
  expect(still).toEqual({ x: p.x / S, y: p.y / S, barred: false });
  r.retreat(0);
});

test('沿路走朝行進方向靠左，折返換邊，急轉彎和目的地留在原處', () => {
  const r = laneMap(), walls = new TownPaths(r);
  const path: Pt[] = [[1,0],[2,0],[3,0],[4,0],[4,1],[4,2]];
  const front = leftRoute(r, walls, path), back = leftRoute(r, walls, path.slice().reverse()).reverse();
  expect(front[1]![1]).toBeLessThan(0);
  expect(back[1]![1]).toBeGreaterThan(0);
  expect(front[4]![0]).toBeGreaterThan(4);
  expect(back[4]![0]).toBeLessThan(4);
  for (const i of [0,3,5]) expect(front[i]).toEqual(path[i]!);
  expect(leftRoute(r, walls, path, 2)[2]).toEqual(path[2]!);
  expect(path[1]).toEqual([2,0]);
});

test('搖桿只在順路時輕帶，不搶方向，停步、過橋、窄徑和航線都不偏移', () => {
  const r = laneMap(), walls = new TownPaths(r);
  const right = {x:1,y:0}, stop = {x:0,y:0}, cross = {x:0,y:1};
  const assisted = leftStick(r,walls,1,0,right);
  expect(assisted.y).toBeLessThan(0);
  expect(Math.hypot(assisted.x, assisted.y)).toBeCloseTo(1);
  expect(leftStick(r,walls,1,0,stop)).toBe(stop);
  expect(leftStick(r,walls,1,0,cross)).toBe(cross);
  expect(leftStick(r,walls,1,1,right)).toBe(right);
  const sea = laneMap('b');
  expect(leftStick(sea,new TownPaths(sea),1,0,right)).toBe(right);
  const path: Pt[] = [[1,0],[2,0],[3,0]];
  Object.assign(r,{trails:new Lines([path])});
  expect(leftRoute(r,walls,path)).toEqual(path);
  const real = realm().retreat(4), realWalls = new TownPaths(real);
  try {
    for (const b of spans(real)) {
      const along = {x:b.c,y:b.s};
      expect(leftStick(real,realWalls,b.x/S,b.y/S,along)).toBe(along);
    }
  } finally { real.retreat(0); }
});

function laneMap(kind='='): Realm {
  const r=Object.create(realm()) as Realm;
  return Object.assign(r,{roads:new Lines([[[0,0],[4,0],[4,4]]]),trails:new Lines([]),laid:undefined,
    bridges:[],ground:()=>kind});
}
