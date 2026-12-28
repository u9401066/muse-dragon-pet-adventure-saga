import { test,expect } from 'bun:test';
import { heights } from '../src/engine/landform/index.ts';
import { cascadeAt, ledgeIndex, outfall, riverNear } from '../src/engine/landform/channel.ts';
import { reachAt } from '../src/engine/landform/river.ts';
import { realm } from '../src/ui/realm.ts';
import { paceOf } from '../src/engine/realm.ts';
import { LAND_ART } from '../src/ui/world/land-art.ts';
import { roadFile } from '../src/ui/road/art.ts';
import { riverArt } from '../src/ui/world/gorge.ts';

test('沿墨水河從源頭走到海岸，聲景、水勢與鳥類使用同一河段，湖面排除',()=>{
  const r=realm().retreat(4);
  const stops=[0,221,561].map(i=>riverNear(r,...r.rivers.lines[0]![i]!));
  expect(stops.map(v=>v?.stage)).toEqual(['source','middle','lower']);
  expect(stops[0]!.speed).toBeGreaterThan(stops[2]!.speed);
  expect(riverNear(r,...r.rivers.lines[4]![10]!)).toBeNull();
  expect(cascadeAt(r,3)).toBeUndefined();
  expect(cascadeAt(r,4)).toBeUndefined();
  for(const key of riverArt){
    expect(LAND_ART).toContain(key);
    expect(roadFile(key)).toContain('.webp');
  }
});

test('三處岩檻落在下降的河床，橋頭道路及兩側觀察點都留空',()=>{
  const r=realm().retreat(4),z=heights().elevation;
  for(const [k,i] of ledgeIndex.entries()){
    const line=r.rivers.lines[k]!, [u,v]=cascadeAt(r,k)!;
    expect(z(...line[i-1]!)).toBeGreaterThan(z(u,v));
    expect(z(u,v)).toBeGreaterThan(z(...line[i+1]!));
    expect(reachAt(k,i)!.slope).toBeGreaterThan(.009);
    expect(r.ground(u,v)).toBe('~');
    expect(r.verge(u,v,6)).toBeGreaterThan(4);
    expect(r.bridges.every(b=>Math.hypot(u-b.at[0],v-b.at[1])>5)).toBeTrue();
    expect(riverNear(r,u,v)?.cascade).toBe(1);
    for(const d of [-1,1]){
      expect(paceOf(r.ground(u+d*2,v))).toBeGreaterThan(0);
      expect(riverNear(r,u+d*2,v)?.cascade).toBeCloseTo(.6);
      expect(riverNear(r,u+d*5.1,v)?.cascade??0).toBe(0);
    }
  }
});

test('三河的河岸都在海岸線收束，延伸到外海的測線不再觸發河畔動物或聲音',()=>{
  const r=realm().retreat(4);
  for(const path of r.rivers.lines.slice(0,3)){
    const [,at]=outfall(r,path)!;
    expect(r.isLand(...at)).toBeTrue();
    expect(r.coast.near(...at,.01)).not.toBeNull();
    expect(riverNear(r,...path.at(-1)!)).toBeNull();
  }
  expect(outfall(r,r.rivers.lines[3]!)).toBeUndefined();
});
