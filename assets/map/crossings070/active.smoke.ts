// 重跑已開放的道路與小徑，不把候選道路或逕流格網當成目前就能過橋的路。
import { expect, test } from 'bun:test';
import { routes, world } from '../roads074/audit/routes.ts';
import { waterIndex, scan } from '../roads074/audit/water.ts';
import { SCALE as S, paceOf, type Pt } from '../../../src/engine/realm.ts';
import { sites } from '../../../src/content/crossings.ts';
import { tributaries } from '../../../src/engine/landform/tributaries.ts';
import { feeders, inCreek } from '../../../src/engine/landform/streams.ts';
import { roadPages, roadTraces } from '../../../src/ui/realm.ts';
import { onBridge, spans, walking } from '../../../src/engine/bridges.ts';

test('全路網逐段求交，每個水道交點只對應到一座可通行的具名橋',()=>{
  const bins=waterIndex(tributaries.map(({name,path},i)=>({path,key:name,source:'實地支流',i})));
  const found=new Set<string>();
  const total=new Map<string,number>();
  for (const r of routes) for (const {seg,p} of scan(r.path,bins)){
    const b=onBridge(world,p[0]*S,p[1]*S);
    expect(b,r.id+' '+seg.water.key+' '+p).toBeDefined();
    const id=b!.gate.id;
    expect(found.has(id),id).toBeFalse();
    found.add(id);
    total.set(seg.water.key,1+(total.get(seg.water.key)??0));
  }
  expect(total.get('石磨溪')).toBe(4);
  expect(total.get('南溪')).toBe(2);
  expect(total.get('南嶺東谷')).toBe(1);
  expect([...found].sort()).toEqual(sites.map(s=>s[2].id).sort());
});

test('兩向導航都經過橋面，第一次攔下、放行後一路走到對岸',()=>{
  for(const b of spans(world)){
    const point=(u:number):Pt=>[(b.x+b.c*u)/S,(b.y+b.s*u)/S];
    for(const dir of [-1,1]){
      const end=b.span/2+32, from=point(-dir*end), to=point(dir*end);
      expect(inCreek(...from),b.gate.name).toBeFalse();
      const route=world.route(from,to).filter((_,i)=>i%2===0);
      expect(route.length,b.gate.name).toBeGreaterThan(1);
      let p={x:from[0]*S,y:from[1]*S},asked=0;
      for(const [u,v] of [...route,to]){
        const x=p.x,y=p.y,dx=u*S-x,dy=v*S-y,n=Math.ceil(Math.hypot(dx,dy)/3);
        for(let i=1;i<=n;i++){
          const q={x:x+dx*i/n,y:y+dy*i/n};
          if(!asked && onBridge(world,q.x,q.y)) {
            expect(walking(world,p,q,g=>{expect(g.id).toBe(b.gate.id);asked++;return false})).toBeFalse();
          }
          expect(walking(world,p,q,()=>true),b.gate.name).toBeTrue();
          expect(paceOf(world.ground(q.x/S,q.y/S)),b.gate.name).toBeGreaterThan(0);
          p=q;
        }
      }
      expect(asked,b.gate.name).toBe(1);
    }
  }
});

test('水面碰撞、舊存檔上岸、第二村橋頭及竹筏見聞',()=>{
  for (const path of feeders.lines) for (const p of path) {
    if(!world.isLand(...p)||world.fade(...p)||world.verge(...p)<.12)continue;
    expect(world.ground(...p),String(p)).toBe('~');
    expect(paceOf(world.ground(...world.settle(...p)))).toBeGreaterThan(0);
  }
  for(const m of [...world.stations,...world.spots,...roadPages,...roadTraces]){
    expect(inCreek(...m.at),String(m.at)).toBeFalse();
  }
});

test('風切山溪空車旁按沿路走，繞過溪頭回到同岸大道',()=>{
  const cart=roadPages.find(m=>m.id==='bank-wind-cart')!;
  for(const from of [cart.at,cart.art]){
    let [x,y]=from;
    for (const [u,v] of world.route(from,world.k.center.at).filter((_,i)=>i%2===0)){
      for(let i=0;i<2000;i++){
        const d=Math.hypot(u-x,v-y);
        if (d<.55)break;
        const k=.08/d;
        const p=world.step(x,y,(u-x)*k,(v-y)*k);
        expect(Math.hypot(p.x-x,p.y-y),x+','+y).toBeGreaterThan(0);
        x=p.x;y=p.y;
      }
      if(world.verge(x,y)<0)break;
    }
    expect(world.verge(x,y)).toBeLessThan(0);
  }
});
