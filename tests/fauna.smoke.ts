import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../assets/ref/art-review070/dimensions.ts';
import { riverNear } from '../src/engine/landform/channel.ts';
import { habitatAt } from '../src/engine/landform/ecology.ts';
import { inCreek } from '../src/engine/landform/streams.ts';
import { SCALE } from '../src/engine/realm.ts';
import { realm } from '../src/ui/realm.ts';
import { roadFile } from '../src/ui/road/art.ts';
import { animalArt } from '../src/ui/world/fauna.ts';
import { Ground, TILE } from '../src/ui/world/land.ts';
import { LAND_ART } from '../src/ui/world/land-art.ts';

test('河段與森林各有訪客，跨磚折返仍在原處，落腳與小跳都留在路外乾岸',()=>{
  const r = realm();
  const art = Object.fromEntries(LAND_ART.map(key=>{
    const [width,height] = dimensions(readFileSync(roadFile(key)))!;
    return [key,{width,height,naturalWidth:width,naturalHeight:height}];
  }));
  const ground:Ground = Object.assign(Object.create(Ground.prototype),{realm:r,art,entries:[]});
  const sites = [
    ['source','dipper',803.2,669.81], ['middle','kingfisher',348.48,686.8],
    ['lower','egret',864.39,935.25], ['meadow','magpie',591.84,923.61],
    ['cloud','muntjac',593.88,469.8], ['fir','mikado',626.85,233.25],
  ] as const;
  for (const [habitat,key,x,y] of sites) {
    const visit = () => ground.scatter(Math.floor(x*SCALE/TILE),Math.floor(y*SCALE/TILE));
    const group = visit();
    expect(visit()).toEqual(group);
    const a = group.find(g=>g.key === key && Math.hypot(g.x-x*SCALE,g.y-y*SCALE)<1)!;
    expect(a).toBeDefined();
    const u = a.x/SCALE, v = a.y/SCALE;
    expect(riverNear(r,u,v,3.8)?.stage ?? habitatAt(r,u,v).id).toBe(habitat);
    const reach = (a.w/2+6)/SCALE;
    expect(r.verge(u,v)).toBeGreaterThan(reach);
    expect(r.dryLand(u,v,reach)).toBeTrue();
    expect(inCreek(u,v,reach)).toBeFalse();
    const [width,height] = dimensions(readFileSync(animalArt[key]!))!;
    expect(Math.abs(width!/height! - a.w/a.h)).toBeLessThan(.1);
  }
});
