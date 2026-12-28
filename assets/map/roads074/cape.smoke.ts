import { expect, test } from 'bun:test';
import { capeTower, detour, firstView, halts, pier, posts, straight, thirdVillage, throughVillage, unsealed } from '../../../src/engine/landform/cape-journey.ts';
import { length } from '../../../src/engine/realm.ts';
import { distance, unit, world } from './audit/routes.ts';
import { sightChanges, survey } from './cape-survey.ts';

test('東岸碼頭在岸上，四個路口分落前四天，繞上游多走一天半',()=>{
  expect(world.ways[3]!.pts.at(-1)).toEqual(capeTower);
  expect(world.isLand(...pier)).toBeTrue();
  expect(world.isLand(pier[0]+.5,pier[1])).toBeFalse();
  expect(world.coast.near(...pier,.1)).not.toBeNull();
  expect(posts.map(p=>{
    const km=length(detour.slice(0,detour.indexOf(p)+1))*unit;
    return halts.findIndex(h=>h>=km)+1;
  })).toEqual([1,2,3,4]);
  const long=survey(detour), short=survey(unsealed);
  expect(long.km).toBeCloseTo(108,1);
  expect((long.km-short.km)/14).toBeCloseTo(1.5,2);
  for(const r of [long,short,survey(straight),survey(throughVillage)]){
    expect(r.peak).toBeLessThan(10);
    expect(r.wet).toBe(0);
  }
});

test('兩條路接同一座橋。舊路直走十二公里，新路到村十二，再往西走三公里',()=>{
  expect(straight).toHaveLength(2);
  expect(throughVillage[0]).toEqual(straight[0]);
  expect(throughVillage.at(-1)).toEqual(straight[1]);
  expect(length(straight)*unit).toBeCloseTo(12,2);
  const village=throughVillage.indexOf(thirdVillage);
  expect(village).toBeGreaterThan(0);
  expect(length(throughVillage.slice(0,village+1))*unit).toBeCloseTo(12,2);
  expect(length(throughVillage.slice(village))*unit).toBeCloseTo(3,2);
  expect(throughVillage[village]![0]).toBeGreaterThan(straight[1]![0]);
});

test('走到第七天下午才露出塔頂，繞過山嘴再看得見',()=>{
  const changes=sightChanges(detour);
  expect(changes.map(c=>c.visible)).toEqual([true,false,true]);
  const first=changes[0]!;
  expect(distance(first.at,firstView)*unit).toBeLessThan(.025);
  expect(first.km).toBeGreaterThan((halts[5]+halts[6])/2);
  expect(first.km).toBeLessThan(halts[6]);
},30000);
