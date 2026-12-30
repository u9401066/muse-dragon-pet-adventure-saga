import { expect, test } from 'bun:test';
import { SCALE as S } from '../../../src/engine/realm.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';
import { realm } from '../../../src/ui/realm.ts';
import { TILE } from '../../../src/ui/world/land.ts';
import { sun } from '../../map/daylight/sun.ts';
import { inspect } from '../../ref/resolution083/wild/survey.ts';
import { footprint } from '../turns/footprint.ts';
import { woody } from '../turns/stand.ts';
import { companionLimit, forestFloor } from './understory.ts';
import { forestSoil } from './community.ts';

test('霧林、溪畔、草地與沿途地標的伴生植物不新設碰撞，折返時仍在原地', () => {
  const mist = realm().mistStep, term = sun.term;
  try {
    const { world, fixtures, plan } = inspect();
    sun.term = 'first';
    const stops = ['47/50', '22/73', '75/62', '64/69', '57/43', '48/47', '49/47'];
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
        expect(world.verge(u, v), tile).toBeGreaterThanOrEqual(room);
        expect(world.dryLand(u, v, room), tile).toBeTrue();
        expect(inCreek(u, v, room), tile).toBeFalse();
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
