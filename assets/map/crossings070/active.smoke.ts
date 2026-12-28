// 重跑已開放的道路與小徑，不把候選道路或逕流格網當成目前就能過橋的路。
import { expect, test } from 'bun:test';
import { routes, world } from '../roads074/audit/routes.ts';
import { waterIndex, scan } from '../roads074/audit/water.ts';
import { Lines, SCALE as S, paceOf, type Pt } from '../../../src/engine/realm.ts';
import { sites } from '../../../src/content/crossings.ts';
import { tributaries, surveyStreams } from '../../../src/engine/landform/tributaries.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { northValley } from '../../../src/engine/landform/north.ts';
import { lakeValley } from '../../../src/engine/landform/basins.ts';
import { villageCreek, smallArch, raft } from '../../../src/engine/landform/cape-journey.ts';
import { spill } from '../../../src/engine/landform/alpine.ts';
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

test('八條測線每五公尺驗坡，寬谷溪心在谷底內轉彎，山腳橋與量河點不移位',()=>{
  const h=heights().elevation;
  const axes:Record<string,Pt[]>={'北倉出海谷':northValley,'南嶺東谷':lakeValley,'第二村溪':villageCreek,'冰斗湖出水口':spill};
  for(const {name,path} of surveyStreams){
    const axis=axes[name], valley=axis && new Lines([axis]);
    if(axis){
      expect(path[0]).toEqual(name==='第二村溪'?[988.8,1244.25]:axis[0]);
      const end=path.at(-1)!;
      if(name==='北倉出海谷'){
        expect(end).toEqual([502.75,186.75]);
        expect(world.isLand(...end)).toBeFalse();
      }else if(name==='南嶺東谷'){
        expect(end).toEqual([343.25,1047.75]);
        expect(world.isLake(...end)).toBeTrue();
      }else expect(end).toEqual(axis.at(-1));
    }
    if(name==='第二村溪'){
      expect(path).toContain(smallArch);
      expect(path).toContain(raft);
    }
    let z=h(...path[0]!),prior=0,run=0,submerged=0;
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1]!,[u,v]=path[i]!,dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
      const angle=Math.atan2(dy,dx), change=Math.cos(angle-prior);
      if(len===0)throw Error(name+' 有重複點');
      if(valley){
        if(i>1)expect(change).toBeGreaterThan(Math.cos(Math.PI/6));
        run=(change>1-1e-10?run:0)+len;
        expect(run*.25,name+' 共線長度（公里）').toBeLessThan(2.5);
      }
      prior=angle;
      const n=Math.ceil(len*50);
      for(let j=1;j<=n;j++){
        const a=x+dx*j/n,b=y+dy*j/n,next=h(a,b);
        if(next>z+1e-5)throw Error(name+' 逆坡 '+[a,b]);
        if(name==='北倉出海谷' && b<202){
          if(Math.abs(a-502.75)>.5)throw Error(name+' 偏離出海集水線超過一百二十五公尺 '+[a,b]);
        }else if(valley && !valley.near(a,b,2))throw Error(name+' 偏離原谷軸超過五百公尺 '+[a,b]);
        if((name==='南嶺東谷'&&world.isLake(a,b))||(name==='北倉出海谷'&&!world.isLand(a,b)))submerged+=len/n;
        z=next;
      }
    }
    expect(submerged*.25,name+' 沒入湖海長度（公里）').toBeLessThan(.125);
  }
  const bridge=spans(world).find(b=>b.gate.id==='ridge-ford')!;
  expect(bridge.x/S).toBeCloseTo(355.750474,4);
  expect(bridge.y/S).toBeCloseTo(1053.700614,4);
});
