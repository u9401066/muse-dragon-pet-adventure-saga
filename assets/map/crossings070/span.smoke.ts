import { test, expect } from 'bun:test';
import { bridges, culverts } from '../../../docs/roads080/bridges.json';
import { SCALE, type Realm } from '../../../src/engine/realm.ts';
import { reaches } from '../span080/sheet.ts';
import { forks080, forkKeys080 } from '../span080/forks/sheet.ts';
import { world } from '../roads074/audit/routes.ts';
import { localArt } from '../../../src/ui/world/district.ts';
import { terrainTones } from '../road051/transition.ts';
import { installSpans, keysFor } from './works.ts';
import { crossingLayers } from './layer.ts';
import { ordinate } from './span.ts';

test('過水點按代號及路位接圖，舊地圖和未開放的路不偷載新圖',()=>{
  const r=Object.create(world) as Realm;
  expect(reaches.length).toBe(bridges.length+culverts.length);
  expect(new Set(reaches.map(p=>p.id)).size).toBe(129);
  expect(bridges.filter(b=>b.oldAt)).toHaveLength(15);
  expect(crossingLayers.has(world)).toBeFalse();
  const keys=new Set<string>();
  const closed=installSpans(r,new Set(),new Set());
  const layer=installSpans(r,new Set(reaches.map(p=>p.road)),new Set(forks080.map(p=>p.id)));
  for(const p of [...reaches,...forks080]) {
    const [x,y]=p.at;
    expect(closed.nearby(x,y)).toEqual([]);
    const pack=localArt(r,x,y);
    for(const key of 'kind'in p ? keysFor(p) : forkKeys080(p.id)){
      expect(pack,p.id).toContain(key);
      keys.add(key);
    }
    if('kind'in p) {
      const clear=layer.clearance(x*SCALE-256,y*SCALE-256,512)!;
      expect(clear({x:x*SCALE,y:y*SCALE,w:100,h:132})).toBeFalse();
      expect(clear({x:x*SCALE,y:y*SCALE,w:16,h:21})).toBeTrue();
    }
  }
  expect(keys.size).toBe(33);
  expect(localArt(world,600,800).some(k=>keys.has(k))).toBeFalse();
  for(const site of bridges){
    const b=reaches.find(p=>p.id===site.id)!;
    expect([b.at,b.road]).toEqual([site.at,site.road]);
    expect(Number.isFinite(ordinate(b,b.beam/2))).toBeTrue();
    expect(b.kind==='ferry').toBe(b.id==='grey-rope');
  }
});

test('林界兩邊共用地色，從相鄰地磚折回來也不變',()=>{
  for(const x of [408,600,792,864]){
    const a=terrainTones(world,x-.001,812), b=terrainTones(world,x+.001,812);
    expect(a.reduce((s,n)=>s+n,0)).toBeCloseTo(1,6);
    expect(a.every((v,i)=>Math.abs(v-b[i]!)<.001)).toBeTrue();
    expect(terrainTones(world,x-.001,812)).toEqual(a);
  }
});
