import { expect, test } from 'bun:test';
import { SCALE, type Pt } from '../../engine/realm.ts';
import { realm } from '../realm.ts';
import { coastRings } from './coast-clip.ts';

// 用繞數同時檢查非零規則和奇偶規則，避免只比海陸而漏掉凹灣或離島。
function winding(rings: readonly (readonly Pt[])[], x: number, y: number) {
  let n = 0;
  for (const ring of rings) {
    let a = ring[ring.length - 1]!;
    for (const b of ring) {
      if ((a[1] > y) !== (b[1] > y) && a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) > x)
        n += b[1] > a[1] ? 1 : -1;
      a = b;
    }
  }
  return n;
}

test('兩頭都在磚外的長岸、凹灣、反向小島及完全包住地磚的外框保留繞數', () => {
  const shapes: Pt[][] = [
    [[-9,-8],[16,-8],[16,16],[6,16],[6,-3],[3,-3],[3,16],[-9,16]],
    [[7,2],[7,3],[8,3],[8,2]],
    [[-5,-5],[-5,14],[19,14],[19,-5]],
  ];
  const rings = coastRings(shapes,0,0,10);
  for (let x = .25; x < 10; x += .5) for (let y = .25; y < 10; y += .5)
    expect(winding(rings,x,y)).toBe(winding(shapes,x,y));
  expect(coastRings(shapes,20,20,1)).toBeEmpty();
});

test('王國本島和離島逐磚對照原岸線，海陸交界、磚心、出血範圍及接縫相同', () => {
  const all = realm().coast.lines;
  const seen = new Set<string>(), wrong: Pt[] = [];
  let largest = 0;
  for (const line of all) for (const [u,v] of line) {
    const X = Math.floor(u*SCALE/512)*512, Y = Math.floor(v*SCALE/512)*512;
    const key = X + ',' + Y;
    if (seen.has(key)) continue;
    seen.add(key);
    const local = coastRings(all,(X-10)/SCALE,(Y-10)/SCALE,532/SCALE);
    largest = Math.max(largest, local.reduce((s,l)=>s+l.length,0));
    for (const [i,j] of [[-1,257],[513,257],[257,-1],[257,513],[256,256],[u*SCALE-X+.3,v*SCALE-Y+.7],[u*SCALE-X-.3,v*SCALE-Y-.7]] as Pt[]) {
      const x=(X+i)/SCALE, y=(Y+j)/SCALE;
      if (winding(local,x,y) !== winding(all,x,y)) wrong.push([x,y]);
    }
  }
  expect(seen.size).toBeGreaterThan(100);
  expect(largest).toBeLessThan(200);
  expect(wrong).toEqual([]);
});
