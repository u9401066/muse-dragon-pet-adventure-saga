import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { TILE as T } from '../../../src/engine/map.ts';
import { outskirts } from '../horizon/terrain.ts';
import { surface } from '../terrain048/terrain.ts';
import { contours, lanes } from './contours.ts';

test('全境戶外泥路仍通過各格中心，橋面、山壁、樹叢、石階和草地中心未鋪泥土',()=>{
  let soil=0, checked=0, tracks=0;
  for(const file of files) {
    const zone=zoneSchema.parse(file);
    const {floor,high:rows}=outskirts(zone);
    const cols=floor.rows[0]!.length;
    const {is}=surface(floor,rows);
    const road=is('dirt','cobble');
    // 積雪時岩石格也照雪地收邊（ground.ts），路面一樣要通過格心
    for (const rock of ['#','.']) {
    const loops=contours(cols,rows,road,(c,r)=>floor.rows[Math.min(r,floor.rows.length-1)]![c]!.replace('#',rock));
    for (let r=0;r<rows;r++) for (const step of [-6,0,6]) {
      const y=(r+.5)*T+step, hits:number[]=[];
      for (const ring of loops) {
        let a=ring.at(-1)!;
        for (const b of ring) {
          if((a.y>y)!==(b.y>y)) hits.push(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y));
          a=b;
        }
      }
      for(let c=0;c<cols;c++) {
        const x=(c+.5)*T, inside=hits.filter(k=>k>x).length%2===1;
        if(inside!==road(c,r)) throw Error(`${zone.id} 地板 ${c},${r} 路面偏離格心`);
        if(inside && hits.some(h=>Math.abs(h-x)<11)) throw Error(`${zone.id} 地板 ${c},${r} 彎道過窄`);
        if(inside && step===0) soil++;
        if(step===0) checked++;
      }
    }
    }
    const dirt=is('dirt');
    for(const run of lanes(cols,rows,dirt)) for(const {x,y} of run) {
      if(!dirt(Math.floor(x/T),Math.floor(y/T))) throw Error(`${zone.id} 車轍穿越非泥地`);
      tracks++;
    }
  }
  expect(checked).toBeGreaterThan(30000);
  expect(soil).toBeGreaterThan(1000);
  expect(tracks).toBeGreaterThan(200);
});
