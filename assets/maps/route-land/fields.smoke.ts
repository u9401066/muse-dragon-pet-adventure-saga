import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../../../scripts/webp.ts';
import { SCALE } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { roadFile } from '../../../src/ui/road/art.ts';
import { localArt } from '../../../src/ui/world/district.ts';
import { cultivated, plotsAt, terraces, waterAtTerraces } from './fields.ts';
import { route, routeWeight } from './route.ts';

const world = realm(), fields = plotsAt(world, 0, 0, 60000);
test('沿路麥田只取當季那格，竹筒朝路，草邊和石圳留在田界內', () => {
  const key = 'wheat-terrace';
  const [width,height] = dimensions(readFileSync(roadFile(key)))!;
  const image = { naturalWidth:width, naturalHeight:height } as HTMLImageElement;
  for (const p of fields.filter(f=>f.kind==='wheat')) {
    expect(localArt(world,p.x/SCALE,p.y/SCALE)).toContain(key);
    const seasons = new Set<string>();
    for (const term of ['first','second','summer','winter'] as const) {
      let side = 1;
      const g = {
        save(){}, restore(){}, translate(){}, clearRect(){}, setTransform(){},
        scale(x:number){ side *= x; },
        drawImage(source:HTMLImageElement,u:number,v:number,w:number,h:number,x:number,y:number,a:number,b:number) {
          expect(source).toBe(image);
          expect(side).toBe(-Math.sign(p.seed));
          expect(u>=0 && v>=0 && u+w<=width && v+h<=height).toBeTrue();
          expect(Math.max(Math.abs(x),Math.abs(x+a))).toBeLessThanOrEqual(p.rx+15);
          expect(Math.max(Math.abs(y),Math.abs(y+b))).toBeLessThanOrEqual(p.ry+35);
          seasons.add(u+','+v);
        },
      } as unknown as CanvasRenderingContext2D;
      terraces(g,{getContext:()=>g} as unknown as HTMLCanvasElement,[p],{[key]:image},term);
    }
    expect(seasons.size).toBe(4);
  }
});

test('示範段依照北城門繞路、田野與港道的實際路心，不延伸到下一站', () => {
  for (const line of route(world).lines) for (const [u, v] of line) {
    expect(routeWeight(world, u * SCALE, v * SCALE)).toBe(1);
    expect(cultivated(fields, u * SCALE, v * SCALE)).toBe(false);
  }
  for (const [u, v] of [[575, 632], [600, 800], [590, 1105]] as const) expect(routeWeight(world, u * SCALE, v * SCALE)).toBe(1);
  for (const region of world.k.regions) for (const stop of region.stops.slice(1))
    expect(routeWeight(world, stop.at[0] * SCALE, stop.at[1] * SCALE)).toBe(0);
  const [x, y] = route(world).lines[1]![110]!;
  const fade = [8, 9, 10, 11, 12, 13, 14].map(d => routeWeight(world, (x + d) * SCALE, y * SCALE));
  expect(fade[0]).toBe(1);
  expect(fade[2]).toBeGreaterThan(0);
  expect(fade[2]).toBeLessThan(1);
  expect(fade.at(-1)).toBe(0);
  expect(fade).toEqual([...fade].sort((a, b) => b - a));
});

test('麥田、茶園和岩棚的完整占地避開道路、河道、海面、站口與城鎮，跨圖塊共用同一片田', () => {
  expect(new Set(fields.map(f => f.kind))).toEqual(new Set(['tea','wheat','coast']));
  expect(fields.filter(p=>p.kind==='wheat')).toHaveLength(29);
  expect(fields.filter(p=>p.kind==='tea')).toHaveLength(21);
  for (const p of fields) {
    const { x, y, rx, ry } = p;
    expect(routeWeight(world, x, y)).toBeGreaterThan(0);
    for (const a of [-rx - 15, 0, rx + 15]) for (const b of [-ry - 35, 0, ry + 35]) {
      const u = (x + a) / SCALE, v = (y + b) / SCALE;
      expect(world.dryLand(u, v)).toBe(true);
      expect(world.verge(u, v)).toBeGreaterThan(0);
      expect(world.stops.every(s => Math.hypot(u - s.at[0], v - s.at[1]) > 7)).toBe(true);
      expect(world.stations.every(s => Math.hypot(u - s.at[0], v - s.at[1]) > 5)).toBe(true);
      expect(plotsAt(world, Math.floor(u * SCALE / 512) * 512, Math.floor(v * SCALE / 512) * 512, 512)).toContain(p);
    }
  }
});

test('四季竹筒水光隨田地翻向與坡度，離開鏡頭不畫', () => {
  const plots=fields.filter(p=>p.kind==='wheat' && p.place);
  for(const season of ['first','second','summer','winter'] as const) {
    let n=0;
    waterAtTerraces(world,{x:0,y:0,right:60000,bottom:60000},season,8,()=>7,(x,y,phase)=>{
      const p=plots[n++]!;
      expect(Math.sign(x-p.x)).toBe(p.seed>0?-1:1);
      expect(Math.abs(x-p.x)).toBeLessThan(p.rx);
      expect(Math.abs(y+7-p.y)).toBeLessThan(p.ry+12);
      expect(phase).toBeGreaterThanOrEqual(0);
      expect(phase).toBeLessThan(1);
    });
    expect(n).toBe(plots.length);
  }
  waterAtTerraces(world,{x:0,y:0,right:10,bottom:10},'summer',0,()=>0,()=>{throw Error('鏡頭外還在畫水光')});
});
