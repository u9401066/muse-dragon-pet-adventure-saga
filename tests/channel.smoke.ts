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
import { islandPeak } from '../src/engine/landform/island.ts';
import { tarnCenter } from '../src/engine/landform/alpine.ts';
import { paintIsland } from '../src/ui/world/island.ts';
import { paintTarn } from '../src/ui/world/tarn.ts';
import { LOOK } from '../src/ui/world/land-art.ts';
import type { Art } from '../src/ui/world/land.ts';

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
  const {art,floor,all}=cache.enter(r,city);
  await floor;
  // 地磚動筆的時候，會畫進地面的都要在手邊
  for(const name of ['ground-grass','ground-dirt','rock-a','rock-b','fern','reed','otter','grain'])expect(art[name]).toBeDefined();
  await all;
  expect(art.camphor).toBeDefined();
  for(const name of ['range-snow','range-cascade','range-spring','range-wall','ground-snow','range-bar','range-cut']){
    expect(sent).not.toContain(name);
    expect(landPack(name)).not.toBe('land');
  }
  cache.warm(r,...source);
  cache.warm(r,...source);
  const next=cache.enter(r,source);
  expect(next.art).toBe(art);
  await next.floor;
  for(const name of ['ground-snow','range-cascade','range-wall'])expect(art[name]).toBeDefined();
  await next.all;
  expect(new Set(sent).size).toBe(sent.length);
  for(const name of ['range-spring','range-cascade','range-wall','ground-snow'])expect(art[name]).toBeDefined();
  for(const [k] of ledgeIndex.entries()){
    const [x,y]=cascadeAt(r,k)!;
    for(const d of [-28,28])expect(localArt(r,x,y+d)).toContain('range-cascade');
  }
});

test.each([['湖心島', islandPeak, paintIsland], ['冰斗湖', tarnCenter, paintTarn]] as const)('%s的樹石畫進地磚：地面動筆時就要到齊，晚到的不會補畫', async (_, at, paint) => {
  const r = realm(), late: (() => void)[] = [], tree = new Set([...LOOK.flatMap((l) => l.trees), 'footbridge', 'stone-bridge', 'prop-cart']);
  const cache = new LandImages((key) => new Promise((ok) => {
    const come = () => ok({ key, width: 90, height: 90, naturalWidth: 90, naturalHeight: 90 } as unknown as HTMLImageElement);
    // 樹石和橋排到最後才到；沒有人等就一直不到
    if (tree.has(key)) late.push(come); else come();
  }));
  // 只記畫了哪些圖，不真的畫
  const drawn = (art: Art) => {
    const seen: string[] = [], g = new Proxy({}, { get: (_t, k) => (k === 'drawImage' ? (i: { key: string }) => seen.push(i.key) : () => ({ addColorStop() {} })), set: () => true });
    const tile = (n: number) => Math.floor(n * SCALE / 512) * 512;
    paint(g as CanvasRenderingContext2D, tile(at[0]), tile(at[1]), 512, art);
    return seen;
  };
  const had = Object.getOwnPropertyDescriptor(globalThis, 'Path2D');
  Object.defineProperty(globalThis, 'Path2D', { configurable: true, writable: true, value: class { moveTo() {} lineTo() {} closePath() {} } });
  try {
    const { art, floor, all } = cache.enter(r, at); let ready = false;
    void floor.then(() => { ready = true; });
    await new Promise((ok) => setTimeout(ok, 5));
    expect(ready).toBe(false);
    for (const come of late) come();
    await floor; const first = drawn(art); await all;
    expect(first.length).toBeGreaterThan(90);
    expect(drawn(art)).toEqual(first);
  } finally {
    if (had) Object.defineProperty(globalThis, 'Path2D', had); else Reflect.deleteProperty(globalThis, 'Path2D');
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
  const visit=async()=>{const {art,floor,all}=cache.enter(r,source);await floor;await all;return art;};
  await expect(visit()).rejects.toThrow('地面沒有下載完整');
  expect((await visit())['range-cascade']).toBeDefined();
  expect(sent.filter(k=>k==='ground-grass')).toHaveLength(1);
  expect(sent.filter(k=>k==='ground-dirt')).toHaveLength(2);
});

import { SCALE } from '../src/engine/realm.ts';
import { inCreek } from '../src/engine/landform/streams.ts';
import { Ripples } from '../assets/map/kingdom048/ripples.ts';
import { shoals } from '../src/ui/world/shoals.ts';
import { shoreAt } from '../src/ui/world/foreshore.ts';

test('中下游沙洲與礫灘避開河彎、匯流和橋面，洲身兩側各有一道順流，不會露出可走的陸地',()=>{
  const r=realm().retreat(4), {sites}=shoals(r), ripples=new Ripples();
  expect(sites.filter(s=>s.sand).length).toBeGreaterThan(10);
  expect(sites.filter(s=>!s.sand).length).toBeGreaterThan(10);
  for(const b of sites){
    const {x,y,length,angle,breadth}=b, dx=Math.cos(angle),dy=Math.sin(angle);
    expect(r.verge(x,y,6)).toBeGreaterThanOrEqual(5);
    expect(inCreek(x,y,5)).toBeFalse();
    expect(r.isLake(x,y)).toBeFalse();
    expect(meanders(r).every(p=>Math.hypot(x-p.x,y-p.y)>=8)).toBeTrue();
    expect(r.bridges.every(p=>Math.hypot(x-p.at[0],y-p.at[1])>=6)).toBeTrue();
    for(const side of [-1,0,1]){
      const a=side*length*.5/SCALE;
      expect(r.ground(x+dx*a,y+dy*a)).toBe('~');
    }
    const u=x*SCALE,v=y*SCALE, view={x:u-195,y:v-390,right:u+195,bottom:v+390};
    const banks=new Set<number>();
    for(const t of [0,.4,.9,1.4]) ripples.draw(r,view,t,()=>{},(m,a,c)=>{
      if(Math.abs((a-u)*dx+(c-v)*dy)>length*.5)return;
      const across=(c-v)*dx-(a-u)*dy;
      expect(Math.abs(across)-m.radius).toBeGreaterThan(breadth*.5);
      expect(m.dx*dx+m.dy*dy).toBeGreaterThan(.93);
      banks.add(Math.sign(across));
    });
    expect(banks.size).toBe(2);
    const key=b.sand?'range-silt':'range-gravel';
    expect(localArt(r,x,y)).toContain(key);
  }
});

test('從本島走到離島，潮池與溼沙只留在海側，航線、海港和入海口都留白',()=>{
  const r=realm().retreat(4);
  let sand=0, pools=0, routes=0;
  for(const path of r.coast.lines)for(let i=0;i<path.length-1;i+=13) {
    const [x,y]=path[i]!, [a,b]=path[i+1]!, angle=Math.atan2(b-y,a-x);
    const spot=shoreAt(r,x,y,angle);
    if(!spot) {routes++;continue;}
    const u=-Math.sin(angle)*spot.sea, v=Math.cos(angle)*spot.sea;
    expect(r.isLand(x-u*.55,y-v*.55)).toBeTrue();
    expect(r.ground(x+u*1.4,y+v*1.4)).toBe('~');
    expect(r.verge(x,y,5)).toBeGreaterThanOrEqual(4);
    expect(r.rivers.near(x,y,5)).toBeNull();
    expect(inCreek(x,y,4)).toBeFalse();
    if(spot.shelf===0)sand++;
    if(spot.shelf===1)pools++;
  }
  expect(Math.min(sand,pools,routes)).toBeGreaterThan(5);
});

test('腹地按區選圖，折返不重抓，跨兩區後不把遲到的山水原圖留在記憶體',async()=>{
  const r=realm(), town=[601.6,805.05] as const, port=[594,1113] as const, peak=[455,442] as const;
  const sent:string[]=[];
  let finish!:()=>void;
  const slow=new Promise<void>(ok=>{finish=ok;});
  const cache=new LandImages(async k=>{
    sent.push(k);
    if(k==='range-cascade') await slow;
    return {naturalWidth:1} as HTMLImageElement;
  });
  const enter=(at:typeof town | typeof port | typeof peak)=>cache.enter(r,at).all;
  await enter(town);
  expect(cache.art.grain).toBeDefined();
  expect(sent).not.toContain('prop-fishrack');
  await enter(port);
  expect(cache.art['prop-fishrack']).toBeDefined();
  await enter(town);
  expect(sent.filter(k=>k==='grain')).toHaveLength(1);
  cache.warm(r,...peak);
  expect(sent).toContain('range-cascade');
  expect(cache.art['prop-fishrack']).toBeUndefined();
  await enter(port);
  expect(cache.art.grain).toBeUndefined();
  await enter(town);
  finish();
  await slow;
  await Promise.resolve();
  expect(cache.art['range-cascade']).toBeUndefined();
  expect(cache.art['ground-snow']).toBeUndefined();
  expect(cache.art.grain).toBeDefined();
  expect(sent.filter(k=>k==='ground-dirt')).toHaveLength(1);
  await enter(peak);
  expect(cache.art['range-cascade']).toBeDefined();
});

import { Sun } from '../assets/map/daylight/sun.ts';
import { tidalStrips, tideAt, waterline } from '../src/ui/world/tides.ts';

test('一個遊戲日兩次漲退，朔望潮差大於弦月，暫停與減少動態不補算潮位',()=>{
  const clock=new Sun();
  for(const phase of [0,.25,.5,.75]) {
    clock.open(false);
    const readings=Array.from({length:3000},()=>tideAt(clock.step(100,false,false),phase));
    const turns=readings.filter((r,i)=>readings.at(i-1)!.stage!==r.stage);
    expect(turns.filter(t=>t.stage==='high')).toHaveLength(2);
    expect(turns.filter(t=>t.stage==='low')).toHaveLength(2);
    const levels=readings.map(t=>t.level);
    const range=Math.max(...levels)-Math.min(...levels);
    if(phase===0 || phase===.5) expect(range).toBeGreaterThan(.95);
    else expect(range).toBeLessThan(.5);
    expect(tideAt(clock.step(90_000,false,true),phase)).toEqual(readings.at(-1)!);
    clock.open(true);
    expect(tideAt(clock.step(90_000,true,false),phase)).toEqual(tideAt(12,phase));
  }
});

test('手機視野下潮水漫過岩池、退回溼沙，陡岸進退較短，避開陸地與航道',()=>{
  const r=realm().retreat(4);
  const shore=(x:number,y:number)=>tidalStrips(r,{
    x:x*SCALE-195,y:y*SCALE-422,right:x*SCALE+195,bottom:y*SCALE+422,
  });
  const sand=shore(870.83,1231.77),rock=shore(1065.08,390.63);
  expect(shore(601.6,805.05)).toHaveLength(0);
  const dry=tideAt(7.5,0),wet=tideAt(13.5,0);
  expect(dry.stage).toBe('low');expect(wet.stage).toBe('high');
  const width=(slope:number)=>waterline(dry.level,slope)-waterline(wet.level,slope);
  expect(sand.some(s=>s.a.shelf===0)).toBeTrue();
  expect(rock.some(s=>s.a.shelf===1)).toBeTrue();
  expect(width(0)).toBeGreaterThan(width(1));
  // 潮池中心在岸外 24 像素，深約 11 像素。高、低水線要落在它的兩側。
  expect(waterline(dry.level,1)).toBeGreaterThan(35);
  expect(waterline(wet.level,1)).toBeLessThan(13);
  for(const {a,b} of [...sand,...rock,...shore(597,1115),...shore(615,1467)]) {
    for(const p of [a,b])for(const level of [wet.level,.5,dry.level]) {
      const d=waterline(level,p.shelf)+2*p.seed;
      const x=(p.x+p.dx*d)/SCALE,y=(p.y+p.dy*d)/SCALE;
      expect(r.isLand(x,y)).toBeFalse();
      expect(r.ground(x,y)).toBe('~');
    }
  }
});
