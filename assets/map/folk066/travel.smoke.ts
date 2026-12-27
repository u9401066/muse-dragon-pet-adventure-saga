import { test, expect } from 'bun:test';
import { zoneSchema } from '../../../src/content/schema.ts';
import { present, step, TILE } from '../../../src/engine/map.ts';
import { bodyOf } from '../../../src/ui/world/props.ts';
import { Resident, type Traffic } from './travel.ts';
import { advance } from './step.ts';
import { scheduled, tempo } from './routine.ts';
import { sheets } from './atlas.ts';

test('逐張地圖查作息、腳步、轉彎、長幀與任務鎖定', async () => {
  const seen = new Set<string>(), missing = new Set<string>();
  for (const file of new Bun.Glob('src/content/maps/*.json').scanSync()) {
    const data = await Bun.file(file).json();
    if (!data.story) continue;
    const raw = zoneSchema.parse(data);
    for (const done of [false,true]) {
      const zone = present(raw,done);
      for (const o of zone.objects) {
        if (o.kind !== 'npc' || !o.path?.length) continue;
        const body = bodyOf(o);
        seen.add(body);
        if (!scheduled(o.id) || !sheets.has(body)) missing.add(o.id+'/'+body);
        const home = { x:(o.at[0]+.5)*TILE, y:(o.at[1]+.5)*TILE };
        const actor = new Resident(o.id,body,home,zone,o.path);
        const traffic = { player:{x:-100,y:-100},dx:0,dy:0,peers:[actor] };
        const route = actor.stops;
        actor.refresh(zone,o.path);
        expect(actor.stops).toBe(route);
        let maxError = 0, maxStep = 0, left = false, back = false;
        for (let i=0;i<3600;i++) {
          const {x,y,phase} = actor;
          const locked = i>=80 && i<95;
          actor.tick(zone,i%31===0?210:33,done?23:8,.25,traffic,false,locked);
          const {dx,dy} = actor;
          const d = Math.hypot(dx,dy);
          const safe = step(zone,x,y,dx,dy);
          maxStep = Math.max(maxStep,d);
          maxError = Math.max(maxError,locked?d:0,Math.abs(actor.phase-advance(phase,d,body,.25,dx,dy)), Math.hypot(actor.x-safe.x,actor.y-safe.y));
          const gap = Math.hypot(actor.x-home.x,actor.y-home.y);
          if (gap>1) left=true;
          if (left && gap<.01) { back=true; break; }
        }
        expect(maxError,o.id).toBeLessThan(.001);
        expect(maxStep).toBeLessThan(2.71);
        expect(back,zone.id+'/'+o.id).toBe(true);
      }
    }
  }
  expect([...missing]).toEqual([]);
  expect(seen.size).toBe(sheets.size);
  expect(tempo(23)).toBeLessThan(tempo(8));
});

test('有人從背後走來，走到路肩等待再走回去，兩人迎面也能交會',async()=>{
  const zone=zoneSchema.parse(await Bun.file('src/content/maps/millstone.json').json());
  const make=(id:string,col:number,to:number)=>new Resident(id,'npc-bram',{x:(col+.5)*TILE,y:10.5*TILE},zone,[[to,10]]);
  const a=make('bram',8,11),b=make('rose',11,8);
  const flow:Traffic={player:{x:a.x-38,y:a.y},peers:[a],dx:2,dy:0};
  for(let i=0;i<35;i++) a.tick(zone,33,10,.25,flow,true,false);
  expect(Math.abs(a.y-a.home.y)).toBeCloseTo(28,1);
  flow.player={x:-100,y:-100};
  for(let i=0;i<55;i++) a.tick(zone,33,10,.25,flow,false,false);
  expect(a.y).toBeCloseTo(a.home.y,1);
  flow.peers=[a,b];a.rest=b.rest=0;
  let closest=Infinity, passed=false;
  for(let i=0;i<400;i++) {
    for(const p of [a,b]) p.tick(zone,33,10,.25,flow,false,false);
    closest=Math.min(closest,Math.hypot(a.x-b.x,a.y-b.y));
    if (a.x>b.x+40) {passed=true;break;}
  }
  expect(closest).toBeGreaterThan(21);
  expect(passed).toBe(true);
});
