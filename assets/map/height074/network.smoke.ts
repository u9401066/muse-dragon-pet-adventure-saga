import { sixSites } from './six-sites.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { test, expect } from 'bun:test';
import { inferredStreams } from '../../../src/engine/landform/network.ts';
import { channelAt, courses, surveyStreams, waterPaths } from '../../../src/engine/landform/hydrograph.ts';
import { islandPeak } from '../../../src/engine/landform/island.ts';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import grid from '../../../src/engine/landform/drainage.json';
import { Realm, type Shape } from '../../../src/engine/realm.ts';
import { kingdom, terrain } from '../../../src/ui/content.ts';
import geography from '../../../src/content/maps/kingdom-shape.json';
import { realm, stations } from '../../../src/ui/realm.ts';
import { traceGrid } from './network.ts';
import { drainage } from './runoff.ts';

test('全境重算的水路可還原，流域包含直接入湖與入海，舊河道不算出湖河',()=>{
  const world=realm();
  drainage(1,g=>{
    expect(sixSites(g,1).fill).toBeLessThanOrEqual(.1);
    // 路塔東北方的低地須能向海排水，不能被新增支稜封住。溢流水位以分米儲存。
    const field=heights();
    let depth=0;
    for(let y=1199;y<1300;y++)for(let x=959;x<1098;x++){
      if(!world.isLand(x+.5,y+.5))continue;
      depth=Math.max(depth,g.levels[y*g.w+x]!/10-field.elevation(x+.5,y+.5));
    }
    expect(depth).toBeLessThan(.1);
    const data=traceGrid(g);
    expect(data.rows).toEqual(grid);
    expect(data.bySink.every(n=>n>0)).toBe(true);
    expect(data.cells+data.reverse+data.mapped).toBeLessThanOrEqual(data.candidates);
  });
  const rivers=inferredStreams();
  expect(rivers.length).toBeGreaterThan(1000);
  for (const {path,flow,area,sink} of rivers) {
    expect(flow>=.2 && area>=12 && sink>=0 && sink<=6).toBe(true);
    expect(path.every(([x,y],j)=>!j || Math.hypot(x-path[j-1]![0],y-path[j-1]![1])<=Math.SQRT2)).toBe(true);
  }
  expect(channelAt(world,islandPeak)).toBeUndefined();
  const expanded=new Realm(kingdom,geography as unknown as Shape,terrain,stations).retreat(4);
  const paths=waterPaths(expanded);
  const hidden=waterPaths(new Realm(kingdom,geography as unknown as Shape,terrain,stations));
  const bay=5+brooks.length+surveyStreams.findIndex(s=>s.name==='灰渡河口灣');
  expect(hidden[bay]!.d).toBe('');
  expect(paths[bay]!.d.length).toBeGreaterThan(0);
  expect(paths.length).toBe(5+brooks.length+surveyStreams.length);
  expect(paths.every(m=>!!m.marks && !m.d.includes('NaN'))).toBe(true);
  const out=courses(world)[4]!;
  expect(channelAt(world,out[25]!)?.name).toBe('鏡湖出湖河');
  expect(channelAt(world,out[25]!)!.section!.flow).toBeGreaterThan(100);
},30000);
