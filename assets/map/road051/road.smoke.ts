import { trampled, turnSpace, pebbleMargin } from './tread.ts';
import { roadSurface } from './surface.ts';
import { curvedLines } from './bends.ts';
import { Lines, type Pt } from '../../../src/engine/realm.ts';
import { roads } from '../../../docs/roads080/routes.json';
import { expect, test } from 'bun:test';
import { HALF, SCALE } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { route } from '../../maps/route-land/route.ts';
import { cluster, nearRoute } from './bank.ts';
import { edge } from './shoulder.ts';

const world = realm();

test('九條大道兩側仍保有原路寬，轉角重繪不改變路肩', () => {
  let count = 0, asymmetry = 0;
  for (const [i, line] of world.roads.lines.entries()) {
    for (const [j, [x,y]] of line.entries()) {
      const next = line[j+1];
      if (!next) continue;
      const a = Math.atan2(next[1] - y, next[0] - x);
      const step = { x: x*SCALE, y: y*SCALE, n: i*7919 + j, nx: -Math.sin(a), ny: Math.cos(a) };
      const widths = [-1, 1].map(side => {
        const point = edge(step, side);
        expect(edge(step, side)).toEqual(point);
        const w = side * ((point.x-step.x)*step.nx + (point.y-step.y)*step.ny);
        expect(w).toBeGreaterThan(HALF.road*SCALE);
        expect(w).toBeLessThanOrEqual(HALF.road*SCALE + 18);
        return w;
      });
      if (Math.abs(widths[0]! - widths[1]!) > 2) asymmetry++;
      count++;
    }
  }
  expect(count).toBeGreaterThan(3000);
  expect(asymmetry).toBeGreaterThan(count * .25);
});

test('石磨鎮與三燈港兩線的草叢留在乾地，跨圖塊的候選位置一致', () => {
  const aspect = () => 1.6;
  let plants = 0;
  for (const line of route(world).lines) for (const [u,v] of line) {
    for (let k = -3; k <= 3; k++) {
      const x = (u+k)*SCALE, y = v*SCALE;
      const plant = cluster(world, x, y, aspect);
      if (!plant) continue;
      plants++;
      const X = Math.floor(x/512) * 512, Y = Math.floor(y/512) * 512;
      expect(nearRoute(world,X,Y,512,116)).toBeTrue();
      expect(cluster(world, x, y, aspect)).toEqual(plant);
      expect(world.dryLand(x/SCALE, y/SCALE, .75)).toBeTrue();
      expect(world.verge(x/SCALE, y/SCALE)*SCALE).toBeGreaterThanOrEqual(16 + Math.hypot(plant.size, plant.size * .8));
    }
  }
  expect(plants).toBeGreaterThan(100);
});

test('兩版實際路網的弧線折返不變，端點與岔口留在原地，彎心沒有離開行走帶',()=>{
  const candidates=roads.filter(r=>r.openKey!=='NEVER'&&r.level!=='水路');
  expect(candidates).toHaveLength(80);
  for(const trail of [true,false]){
    const half=trail?HALF.trail:HALF.road;
    const planned=new Lines(candidates.filter(r=>(r.level==='小徑')===trail)
      .flatMap(r=>(r.drawnParts??[r.pts]).map(line=>line.map(([x,y]):Pt=>[x!,y!]))));
    for(const lines of [planned,trail?world.trails:world.roads]){
      const curved=curvedLines(lines,half);
      expect(curvedLines(lines,half)).toBe(curved);
      let max=0;
      lines.lines.forEach((route,i)=>{
        const painted=curved.lines[i]!;
        expect(painted[0]).toEqual(route[0]);
        expect(painted.at(-1)).toEqual(route.at(-1));
        for(const p of route)max=Math.max(max,curved.near(...p,half)?.d??Infinity);
        for(const p of painted)max=Math.max(max,lines.near(...p,half)?.d??Infinity);
      });
      expect(max).toBeLessThan(half*.16);
    }
  }
});

test('土路邊緣起伏不吃掉行走帶，急彎讓車轍淡出，石滬前不排一圈碎石', () => {
  const width = HALF.trail*SCALE;
  let previous = trampled(0, 1);
  for (let n=1; n<256; n++) {
    const w=trampled(n, 1);
    expect(w).toBeGreaterThanOrEqual(width);
    expect(w).toBeLessThan(width+6);
    expect(Math.abs(w-previous)).toBeLessThan(2.2);
    previous=w;
  }
  const road = new Lines([[[0,0],[10,0],[2,1]]]);
  const wear = turnSpace(road);
  expect(wear(10*SCALE,0)).toBe(0);
  expect(wear(0,0)).toBe(1);
  expect(wear(8*SCALE,0)).toBeGreaterThan(0);
  expect(wear(8*SCALE,0)).toBeLessThan(1);
  const surface = roadSurface(world);
  expect(roadSurface(world)).toBe(surface);
  const [x,y] = surface.path.lines[41]!.at(-1)!;
  expect(pebbleMargin(surface.lane,surface.path,x*SCALE,y*SCALE+width)).toBe(.3);
});
