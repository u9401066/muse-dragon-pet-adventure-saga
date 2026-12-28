import { expect, test } from 'bun:test';
import { roadTower, coastWalks, halts, pier, posts, straight, villages, throughVillage, smallArch, raft, villageCreek } from '../../../src/engine/landform/cape-journey.ts';
import { length, Lines } from '../../../src/engine/realm.ts';
import { inferredStreams } from '../../../src/engine/landform/network.ts';
import { distance, unit, world, z } from './audit/routes.ts';
import { survey, walk, homeward } from './cape-survey.ts';

const road=world.ways[3]!;
test('路塔在內陸，校場不搬，東境哨站到塔約一百四十四公里',()=>{
  expect(road.pts.at(-1)).toEqual(roadTower);
  expect(Math.round(road.total*unit)).toBe(144);
  expect(world.bridges.length).toBe(8);
  expect(world.stops.find(s=>s.name==='騎士校場')!.at).toEqual([770,1100]);
  expect(z(...roadTower)).toBeCloseTo(425);
  expect(world.coast.near(...roadTower,40)).toBeNull();
  for(let dx=0;dx<=100;dx+=.1)expect(world.isLand(roadTower[0]+dx,roadTower[1])).toBeTrue();
  const streams=new Lines(inferredStreams().map(s=>s.path));
  for(const s of world.spots.filter(s=>s.region===3&&s.fork>=8))expect(streams.near(...s.at,2)).not.toBeNull();
  expect(streams.near(...raft,.25)).not.toBeNull();
  expect(distance(smallArch,roadTower)*unit).toBeCloseTo(1.2);
});

test('四村按里程排列，舊路與新路接同一座橋',()=>{
  expect(villages.map(p=>distance(roadTower,p)*unit)).toEqual([0,5,12,24]);
  expect(villages.every(p=>p[1]===roadTower[1]&&world.isLand(...p))).toBeTrue();
  expect(straight).toHaveLength(2);
  expect(throughVillage[0]).toEqual(straight[0]);
  expect(throughVillage.at(-1)).toEqual(straight[1]);
  expect(length(straight)*unit).toBeCloseTo(12);
  expect(length(throughVillage)*unit).toBeCloseTo(15);
  expect(throughVillage[1]![0]).toBeGreaterThan(straight[1]![0]);
});

test('灣東岸小碼頭另設，四個紅繩路口分在前四天，繞環形谷北側多走約一天半',()=>{
  const {detour,unsealed}=coastWalks(road.pts);
  expect(world.isLand(...pier)).toBeTrue();
  expect(world.isLand(pier[0]-.5,pier[1])).toBeFalse();
  expect(world.coast.near(...pier,.2)).not.toBeNull();
  expect(posts.map(p=>{
    const km=length(detour.slice(0,detour.indexOf(p)+1))*unit;
    return halts.findIndex(h=>h>=km)+1;
  })).toEqual([1,2,3,4]);
  const long=survey(detour),short=survey(unsealed);
  expect(long.km).toBeCloseTo(108,1);
  expect((long.km-short.km)/14).toBeCloseTo(1.5,1);
  for(const r of [long,short,survey(straight),survey(throughVillage)]){
    expect(r.peak).toBeLessThan(10);
    expect(r.wet).toBe(0);
  }
});

test('小石橋、竹筏和海口用同一條溪線，每五公尺檢查下坡',()=>{
  expect(villageCreek).toContain(smallArch);
  expect(villageCreek).toContain(raft);
  expect(world.isLand(...villageCreek.at(-1)!)).toBeFalse();
  let prior=z(...villageCreek[0]!);
  for(const {at} of walk(villageCreek,5)){
    const level=z(...at);
    expect(level).toBeLessThanOrEqual(prior+.0001);
    prior=level;
  }
});

test('校場回城候選線從塔院接到校場，再沿既有道路回長明城',()=>{
  const {candidate,branch}=homeward();
  expect(candidate[0]).toEqual(roadTower);
  expect(branch.at(-1)).toEqual([770,1100]);
  expect(candidate.at(-1)).toEqual(world.k.center.at);
  expect(length(candidate)*unit).toBeLessThan(180);
  expect(survey(branch).peak).toBeLessThan(8);
  expect(survey(branch).wet).toBe(0); // 既有主河、海湖。推估支流由分水格另外列出。
});
