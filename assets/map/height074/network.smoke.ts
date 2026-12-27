import { test, expect } from 'bun:test';
import { inferredStreams } from '../../../src/engine/landform/network.ts';
import { channelAt, courses, waterPaths } from '../../../src/engine/landform/hydrograph.ts';
import { islandPeak } from '../../../src/engine/landform/island.ts';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import grid from '../../../src/engine/landform/drainage.json';
import { realm } from '../../../src/ui/realm.ts';
import { traceGrid } from './network.ts';
import { drainage } from './runoff.ts';

test('全境重算的水路可還原，流域包含直接入湖與入海，舊河道不算出湖河',()=>{
  const world=realm();
  drainage(1,g=>{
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
  const paths=waterPaths(world);
  expect(paths.length).toBe(5+brooks.length);
  expect(paths.every(m=>!!m.marks && !m.d.includes('NaN'))).toBe(true);
  const out=courses(world)[4]!;
  expect(channelAt(world,out[25]!)?.name).toBe('鏡湖出湖河');
  expect(channelAt(world,out[25]!)!.section!.flow).toBeGreaterThan(100);
},30000);
