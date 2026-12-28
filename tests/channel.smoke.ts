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

import { district, LandImages, landPack, localArt } from '../src/ui/world/district.ts';
import { curve, meanders } from '../src/ui/world/meander.ts';

test('內岸隨水流轉向，反走岸別互換，河彎成對避開渡口與支流',()=>{
  expect(curve([0,0],[10,0],[10,1]).side).toBe(1);
  expect(curve([10,1],[10,0],[0,0]).side).toBe(-1);
  expect(curve([0,0],[1,0],[7,0]).turn).toBe(0);
  const r=realm(), bends=meanders(r);
  expect(bends.length).toBeGreaterThan(12);
  expect(meanders(r)).toBe(bends);
  for(const b of bends) {
    expect(r.verge(b.x,b.y,6)).toBeGreaterThanOrEqual(4.5);
    expect(r.bridges.every(({at})=>Math.hypot(at[0]-b.x,at[1]-b.y)>4)).toBe(true);
    expect(bends.every(a=>a===b || Math.hypot(a.x-b.x,a.y-b.y)>=9)).toBe(true);
    for(const dx of [-24,0,24]){
      const local=localArt(r,b.x+dx,b.y);
      expect(local).toContain('range-bar');
      expect(local).toContain('range-cut');
    }
  }
});

test('王畿不先抓河谷和雪景，換區讀檔或連續跨界時共用進行中的請求',async()=>{
  const r=realm(), city=[601.6,805.05] as const;
  const source=cascadeAt(r,0)!;
  expect(district(...city)).toBe(district(600,804));
  expect(district(...city)).not.toBe(district(599,804));
  const sent:string[]=[];
  const cache=new LandImages(async k=>{sent.push(k);return {naturalWidth:1} as HTMLImageElement;});
  const art=await cache.enter(r,city,async images=>{
    expect(images['ground-grass']).toBeDefined();
    expect(images['ground-dirt']).toBeDefined();
  });
  for(const name of ['range-snow','range-cascade','range-spring','range-wall','ground-snow','range-bar','range-cut']){
    expect(sent).not.toContain(name);
    expect(landPack(name)).not.toBe('land');
  }
  cache.warm(r,...source);
  cache.warm(r,...source);
  expect(await cache.enter(r,source,async images=>{expect(images['ground-snow']).toBeDefined();})).toBe(art);
  expect(new Set(sent).size).toBe(sent.length);
  for(const name of ['range-spring','range-cascade','range-wall','ground-snow'])expect(art[name]).toBeDefined();
  for(const [k] of ledgeIndex.entries()){
    const [x,y]=cascadeAt(r,k)!;
    for(const d of [-28,28])expect(localArt(r,x,y+d)).toContain('range-cascade');
  }
});

test('山壁斷線重試只補失敗圖，必要地面失敗則不允許進場',async()=>{
  const r=realm(), source=cascadeAt(r,0)!;
  const sent:string[]=[];
  const cache=new LandImages(async k=>{
    const first=!sent.includes(k);
    sent.push(k);
    if (first && ['range-cascade','ground-dirt'].includes(k))throw Error('離線');
    return {naturalWidth:1} as HTMLImageElement;
  });
  const visit=()=>cache.enter(r,source,async()=>{});
  await expect(visit()).rejects.toThrow('地面沒有下載完整');
  expect((await visit())['range-cascade']).toBeDefined();
  expect(sent.filter(k=>k==='ground-grass')).toHaveLength(1);
  expect(sent.filter(k=>k==='ground-dirt')).toHaveLength(2);
});
