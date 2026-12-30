import { expect, test } from 'bun:test';
import { SCALE as S } from '../../../src/engine/realm.ts';
import { approaches } from '../../../src/engine/creeks.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';
import { realm } from '../../../src/ui/realm.ts';
import { TILE, type Art } from '../../../src/ui/world/land.ts';
import { sun } from '../../map/daylight/sun.ts';
import { inspect } from '../../ref/resolution083/wild/survey.ts';
import { footprint } from '../turns/footprint.ts';
import { woody } from '../turns/stand.ts';
import { companionLimit, forestFloor, undergrowth } from './understory.ts';
import { forestSoil } from './community.ts';

test('霧林、溪畔、草地與沿途地標的伴生植物不新設碰撞，折返時仍在原地', () => {
  const mist = realm().mistStep, term = sun.term;
  try {
    const { world, fixtures, plan } = inspect();
    sun.term = 'first';
    const stops = ['47/50', '22/73', '75/62', '64/69', '57/43', '48/47', '49/47', '80/97', '50/108', '25/104'];
    const pools = approaches(world).filter(p => !p.ditch).flatMap(p => p.bed);
    const tiles = new Set(stops);
    for (const f of fixtures) tiles.add(Math.floor(f.x/TILE) + '/' + Math.floor(f.y/TILE));
    const sow = (tile: string) => plan.sow(tile, fixtures).filter(g => g.under);
    const visit = stops.map(sow);
    const kinds = new Set<string>();
    let n = 0;
    for (const tile of tiles) {
      const low = sow(tile);
      expect(low.length).toBeLessThanOrEqual(companionLimit);
      if (low.length) expect(plan.sow(tile, fixtures).some(woody), tile).toBeTrue();
      for (const g of low) {
        const u = g.x/S, v = g.y/S, room = (Math.hypot(g.w/2, g.h) + 9)/S;
        expect(footprint(g)).toBeNull();
        expect(low.some(q => q !== g && q.key === g.key && Math.hypot(q.x-g.x,q.y-g.y)<=46),tile).toBeFalse();
        expect(world.verge(u, v), tile).toBeGreaterThanOrEqual(room);
        expect(world.dryLand(u, v, room), tile).toBeTrue();
        expect(inCreek(u, v, room), tile).toBeFalse();
        expect(pools.some(p => (g.x-p.x)**2+(g.y-p.y)**2 < (room*S+p.radius)**2),tile).toBeFalse();
        expect(Math.floor(g.x/TILE) + '/' + Math.floor(g.y/TILE)).toBe(tile);
        kinds.add(g.key);
        ++n;
      }
    }
    expect([...kinds].sort()).toEqual(['fern', 'reed', 'tea']);
    expect(visit.flat().length).toBeGreaterThan(0);
    plan.resetPlants();
    expect(stops.reverse().map(sow)).toEqual(visit.reverse());
    if (process.env.AUDIT_UNDERSTORY) console.log({ tiles: tiles.size, plants: n });
  } finally {
    realm().retreat(mist);
    sun.term = term;
  }
});

test('林床穿越磚界不斷開，積雪上不鋪落葉，枝葉和苔石不露出車道或水面', () => {
  const r = realm();
  const rows = new Set<number>();
  const g = {
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    drawImage(_: unknown, _x: number, y: number) { rows.add((y-10)/128); },
  } as unknown as CanvasRenderingContext2D;
  const draw = (u: number, v: number) => forestSoil(g, {} as HTMLImageElement, () => {},
    u*S, v*S, () => 0, 1, r);
  for (const line of [...r.roads.lines, ...r.trails.lines, ...r.rivers.lines]) {
    if (line.length) draw(...line[Math.floor(line.length / 2)]!);
  }
  for (const {bed,ditch} of approaches(r)) if (!ditch && bed.length) {
    const p = bed[Math.floor(bed.length / 2)]!;
    draw(p.x/S,p.y/S);
  }
  // 周圍有森林的故道泥地、泥灘、泥岩與沙丘。即使重疊區仍有林色也不能冒出蕨葉。
  for (const [x,y] of [[877,916],[1007,1046],[955,1163],[552,1137]] as const) draw(x,y);
  expect(rows.size).toBe(0);
  for (const [x,y] of [[505.71,534.90], [240.99,780.33], [801.93,662.87]] as const) {
    draw(x,y);
    const boundary = Math.round(x*S/TILE)*TILE;
    const shade = (px: number) => forestFloor([0,.6,.4,0,0,0], .7, px, y*S);
    expect(Math.abs(shade(boundary-.1) - shade(boundary+.1))).toBeLessThan(.01);
    expect(forestFloor([1,0,0,0,0,0], .7, x*S, y*S)).toBe(0);
  }
  expect(rows.has(3)).toBeTrue();
  expect(rows.has(0)).toBeTrue();
});

test('同一片樹冠下，積雪只埋住原有的蕨與茶叢，融雪後仍在原處', () => {
  const world = realm(), mist = world.mistStep, story = sun.story, term = sun.term;
  const X = 505.71*S-TILE/2, Y = 534.9*S-TILE/2;
  const trees = Array.from({length:9},(_,i)=>({
    key:'cypress',x:X+96+160*(i%3),y:Y+96+160*Math.floor(i/3),w:92,h:128,flip:false,
  }));
  const image = {naturalWidth:170,naturalHeight:129} as HTMLImageElement;
  const art:Art = {fern:image,tea:image,reed:image};
  const low = () => undergrowth(world,art,trees,[],X,Y,TILE,()=>true);
  try {
    world.retreat(4);
    sun.term = 'first';
    sun.story = [];
    const dry = low();
    expect(dry.length).toBeGreaterThan(0);
    expect(undergrowth(world,art,[...trees].reverse(),[],X,Y,TILE,()=>true)).toEqual(dry);
    expect(undergrowth(world,art,trees,[],X,Y,TILE,()=>false)).toHaveLength(0);
    expect(undergrowth(world,{},trees,[],X,Y,TILE,()=>true)).toHaveLength(0);
    let last = dry;
    for (const gap of [18,16,14,12,10,8]) {
      sun.story = [{id:'g3-mill-snow-ground',lying:true,where:[{name:'霧林',at:[505.71,534.9-gap],r:14}]}];
      const plants = low();
      for (const plant of plants) expect(last).toContainEqual(plant);
      last = plants;
    }
    expect(last).toHaveLength(0);
    sun.story = [];
    expect(low()).toEqual(dry);
  } finally {
    sun.story = story;
    sun.term = term;
    world.retreat(mist);
  }
});
