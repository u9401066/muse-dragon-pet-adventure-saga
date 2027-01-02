import { afterEach, beforeEach, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../../../scripts/webp.ts';
import { spans } from '../../../src/engine/bridges.ts';
import { approaches } from '../../../src/engine/creeks.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';
import { HALF, SCALE as S } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { roadFile } from '../../../src/ui/road/art.ts';
import { Ground, TILE, tileUse, type Art, type Growth } from '../../../src/ui/world/land.ts';
import { LOOK } from '../../../src/ui/world/land-art.ts';
import { giveBack, lend } from '../../../tests/kit/borrow.ts';
import { cultivated, plotsAt } from '../../maps/route-land/fields.ts';
import { footprint } from '../../maps/turns/footprint.ts';
import { roadSurface } from './surface.ts';
import { storyBend } from './bends.ts';
import { sun } from '../daylight/sun.ts';
import { shoulders } from './shoulder.ts';
import { PER_METER } from '../scale.ts';
import { vergePlants } from './verge.ts';

const r = realm();
const art = Object.fromEntries(['reed','tea','fern','lily','rock-a','rock-b','ground-litter'].map(key => {
  const [naturalWidth,naturalHeight] = dimensions(readFileSync(roadFile(key)))!;
  return [key,{naturalWidth,naturalHeight}];
})) as Art;
const ground: Ground = Object.assign(Object.create(Ground.prototype), {realm:r,art});
const { lane:road, path:trail } = roadSurface(r);

beforeEach(() => lend('Path2D',class { moveTo() {} lineTo() {} closePath() {} }));
afterEach(giveBack);

// 走實際地磚的全路取樣和圖集裁切流程，記錄新添的低草、礫石和枯枝。
function draw(X: number, Y: number, images = art, open?: number) {
  const plots: Growth[] = [];
  let x = 0, y = 0, flip = false;
  const brush = {
    save() {}, restore() {}, scale() { flip = true; },
    translate(a:number,b:number) { x=a; y=b; flip=false; },
    drawImage(_:unknown, u:number, v:number, _w:number, _h:number, _x:number, _y:number, w:number, h:number) {
      plots.push({key:'枯葉'+(u/256+v/128*3),x,y,w,h,flip});
    },
  } as unknown as CanvasRenderingContext2D;
  const verge = shoulders(brush,r,() => LOOK[1]!,'',() => {});
  ground['along'](road,X,Y,10,verge.collect);
  ground['along'](trail,X,Y,10,verge.trail);
  const use = tileUse(r,X,Y);
  if (open !== undefined) use.wild=()=>open;
  verge.grow({X,Y,tile:TILE,art:images,road,trail,white:'first',use,
    stamp(key,x,y,w,h,flip) { plots.push({key,x,y,w,h,flip}); }});
  return plots;
}
const around = (u:number,v:number) => draw(u*S-TILE/2,v*S-TILE/2);

test('沿大路走到林間與三燈灣，路肩長出在地草石，跨磚與折返仍是同一叢', () => {
  const grove = around(485.13,778.28), shore = around(521,1153.25);
  expect(grove.some(a => a.key==='fern')).toBeTrue();
  expect(grove.some(a => a.key==='tea')).toBeTrue();
  expect(grove.some(a => a.key.startsWith('枯葉'))).toBeTrue();
  expect(shore.some(a => a.key==='reed')).toBeTrue();
  expect(shore.some(a => a.key.startsWith('rock-'))).toBeTrue();
  expect(around(...r.k.center.at)).toHaveLength(0);
  const fork = around(612.85161,794.43176);
  expect(fork.some(a => a.key==='fern' || a.key==='lily')).toBeTrue();
  expect(fork.some(a => a.key.startsWith('枯葉'))).toBeTrue();
  expect(around(485.13,778.28)).toEqual(grove);
  expect(draw(485*S,778*S,{})).toHaveLength(0);
  let count = 0;
  for (const [u,v] of [[485.13,778.28],[521,1153.25],[748.99,701.23]] as const) {
    const X = Math.round(u*S/TILE)*TILE, Y = Math.floor(v*S/TILE)*TILE;
    const seam = (a:Growth) => Math.abs(a.x-X)<a.w/2;
    const left = draw(X-TILE,Y).filter(seam);
    expect(draw(X,Y).filter(seam)).toEqual(left);
    count += left.length;
  }
  expect(count).toBeGreaterThan(0);
});

test('沿路逐叢看主株和伴生草，林緣蕨與山茶混生，向陽草坡有芒草配百合', () => {
  const pairs = (u:number,v:number) => {
    const X=u*S-TILE/2, Y=v*S-TILE/2;
    const view={X,Y,tile:TILE,art,road,trail,white:'first' as const,use:tileUse(r,X,Y)};
    const found=new Set<string>();
    for (const line of [road,trail]) ground['along'](line,X,Y,10,(x,y,n,angle)=>{
      if (!view.use.near(x,y,104)) return;
      const point=[{x,y,n,nx:-Math.sin(angle),ny:Math.cos(angle)}];
      const plants=vergePlants(r,view,line===road?point:[],line===trail?point:[]);
      const herbs=plants.filter(p=>p.frame===undefined && !p.key.startsWith('rock-'));
      if (herbs.length===2) found.add(herbs.map(p=>p.key).sort().join('+'));
    });
    return found;
  };
  expect(pairs(485.13,778.28)).toContain('fern+tea');
  expect(pairs(748.99,701.23)).toContain('lily+reed');
});

test('路緣只留低芽細石，避開車轍、橋臺、田埂、故事圈與水面', () => {
  const coast = approaches(r).find(q => q.id===41)!;
  const paths = storyBend(r,coast);
  const farms = plotsAt(r,0,0,80000);
  const bridges = spans(r);
  let edge = 0;
  for (const [u,v] of [[612.85161,794.43176],[485.13,778.28],[521,1153.25],[610,752],[631,380],
    ...bridges.slice(0,4).map(b => [b.x/S,b.y/S] as const)] as const) {
    for (const a of around(u,v)) {
      const x = a.x, y = a.y-a.h/2, room = Math.hypot(a.w,a.h)/2;
      const wide = ((road.near(x/S,y/S,3)?.d ?? 3)-HALF.road)*S-room;
      const thin = ((trail.near(x/S,y/S,3)?.d ?? 3)-HALF.trail)*S-room;
      expect(wide).toBeGreaterThanOrEqual(-8);
      expect(thin).toBeGreaterThanOrEqual(-6);
      if (Math.min(wide,thin)<0) {
        expect(a.key.startsWith('rock-')).toBeTrue();
        expect(a.h).toBeLessThanOrEqual(13);
        edge++;
      }
      expect(footprint(a)).toBeNull();
      expect(r.dryLand(x/S,y/S,room/S)).toBeTrue();
      expect(inCreek(x/S,y/S,room/S)).toBeFalse();
      expect(cultivated(farms,x,y)).toBeFalse();
      expect(bridges.some(b => Math.abs((x-b.x)*b.c+(y-b.y)*b.s)<b.span/2+room &&
        Math.abs((y-b.y)*b.c-(x-b.x)*b.s)<72+room)).toBeFalse();
      expect(Math.hypot(x-coast.spot.at[0]*S,y-coast.spot.at[1]*S)).toBeGreaterThanOrEqual(31+room);
      for (const line of [coast.bed,paths])
        expect(line.some(p => Math.hypot(x-p.x,y-p.y)<p.radius+room)).toBeFalse();
    }
  }
  expect(edge).toBeGreaterThan(0);
});

test('石磨鎮往穀殼橋，雪蓋過草叢不會沿路冒出一排新石頭', () => {
  const before = sun.story;
  try {
    sun.story = [];
    const clear = around(579.28,647.65);
    sun.story = [{id:'g3-mill-snow-ground',lying:true,where:[{name:'石磨鎮',at:[575,632],r:14}]}];
    const snow = around(579.28,647.65);
    const rocks = (plants:Growth[]) => plants.filter(p=>p.key.startsWith('rock-'));
    expect(snow.length).toBeGreaterThan(0);
    expect(snow.length).toBeLessThan(clear.length);
    expect(rocks(snow).length).toBeGreaterThan(0);
    for (const plant of snow) expect(clear).toContainEqual(plant);
  } finally { sun.story = before; }
});

test('城門外的路肩從淨空漸漸長出草石，不在第一個可種的位置整排冒出來', () => {
  const count = (open:number) => draw(485.13*S-TILE/2,778.28*S-TILE/2,art,open).length;
  expect(count(0)).toBe(0);
  expect(count(.000001)).toBe(0);
  expect(count(.125)).toBeGreaterThan(0);
  expect(count(.125)).toBeLessThan(count(.25));
});

test('糧車橋和林間岔路的泥砂筆觸沿里程接回，換磚時不挪動，也不穿過水面', () => {
  const paint = new Proxy({createRadialGradient:()=>({addColorStop(){}})}, {
    get:(obj,k)=>Reflect.get(obj,k) ?? (()=>{}),
  });
  lend('document',{createElement:()=>({getContext:()=>paint})});
  const humus={naturalWidth:512,naturalHeight:512} as HTMLImageElement;
  const marks=(X:number,Y:number,first:boolean) => {
    const seen:number[][]=[];
    let loc:number[]=[];
    const brush={
      save(){},restore(){},scale(){},
      transform(_c:number,_s:number,nx:number,ny:number,x:number,y:number){
        loc=[x,y,nx,ny];
      },
      globalAlpha:1,
      drawImage(_image:unknown,...crop:number[]){
        const [x,y,nx,ny]=loc as [number,number,number,number];
        const [, , , , , top, w, h]=crop as [number,number,number,number,number,number,number,number];
        if (w===48) {
          const a=(x+nx*(top+h/2))/S,b=(y+ny*(top+h/2))/S;
          expect(r.dryGround(a,b,.65)).toBeTrue();
          expect(inCreek(a,b,.65)).toBeFalse();
        }
        if (Math.abs(x-X-(first?TILE:0))<22) seen.push([...loc,...crop,brush.globalAlpha]);
      },
    } as unknown as CanvasRenderingContext2D;
    const verge=shoulders(brush,r,()=>LOOK[1]!,'',()=>{});
    ground['along'](road,X,Y,10,verge.collect);
    verge.grow({X,Y,tile:TILE,art:{'ground-humus':humus},road,trail,white:'first',use:tileUse(r,X,Y),stamp(){}});
    return seen;
  };
  for(const [a,b] of [[575.15,710.25],[212.873,825.34]] as const) {
    const x=a*S, y=b*S-TILE/2;
    const left=marks(x-TILE,y,true);
    expect(left.length).toBeGreaterThan(2);
    expect(marks(x,y,false)).toEqual(left);
    expect(marks(x-TILE,y,true)).toEqual(left);
  }
  // 十景 01、09。量實際畫出的壓痕中心，保留車輪旁的泥砂與排水溝。
  expect(2*HALF.road*S/PER_METER).toBeCloseTo(2.46);
  for(const [a,b] of [[598.64,830.43],[766.8,1130]] as const){
    const at=road.near(a,b,4)!.at;
    const x=at[0]*S,y=at[1]*S-TILE/2;
    const seam=marks(x,y,false);
    expect(marks(x-TILE,y,true)).toEqual(seam);
    const pair=new Map<string,number[]>();
    let drains=0;
    for(const mark of seam){
      const [, , , , , top, , , , v, , h]=mark;
      if(top===144)drains++;
      if(top!==96)continue;
      const key=mark[0]+'/'+mark[1];
      pair.set(key,[...pair.get(key)??[],v!+h!/2]);
    }
    const both=[...pair.values()].filter(p=>p.length===2);
    expect(both.length).toBeGreaterThan(0);
    for(const [left,right] of both)expect((right!-left!)/PER_METER).toBeCloseTo(1.2);
    expect(drains).toBeGreaterThan(0);
  }
});

test('北倉雪槽的壓雪跨過四磚交點，融雪帶兩側深淺有別，夏季才露出原路面', () => {
  const paint=new Proxy({createRadialGradient:()=>({addColorStop(){}})}, {
    get:(obj,k)=>Reflect.get(obj,k) ?? (()=>{}),
  });
  lend('document',{createElement:()=>({getContext:()=>paint})});
  const humus={naturalWidth:512,naturalHeight:512} as HTMLImageElement;
  const snow=(X:number,Y:number,white:'summer'|'winter'='winter')=>{
    const seen:{x:number;y:number;offset:number;alpha:number;ink:number;w:number;h:number}[]=[];
    let x=0,y=0;
    const brush={
      save(){},restore(){},scale(){},globalAlpha:1,
      transform(_c:number,_s:number,_nx:number,_ny:number,u:number,v:number){x=u;y=v;},
      drawImage(sheet:HTMLCanvasElement,ink:number,_sy:number,_sw:number,sh:number,
        _left:number,top:number,w:number,h:number){
        // 壓雪是一排獨立的筆刷。泥土、碎石、草和車轍在另一張圖集。
        if(sh===48 && sheet.height===sh) seen.push({x,y,offset:top+h/2,alpha:brush.globalAlpha,ink,w,h});
      },
    } as unknown as CanvasRenderingContext2D;
    const verge=shoulders(brush,r,()=>LOOK[0]!,'',()=>{});
    ground['along'](road,X,Y,10,verge.collect);
    verge.grow({X,Y,tile:TILE,art:{'ground-humus':humus},road,trail,white,use:tileUse(r,X,Y),stamp(){}});
    return seen;
  };
  const X=60*TILE,Y=38*TILE;
  const atCorner=(x:number,y:number)=>snow(x,y).filter(p=>Math.hypot(p.x-X,p.y-Y)<32);
  const marks=atCorner(X,Y);
  expect(marks.some(p=>Math.abs(p.offset)<5)).toBeTrue();
  expect(marks.some(p=>p.offset>35)).toBeTrue();
  expect(marks.some(p=>p.offset< -35)).toBeTrue();
  for(const x of [X-TILE,X]) for(const y of [Y-TILE,Y]) expect(atCorner(x,y)).toEqual(marks);
  for(const {offset,w,h} of marks) {
    expect(Math.hypot(Math.abs(offset)+h/2,w/2)).toBeLessThan(58);
    if(Math.abs(offset)>5) expect(Math.abs(offset)-h/2).toBeGreaterThan(22);
  }
  expect(snow(X,Y,'summer')).toHaveLength(0);
  const thaw=snow(620.04*S-TILE/2,460.13*S-TILE/2);
  const banks=thaw.filter(p=>Math.abs(p.offset)>35);
  expect(banks.some(p=>p.alpha>.4)).toBeTrue();
  expect(banks.some(p=>p.alpha<.3)).toBeTrue();
});
