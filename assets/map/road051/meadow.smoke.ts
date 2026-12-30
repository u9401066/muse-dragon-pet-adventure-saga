import { tileUse } from '../../../src/ui/world/land.ts';
import { afterEach, expect, test } from 'bun:test';
import { giveBack, lend } from '../../../tests/kit/borrow.ts';
import { SCALE as S } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { habitatElevation } from '../../../src/engine/landform/ecology.ts';
import { sun } from '../daylight/sun.ts';
import { plotsAt, cultivated } from '../../maps/route-land/fields.ts';
import { hinterland } from '../../../src/ui/world/hinterland.ts';
import { paintMeadow } from './meadow.ts';

afterEach(giveBack);
function canvas() {
  const ink = new Proxy({ createRadialGradient: () => ({addColorStop() {}}) },
    {get: (o, k) => Reflect.get(o,k) ?? (() => {})});
  lend('document', {createElement: () => ({getContext: () => ink})});
}

test('三燈灣與田邊草叢在兩種畫質下同址，跨磚仍接續，積雪埋住草葉', () => {
  canvas();
  const r = realm(), tile = 512;
  const draw = (X: number, Y: number, density: number, term: 'first'|'winter'|'summer' = 'first') => {
    const fields = plotsAt(r,X,Y,tile).concat(hinterland(r,X,Y,tile));
    const marks: number[][] = [];
    const g = {
      save() {}, restore() {},
      drawImage(_: unknown, sx: number, sy: number, _w: number, _h: number,
        a: number, b: number, w: number, h: number) {
        const x = a+w/2, y = b+h*.56;
        expect(cultivated(fields,x,y)).toBeFalse();
        expect(['.', 't']).toContain(r.ground(x/S,y/S));
        expect(r.verge(x/S,y/S)*S).toBeGreaterThanOrEqual(Math.hypot(w/2,h*.56));
        marks.push([x,y,sx/density,sy/density,w,h]);
      },
    } as unknown as CanvasRenderingContext2D;
    paintMeadow(g,r,X,Y,tile,{},density,term,term,tileUse(r,X,Y));
    return marks;
  };
  const X = 49*tile, Y = 108*tile;
  const coast = draw(X,Y,1);
  expect(coast.length).toBeGreaterThan(70);
  expect(draw(X,Y,1.5)).toEqual(coast);
  const seam = (rows: number[][]) => rows.filter(([x]) => Math.abs(x!-X)<20);
  expect(seam(coast).length).toBeGreaterThan(0);
  expect(seam(draw(X-tile,Y,1))).toEqual(seam(coast));
  const horizontal = (rows:number[][]) => rows.filter(([,y]) => Math.abs(y!-Y)<20);
  expect(horizontal(coast).length).toBeGreaterThan(0);
  expect(horizontal(draw(X,Y-tile,1))).toEqual(horizontal(coast));
  // 山腰的草高隨林線漸降。比較舊界線上下各五十公尺，不讓整片草叢突然矮三分之一。
  const slopeRows = draw(452*S-256,420*S-256,1);
  const meanSpan = (start:number) => {
    const widths = slopeRows.flatMap(([x,y,,,w])=>{
      const z = habitatElevation(x!/S,y!/S);
      return z>=start && z<start+50 ? [w!] : [];
    });
    expect(widths.length).toBeGreaterThan(8);
    return widths.reduce((a,b)=>a+b)/widths.length;
  };
  expect(Math.abs(meanSpan(3100)-meanSpan(3150))).toBeLessThan(10);
  // 箭竹型筆刷與短草混生，換畫質或積雪時不重抽生長位置。低地仍用原有三列草葉。
  const cane=(marks:number[][])=>marks.filter(row=>row[3]===3*52);
  const alpine=(density:number,term:'summer'|'winter')=>draw(735*S-256,470*S-256,density,term);
  const summer=alpine(1,'summer'), bamboo=cane(summer);
  expect(cane(coast)).toHaveLength(0);
  expect(bamboo.length).toBeGreaterThan(10);
  expect(bamboo.length).toBeLessThan(summer.length);
  expect(cane(alpine(1.5,'summer'))).toEqual(bamboo);
  const winter=cane(alpine(1,'winter'));
  expect(winter.length).toBeLessThan(bamboo.length);
  for (const plant of winter) expect(bamboo).toContainEqual(plant);
  const yard = hinterland(r,0,0,80000)[0]!;
  expect(draw(yard.x-256,yard.y-256,1).length).toBeGreaterThan(0);
  expect(draw(575*S-256,425*S-256,1,'winter')).toHaveLength(0);
  // 長明城外三岔口整片草坡畫進地磚。兩種畫質共用同一組林床和蕨叢。
  const fork = (density:number) => {
    const x = 612.85161*S-256, y = 794.43176*S-256;
    const fern = {naturalWidth:170,naturalHeight:129} as HTMLImageElement;
    const litter = {naturalWidth:768,naturalHeight:512} as HTMLImageElement;
    const marks: number[][] = [];
    const g = {
      save() {}, restore() {},
      drawImage(image:unknown,...args:number[]) {
        if (image!==fern && image!==litter) return;
        const [a,b,w,h] = args.slice(-4) as [number,number,number,number];
        const u = (a+w/2)/S, v = (b+h/2)/S;
        expect(r.verge(u,v)*S).toBeGreaterThanOrEqual(Math.hypot(w,h)/2);
        marks.push([Number(image===fern),a,b,w,h]);
      },
    } as unknown as CanvasRenderingContext2D;
    paintMeadow(g,r,x,y,tile,{fern,'ground-litter':litter},density,'first','first',tileUse(r,x,y));
    return marks;
  };
  const slope = fork(1);
  expect(slope.some(([kind]) => kind===1)).toBeTrue();
  expect(slope.some(([kind]) => kind===0)).toBeTrue();
  expect(fork(1.5)).toEqual(slope);
});

test('溪岸和乾坡的草叢隨水分變化，霧林邊緣四種草木跨磚相接', () => {
  canvas();
  const r = realm(), tile = 512;
  const art = Object.fromEntries(['reed','fern','tea','lily','rock-a','rock-b']
    .map(key=>[key,{key,naturalWidth:170,naturalHeight:129} as unknown as HTMLImageElement]));
  const patch = (u:number,v:number,density=1) => {
    const X=u*S-tile/2,Y=v*S-tile/2;
    const plants:{key:string;x:number;y:number}[]=[];
    const g = {
      save() {},restore() {},
      drawImage(image:{key?:string},a:number,b:number,w:number,h:number) {
        if (!image.key || image.key.startsWith('rock-')) return;
        const x=a+w/2, y=b+h*.73, z=habitatElevation(x/S,y/S);
        if (image.key==='tea') expect(z>120 && z<2310).toBeTrue();
        if (image.key==='fern') expect(z).toBeLessThan(2600);
        if (image.key==='lily') expect(z).toBeLessThan(2400);
        plants.push({key:image.key,x,y});
      },
    } as unknown as CanvasRenderingContext2D;
    paintMeadow(g,r,X,Y,tile,art,density,'summer','summer',tileUse(r,X,Y));
    return plants;
  };
  const bank=patch(340,702),dry=patch(600,353),grass=patch(780,790),cloud=patch(505.71,534.9);
  const count=(plants:typeof bank,key:string)=>plants.filter(p=>p.key===key).length;
  expect(count(bank,'reed')).toBeGreaterThan(0);
  expect(count(bank,'fern')).toBeGreaterThan(count(dry,'fern'));
  expect(count(dry,'reed')).toBeGreaterThan(count(dry,'lily'));
  expect(count(grass,'lily')).toBeGreaterThan(count(dry,'lily'));
  expect(count(grass,'reed')).toBeGreaterThan(count(grass,'fern'));
  expect(new Set(cloud.map(p=>p.key))).toEqual(new Set(['tea','fern','reed','lily']));
  expect(count(cloud,'tea')).toBeGreaterThan(count(grass,'tea'));
  const seam=(plants:typeof bank)=>plants.filter(p=>Math.abs(p.x-(505.71*S+tile/2))<20);
  expect(seam(cloud).length).toBeGreaterThan(0);
  expect(seam(patch(505.71+tile/S,534.9,1.5))).toEqual(seam(cloud));
});

test('霧林雪緣只埋住原有草石，海風漸強時蕨葉與落葉分批退去', () => {
  canvas();
  const r = realm(), X = 505.71*S-256, Y = 534.9*S-256;
  const art = Object.fromEntries(['reed','fern','tea','rock-a','rock-b','lily','ground-litter']
    .map(key=>[key,{key,naturalWidth:170,naturalHeight:129} as unknown as HTMLImageElement]));
  const draw = (coast:number) => {
    const marks = new Set<string>();
    const g = {
      save() {}, restore() {},
      drawImage(image:{key?:string},...args:number[]) {
        marks.add([image.key??'草',...args.slice(-4)].join('/'));
      },
    } as unknown as CanvasRenderingContext2D;
    paintMeadow(g,r,X,Y,512,art,1,'first','first',{...tileUse(r,X,Y),shore:()=>coast});
    return marks;
  };
  const before = sun.story;
  try {
    sun.story = [];
    const dry = draw(0);
    const leaves = (n:number) => [...draw(n)].filter(k=>k.startsWith('fern/')||k.startsWith('tea/')||k.startsWith('ground-litter/')).length;
    expect(draw(.000001)).toEqual(dry);
    expect(leaves(0)).toBeGreaterThan(leaves(.5));
    expect(leaves(.5)).toBeGreaterThan(0);
    expect(leaves(1)).toBe(0);
    sun.story = [{id:'g3-mill-snow-ground',lying:true,where:[{name:'霧林',at:[505.71,518.9],r:14}]}];
    const snow = draw(0);
    expect(snow.size).toBeGreaterThan(0);
    expect(snow.size).toBeLessThan(dry.size);
    expect([...snow].filter(key=>!dry.has(key))).toEqual([]);
  } finally { sun.story = before; }
});
