import { Sun } from '../daylight/sun.ts';
import { catchment, type Water } from './runoff.ts';
import { afterEach, test, expect } from 'bun:test';
import { HALF, Realm, sample, SCALE, type Shape } from '../../../src/engine/realm.ts';
import { channels, inCreek } from '../../../src/engine/landform/streams.ts';
import shape from '../../../src/content/maps/kingdom-shape.json';
import { kingdom, terrain } from '../../../src/ui/content.ts';
import { Ripples } from './ripples.ts';
import { RiverLayer } from '../../../src/ui/world/rain.ts';
import { Ground, TILE } from '../../../src/ui/world/land.ts';
import { meanders } from '../../../src/ui/world/meander.ts';
import { shallows } from '../../../src/ui/world/riverbed.ts';
import { giveBack, lend } from '../../../tests/kit/borrow.ts';

afterEach(giveBack);

test('同一個河彎由兩塊地磚各畫一次，深水往外彎靠，淺灘顏色與座標接得上',()=>{
  const world=new Realm(kingdom,shape as unknown as Shape,terrain,[],()=>inCreek);
  const ground:Ground=Object.assign(Object.create(Ground.prototype),{realm:world});
  const pen=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{
    get:(obj,k)=>Reflect.get(obj,k)??(()=>{}),
  }) as unknown as CanvasRenderingContext2D;
  lend('document',{createElement:()=>({getContext:()=>pen})});
  for(const bend of meanders(world).slice(0,5)){
    const x=bend.x*SCALE,y=bend.y*SCALE;
    const paint=(X:number)=>{
      const marks:(number|string)[][]=[];
      ground['along'](world.rivers,X,y-TILE/2,20,(u,v,n,a,k,j)=>{
        if(Math.hypot(u-x,v-y)>25)return;
        shallows(pen,world,(...args)=>marks.push(args),u,v,n,a,HALF.river*SCALE,false,undefined,world.rivers,k,j);
      });
      return marks;
    };
    const marks=paint(x);
    expect(paint(x-TILE)).toEqual(marks);
    const deep=marks.filter(p=>p[4]==='#0d3655'||p[4]==='#123d50');
    expect(deep.length).toBeGreaterThan(0);
    for(const p of deep){
      const offset=(Number(p[1])-y)*Math.cos(bend.angle)-(Number(p[0])-x)*Math.sin(bend.angle);
      expect(offset*bend.side).toBeLessThan(0);
    }
  }
});

test('鏡湖出流沿西岸轉彎，各段主槽兩端共用岸線，往返不疊成尖角',()=>{
  const world=new Realm(kingdom,shape as unknown as Shape,terrain,[],()=>inCreek);
  const flow=new Ripples(),clock=new Sun(),party={x:232*SCALE,y:1038.3*SCALE};
  const read=(x:number)=>{
    const all:number[][][]=[];
    const ink={
      beginPath(){all.push([]);return this;},
      moveTo(x:number,y:number){all.at(-1)!.push([x,y]);return this;},
      lineTo(x:number,y:number){return this.moveTo(x,y);},
      fillStyle(){return this;},closePath(){return this;},fillPath(){},fillEllipse(){},
    };
    const view={x:x-195,y:party.y-422,right:x+195,bottom:party.y+422};
    flow.draw(world,view,0,()=>{},()=>{},new RiverLayer(ink as never,clock,party,true));
    return all;
  };
  const beds=read(party.x);
  expect(beds.length).toBeGreaterThan(3);
  for(let i=1;i<beds.length;i++){
    const a=beds[i-1]!,b=beds[i]!;
    expect(a).toHaveLength(4);
    for(const k of [0,1]){
      expect(a[1]![k]).toBeCloseTo(b[0]![k]!,5);
      expect(a[2]![k]).toBeCloseTo(b[3]![k]!,5);
    }
  }
  read(party.x-250);
  expect(read(party.x)).toEqual(beds);
});

test('河岸折返、跨負座標、縮放和白蝕退去，逐筆水光與每幀重查地形一致', () => {
  const waves = new Ripples();
  let calls = 0, old = 0, phase = 0;
  const cell = (x: number, y: number) => x < phase ? '~' : y > phase ? 'b' : '=';
  const realm = { stops: [], ground(x: number, y: number) { calls++; return cell(x, y); } };
  for (let frame = 0; frame < 120; frame++) {
    if (frame === 60) { phase = -2; realm.stops = []; }
    const t = frame / 24, x = -180 + Math.sin(t * 2) * 270, y = -190 + frame;
    const view = { x, y, right: x + (frame === 90 ? 2016 : 390), bottom: y + 740 };
    const expected: number[][] = [], actual: number[][] = [];
    for (let j = Math.floor(y / 58); j * 58 < view.bottom; j++) for (let i = Math.floor(x / 58); i * 58 < view.right; i++) {
      const n = sample(i, j, 5), px = (i + n) * 58, py = (j + sample(i, j, 6)) * 58, wave = Math.sin(t * 1.3 + n * 40);
      if (wave < .1) continue;
      old++;
      if (cell(px / SCALE, py / SCALE) === '=') continue;
      const w = 7 + 11 * sample(i, j, 7);
      expected.push([px + (t * 7 + n * 30) % 14, py + w * .5, w, wave]);
    }
    waves.draw(realm, view, t, (...point) => actual.push(point));
    expect(actual).toEqual(expected);
  }
  expect(calls).toBeLessThan(old / 4);
});

test('含出湖河的各條水道都有順流浪花，退霧前後均不爬上橋面、河岸或白蝕', () => {
  const world = new Realm(kingdom,shape as unknown as Shape,terrain,[],()=>inCreek);
  const ripples = new Ripples();
  const paths = [...world.rivers.lines.slice(0,4),...channels.lines];
  expect(paths).toHaveLength(13);
  for (const mist of [0,4]) {
    world.retreat(mist);
    for (const [index,path] of paths.entries()) {
      let count = 0;
      for (let i=0;i<path.length;i+=8) {
        const x=path[i]![0]*SCALE, y=path[i]![1]*SCALE;
        const view = { x:x-320, y:y-380, right:x+320, bottom:y+380 };
        let budget = 0;
        ripples.draw(world,view,i*.121,()=>{},(m,a,b)=>{
          budget++;
          for (const side of [-1,0,1]) {
            const u = (a-side*m.dy*m.radius)/SCALE, v = (b+side*m.dx*m.radius)/SCALE;
            if (world.ground(u,v)!=='~' || world.fade(u,v)>0) throw Error(`浪頭離開水面 ${u},${v}`);
          }
          const hit = (index<4 ? world.rivers : channels).near(a/SCALE,b/SCALE,1.15);
          if (!hit || hit.line!==(index<4 ? index : index-4)) return;
          if (m.dx*Math.cos(hit.angle)+m.dy*Math.sin(hit.angle)>.95 && m.rate>0) count++;
        });
        expect(budget).toBeLessThanOrEqual(56);
      }
      expect(count,`水系 ${index}，白蝕進度 ${mist}`).toBeGreaterThan(0);
    }
  }
});

test('墨水河上游比入海前的河段多白沫，水面不重疊舊橫波，退霧後露出灰河', () => {
  const world = new Realm(kingdom,shape as unknown as Shape,terrain,[],()=>inCreek);
  const waves = new Ripples();
  function watch(line: number, index: number) {
    const [x,y] = world.rivers.lines[line]![index]!;
    const view={x:x*SCALE-130,y:y*SCALE-160,right:x*SCALE+130,bottom:y*SCALE+160};
    let old = 0, foam = 0, count = 0;
    for (const t of [0,1,2,3]) {
      waves.draw(world,view,t,()=>old++,m=>{count++;foam+=m.foam;});
    }
    expect(old).toBe(0);
    return count ? foam/count : 0;
  }
  expect(watch(0,20)).toBeGreaterThan(watch(0,510));
  const gray = world.rivers.lines[1]!.findIndex(([u,v])=>world.fade(u,v)===1)+30;
  expect(watch(1,gray)).toBe(0);
  world.retreat(4);
  expect(watch(1,gray)).toBeGreaterThan(0);
});

test('銀脊南溪從午後陣雨到退水，洪峰晚到下游；不同流域、隔天和換季各有變化',()=>{
  const world=new Realm(kingdom,shape as unknown as Shape,terrain,[],()=>inCreek);
  const clock=new Sun(), ripples=new Ripples();
  clock.term='first';
  function watch(now:number,line=0,index=12,still=false) {
    const [u,v]=channels.lines[line]![index]!, x=u*SCALE, y=v*SCALE;
    const view={x:x-195,y:y-360,right:x+195,bottom:y+360};
    let nearest=Infinity, local:Water|undefined, count=0;
    clock.now=now;
    ripples.draw(world,view,now,()=>count++,()=>count++,{clock,still,paint:(bed,w)=>{
      const d=Math.hypot(x-bed.x,y-bed.y);
      if (d<nearest) {nearest=d;local=w;}
    }});
    if (still) expect(count).toBe(0); else expect(count).toBeLessThanOrEqual(56);
    expect(nearest).toBeLessThan(SCALE);
    return local!;
  }
  const clear=watch(13), rain=watch(14), peak=watch(14.5), falling=watch(15), late=watch(15.5);
  expect(rain.rain).toBeGreaterThan(.5);
  expect(rain.flood).toBe(0);
  expect(peak.rain).toBe(0);
  expect(peak.level).toBeGreaterThan(falling.level);
  expect(falling.level).toBeGreaterThan(late.level);
  expect(late.level).toBeGreaterThan(clear.level);
  expect(watch(16)).toEqual(clear);
  expect(watch(14.5,0,210).flood).toBe(0);
  expect(watch(15.5,0,210).flood).toBeGreaterThan(late.flood);
  expect(watch(14,2)).toEqual(clear);
  for(let i=0;i<3000;i++)clock.step(100,false,true);
  expect(watch(14)).toEqual(rain);
  for(let i=0;i<3000;i++)clock.step(100,false,false);
  expect(watch(14)).toEqual(clear);
  clock.open(true);
  expect(watch(clock.step(100,true,false),0,12,true)).toEqual(clear);
  clock.term='winter';
  const winter=watch(14);
  clock.term='summer';
  expect(watch(12).level).toBeGreaterThan(clear.level);
  expect(winter.level).toBeLessThan(clear.level);
});
