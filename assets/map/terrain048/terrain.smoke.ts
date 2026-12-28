import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { groundAt, tileAt } from '../../../src/engine/map.ts';
import { outskirts } from '../horizon/terrain.ts';
import { surface } from './terrain.ts';
import { deckEdges } from './wood.ts';

const zones = files.map(z => zoneSchema.parse(z));

test('地板預查與實際地貌一致，只有零星石頭和河床上的幾格石板跟著旁邊鋪', () => {
  let checked=0, stones=0;
  const slabs:string[]=[];
  for (const zone of zones) {
    const {floor,high:rows}=outskirts(zone);
    const cols=floor.rows[0]!.length;
    const {is,kinds}=surface(floor,rows);
    const flags=[...kinds].map(kind=>({kind,has:is(kind)}));
    for (let r=-1;r<=rows;r++) for (let c=-1;c<=cols;c++) {
      const expected=groundAt(floor,c,r);
      const drawn=flags.find(f=>f.has(c,r))?.kind;
      if (drawn && drawn!==expected) {
        const rock=(x:number,y:number)=>groundAt(floor,x,y)==='rock';
        // 連成一片的山壁（兩格見方）一定要保留岩盤
        const wall=[-1,1].some(a=>[-1,1].some(b=>rock(c+a,r)&&rock(c,r+b)&&rock(c+a,r+b)));
        if (expected==='rock' && !wall) { stones++; continue; }
        if (expected==='flag' && drawn==='dirt') { slabs.push(zone.id); continue; }
      }
      if (drawn!==expected || !kinds.has(expected))
        throw new Error(`${zone.id} (${c},${r}) 地貌應為 ${expected}`);
      checked++;
    }
  }
  expect(checked).toBeGreaterThan(30000);
  expect(stones).toBeGreaterThan(200);
  // 東橋的河床，和另外三處夾在山壁中間的出口
  expect([...new Set(slabs)].sort()).toEqual(['cloud-pasture','east-bridge','road-tower','thunder-cliff']);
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
