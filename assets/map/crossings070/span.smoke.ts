import { test, expect } from 'bun:test';
import { bridges, roads, forks, stations } from '../../ref/span080/plan082.ts';
import { HALF, Lines, SCALE, type Pt, type Realm } from '../../../src/engine/realm.ts';
import { reaches, gullies } from '../span080/sheet.ts';
import { forks080, forkKeys080 } from '../span080/forks/sheet.ts';
import { world, distance } from '../roads074/audit/routes.ts';
import { localArt } from '../../../src/ui/world/district.ts';
import { terrainTones } from '../road051/transition.ts';
import { dressRoads, installSpans, keysFor, roadWater } from './works.ts';
import { approaches, storySite } from '../../../src/engine/creeks.ts';
import { crossingLayers } from './layer.ts';
import { bridgeEnd, ordinate } from './span.ts';
import { drySeat } from '../../../src/ui/world/bridge-contact.ts';
import { PER_METER } from '../scale.ts';

test('路口主景先對齊圖稿，首批溪岸、帶路與顯示位置共用同一個落點',()=>{
  const fork=forks080.find(f=>f.id==='w3-uphill-water')!;
  for(const [sections,delta,match] of [[[fork.road],0,true],[[],0,false],[[fork.road],1,false]] as const){
    const spot={region:fork.region!,fork:fork.fork!,at:[fork.at[0]+delta,fork.at[1]] as Pt,mouth:fork.mouth!};
    const r=Object.create(world) as Realm;
    Object.assign(r,{whole:r,spots:[spot],stations:[],laid:{roads:[{sections}]}});
    const wet=roadWater(r), place=approaches(r)[0]!;
    expect(place.site).toBe(storySite(r,r.spots[0]!));
    expect(r.spots[0]!.art).toEqual(match?fork.art:undefined);
    if(match){
      const [x,y,width]=fork.art;
      expect(place.site).toMatchObject({x:spot.at[0]*SCALE+x,y:spot.at[1]*SCALE+y,width});
      expect(roadWater(r)).toBe(wet);
    }
  }
});

test('過水點按代號及路位接圖，舊地圖和未開放的路不偷載新圖',()=>{
  const r=Object.create(world) as Realm;
  expect(reaches).toHaveLength(100);
  expect(new Set(reaches.map(p=>p.id)).size).toBe(reaches.length);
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
      expect(clear({x:x*SCALE,y:y*SCALE,w:16,h:21})).toBe(p.water!=='gully');
    }
  }
  expect(keys.size).toBe(31);
  expect(localArt(world,600,800).some(k=>keys.has(k))).toBeFalse();
  for(const site of bridges){
    if(site.id==='reed-isle'){expect(reaches.some(p=>p.id===site.id)).toBeFalse();continue}
    const b=reaches.find(p=>p.id===site.id)!;
    expect([[...b.at],b.road,b.build,b.water],site.id).toEqual([site.at,site.road,site.build,site.water]);
    if(site.build==='ford'||site.build==='broken'||site.build==='ferry')expect(b.kind).toBe(site.build);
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

test('過水點和通行用同一條溝，兩橋共溝、短溝、接岸和乾石床逐處核對',()=>{
  const wet=reaches.filter(b=>b.water==='gully');
  expect(wet).toHaveLength(32);
  expect(gullies).toHaveLength(31);
  expect(gullies.flatMap(g=>g.sites).sort()).toEqual(wet.map(b=>b.id).sort());
  for(const b of wet) {
    const g=gullies.find(c=>c.id===b.gully)!;
    expect(g.sites,b.id).toContain(b.id);
    expect(g.half*2*SCALE,b.id).toBe(b.width);
    expect(g.path.some(p=>distance(b.at,p)===0),b.id).toBeTrue();
  }
  const channel=(id:string)=>gullies.find(g=>g.id===id)!;
  expect(channel('small-12').sites).toEqual(['small-13','small-12']);
  expect(channel('twelfth')).toBeDefined();
  const pear=channel('pear-stone'),at=reaches.find(b=>b.id===pear.id)!.at;
  for(const end of [pear.path[0]!,pear.path.at(-1)!])expect(distance(at,end)).toBeCloseTo(4,3);
  for(const id of ['small-09','north-brook']) {
    const g=channel(id);
    expect(g.mouth).toBeTrue();
    expect(world.rivers.near(...g.path.at(-1)!,HALF.river+.01)!.d,id).toBeCloseTo(HALF.river,3);
  }
  const dry=reaches.find(b=>b.id==='story-stone')!;
  expect([dry.kind,dry.water,dry.width,dry.gully]).toEqual(['stone','',0,undefined]);
});

test('沿溝每二十五公尺檢查一次，兩岸避開別條路、城鎮、小站和故事地點',()=>{
  const roadsides=[
    ...roads.filter(r=>r.level!=='水路').map(r=>({id:r.id,axis:new Lines([r.pts as [number,number][]]),half:r.level==='小徑'?HALF.trail:HALF.road})),
    ...forks.map(f=>({id:f.id,axis:new Lines([[f.mouth as [number,number],f.at as [number,number]]]),half:HALF.trail})),
  ];
  const places=[...world.stops.map(t=>({at:t.at,r:2.8})),...[...stations,...forks].map(t=>({at:t.at as [number,number],r:1.5}))];
  const overlap=new Set<string>();
  for(const g of gullies) {
    const sites=reaches.filter(b=>g.sites.includes(b.id));
    const others=roadsides.filter(r=>!sites.some(b=>b.road===r.id));
    for(let i=1;i<g.path.length;i++){
      const a=g.path[i-1]!,b=g.path[i]!,n=Math.ceil(distance(a,b)*10);
      if(!n)overlap.add(g.id+' 重複溝點');
      for(let j=0;j<=n;j++){
        const p:Pt=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n];
        for(const r of others) {
          // 榕樹橋西側從橋面分岔，棧板跨到溪岸。
          if(g.id==='banyan'&&r.id==='w3-village-with-two-stories'&&distance(p,sites[0]!.at)<3)continue;
          if(r.axis.near(...p,g.half+r.half))overlap.add(g.id+' '+r.id);
        }
        for(const t of places)if(distance(t.at,p)<t.r+g.half)overlap.add(g.id+' '+t.at);
      }
    }
  }
  expect([...overlap]).toEqual([]);
});

test('整合路網的路段代號跟著開路，關閉的橋不會先掛上場景', () => {
  const reach = reaches.find(q => q.id === 'bell')!;
  const section = { id: 'example', name: '試走', pts: [reach.at], sections: [reach.road] };
  const view = (open: boolean): Realm => Object.assign(Object.create(world), {
    laid: { roads: [section] }, roads: new Lines([open ? section.pts : []]), spots: [], stations: [],
  });
  const shut = dressRoads(view(false)), opened = dressRoads(view(true));
  expect(crossingLayers.has(shut)).toBeFalse();
  const layer = crossingLayers.get(opened)!;
  for (const key of keysFor(reach)) expect(layer.nearby(...reach.at)).toContain(key);
  expect(crossingLayers.get(dressRoads(opened))).toBe(layer);
});

test('每個橋渡的兩端都落在乾岸，轉彎照著橋板，岸邊泥色不繼續鋪到水面',()=>{
  const streams=gullies.map(g=>({line:new Lines([g.path]),half:g.half}));
  const channel=(x:number,y:number)=>streams.some(t=>t.line.near(x,y,t.half+2/SCALE));
  const sites=reaches.filter(b=>b.drain===undefined);
  expect(sites).toHaveLength(57);
  let wings=0;
  for(const b of sites)for(const end of [-1,1]){
    const foot=bridgeEnd(b,end), seat=drySeat(world,foot,channel);
    expect(seat,b.id).toBeDefined();
    expect(Math.min(seat!.left,seat!.right),b.id).toBeGreaterThan(0);
    expect(Math.cos(foot.angle-b.angle)).toBeCloseTo(end);
    if(b.kind==='ferry')expect(foot.width).toBe(48);
    if(b.kind==='ford'||b.kind==='broken')expect(foot.width).toBe(24);
    if(b.kind==='wood'||b.kind==='stone'||b.kind==='pile'||b.kind==='causeway'){
      expect(foot.width).toBe(b.lane+14);
      expect(b.lane/PER_METER).toBeGreaterThanOrEqual(1.5);
      const v=(foot.y-b.at[1]*SCALE)*Math.cos(b.angle)-(foot.x-b.at[0]*SCALE)*Math.sin(b.angle);
      expect(v,b.id).toBeCloseTo(ordinate(b,end*b.beam/2));
    }else expect(seat!.wings).toHaveLength(0);
    for(const {side,length} of seat!.wings){
      wings++;
      const c=Math.cos(foot.angle),s=Math.sin(foot.angle);
      for(let d=0;d<=length;d+=4){
        const v=side*(foot.width/2+d*.24);
        const x=(foot.x+c*d+s*v)/SCALE,y=(foot.y+s*d-c*v)/SCALE;
        expect(world.dryGround(x,y)&&!channel(x,y),b.id).toBeTrue();
      }
    }
    for(const v of [-seat!.left,0,seat!.right]){
      const x=(foot.x+Math.sin(foot.angle)*v)/SCALE, y=(foot.y-Math.cos(foot.angle)*v)/SCALE;
      expect(world.dryGround(x,y)&&!channel(x,y),b.id).toBeTrue();
    }
  }
  expect(wings).toBeGreaterThan(0);
});
