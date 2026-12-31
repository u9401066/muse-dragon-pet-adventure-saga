import { expect, test } from 'bun:test';
import { roadSurface } from '../../../assets/map/road051/surface.ts';
import { pebbleMargin } from '../../../assets/map/road051/tread.ts';
import { Lines, SCALE, sample, type Pt } from '../../engine/realm.ts';
import { realm } from '../realm.ts';
import { pebbleGrid } from './pebble-grid.ts';

class Counted extends Lines {
  calls = 0;
  override near(x: number, y: number, reach: number) {
    this.calls++;
    return super.near(x,y,reach);
  }
}

function compare(roads: Lines, trails: Lines, tiles: Pt[]) {
  const lane = new Counted(roads.lines), path = new Counted(trails.lines);
  let before = 0, after = 0, kept = 0;
  for (const [X,Y] of tiles) {
    const original: number[] = [], actual: number[] = [];
    lane.calls = path.calls = 0;
    for (let j = Math.floor((Y-8)/11); j*11 <= Y+520; j++) for (let i = Math.floor((X-8)/11); i*11 <= X+520; i++) {
      const t = (n: number) => sample(i,j,11*77+n);
      const x = (i+t(1))*11, y = (j+t(2))*11, v = pebbleMargin(lane,path,x,y);
      if (v <= .18) original.push(x,y,v,t(3),t(4),t(5),t(8));
    }
    before += lane.calls + path.calls;
    lane.calls = path.calls = 0;
    pebbleGrid(lane,path,X,Y,512,(x,y,t,v) => actual.push(x,y,v,t(3),t(4),t(5),t(8)));
    after += lane.calls + path.calls;
    expect(actual).toEqual(original);
    kept += actual.length / 7;
  }
  expect(kept).toBeGreaterThan(0);
  expect(after).toBeLessThan(before * .7);
}

test('全路網取樣含彎道與路尾，砂礫逐筆等同全掃，含粗篩的查距次數下降', () => {
  const {lane,path} = roadSurface(realm());
  const tiles = new Map<string, Pt>();
  for (const line of [...lane.lines,...path.lines]) {
    for (const [x,y] of [line[0]!,line[Math.floor(line.length/2)]!,line.at(-1)!]) {
      const tile: Pt = [Math.floor(x*SCALE/512)*512,Math.floor(y*SCALE/512)*512];
      tiles.set(tile.join(','),tile);
    }
  }
  compare(lane,path,[...tiles.values()]);
});

test('長斜線穿過四塊鄰磚、負座標與小徑末端', () => {
  compare(new Lines([[[-30,-25],[30,25]]]),new Lines([[[-30,24],[.7,-.3]]]),
    [[-512,-512],[0,-512],[-512,0],[0,0]]);
});
