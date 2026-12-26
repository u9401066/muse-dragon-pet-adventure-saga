import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { groundAt, tileAt } from '../../../src/engine/map.ts';
import { outskirts } from '../horizon/terrain.ts';
import { surface } from './terrain.ts';
import { deckEdges } from './wood.ts';

const zones = files.map(z => zoneSchema.parse(z));

test('地板預查與實際地貌一致，包含地圖外沿、道路轉角與操作鈕下方', () => {
  let checked=0;
  for (const zone of zones) {
    const {floor}=outskirts(zone,5);
    const rows=floor.rows.length+5, cols=floor.rows[0]!.length;
    const {is,kinds}=surface(floor,rows);
    const flags=[...kinds].map(kind=>({kind,has:is(kind)}));
    for (let r=-1;r<=rows;r++) for (let c=-1;c<=cols;c++) {
      const expected=groundAt(floor,c,r);
      if (flags.some(f=>f.has(c,r)!==(f.kind===expected)) || !kinds.has(expected))
        throw new Error(`${zone.id} (${c},${r}) 地貌應為 ${expected}`);
      checked++;
    }
  }
  expect(checked).toBeGreaterThan(30000);
});

test('跨橋、轉向和上岸的通路不設外樑，只在臨水側伸出木樁', () => {
  const seen = new Set<string>();
  let bridges=0;
  for (const zone of zones) {
    const cell=(c:number,r:number)=>tileAt(zone,c,r);
    zone.rows.forEach((row,r)=>[...row].forEach((tile,c)=>{
      if(tile!=='B') return;
      seen.add(zone.id);
      const sides=deckEdges(c,r,cell);
      for (const [i,[x,y]] of ([[0,-1],[1,0],[0,1],[-1,0]] as const).entries()) {
        expect(sides[i]).toBe(cell(c+x,r+y)==='~');
      }
      bridges++;
    }));
  }
  expect(seen.size).toBeGreaterThanOrEqual(8);
  expect(bridges).toBeGreaterThanOrEqual(312);
});
