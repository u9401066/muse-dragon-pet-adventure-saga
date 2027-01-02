import { EventEmitter } from 'node:events';
import { pace, rich, setRich } from '../../../src/ui/world/fx/level.ts';
import { mountVista, northOffset } from './vista.ts';
import { townTrees } from '../../ref/resolution083/forest/towns.ts';
import { readFileSync } from 'node:fs';
import { DRIFT, hillsOf, onRoute, openings, passes, PASS, ridgeSpacing, ridgeWidth, RISE, shadeBounds, streetShadow, traverse } from './foothills.ts';
import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { sceneryKeys, scenerySheets, townKey, towns } from '../millstone/scenery.ts';
import { dimensions } from '../../../scripts/webp.ts';
import { scaledTree, streetRoot } from '../millstone/contact.ts';
import { cleared } from '../streets/index.ts';
import { fringe } from '../verge/fringe.ts';
import { townSpecies } from './grove.ts';
import { BED, NORTH, SIDE, SKYLINE, SOUTH, outcrop, outskirts } from './terrain.ts';
import { vistas } from './vistas.ts';

test('城邊只擴畫面，原來的道路、河道與出入口仍對齊，含暑假地圖', () => {
  const zones = files.map(file => zoneSchema.parse(file));
  for (const [id, [url, focus]] of Object.entries(vistas)) {
    const zone = zones.find(z => z.id === id)!;
    expect(url).toBeTruthy();
    expect(focus).toBeGreaterThan(0);
    expect(focus).toBeLessThan(1);
    const before = JSON.stringify(zone);
    const { floor, scale, high, parts } = outskirts(zone);
    const cell = TILE * scale;
    // 每格的像素不低於外框加寬以前；每一塊都在手機畫得出來的大小以內，合起來剛好蓋滿
    expect(cell).toBe(Math.min(96, Math.floor(4096 / Math.max(zone.rows[0]!.length + 4, zone.rows.length + 10))));
    expect(Math.max(...parts.flatMap(p => [p.w, p.h]))).toBeLessThan(2700);
    expect(high).toBe(BED + zone.rows.length + SOUTH);
    expect(Math.max(...parts.map(p => p.x + p.w))).toBe(floor.rows[0]!.length * cell);
    expect(Math.max(...parts.map(p => p.y + p.h))).toBe(high * cell);
    expect(floor.rows.slice(0, BED).every(row => row === floor.rows[BED])).toBe(true);
    const loaded = new Set(sceneryKeys(zone.id));
    expect([...loaded].filter(k => k.startsWith('town-sky-'))).toEqual(['town-sky-' + id]);
    const used = new Set<string>();
    for (const [r, row] of zone.rows.entries()) {
      expect(floor.rows[r+BED]).toBe(row[0]!.repeat(SIDE) + row + row.at(-1)!.repeat(SIDE));
      for (const [c, tile] of [...row].entries()) {
        if (tile === '#' && zone.water === 'sea' && zone.rows[r+1]?.[c] === '~') {
          expect(outcrop(zone, c, r)?.id).toBe('basalt');
        }
        if (tile === '#' || tile === 'T') used.add('town-' + outcrop(zone, c, r)!.id);
      }
    }
    expect([...used].filter(k => !loaded.has(k))).toEqual([]);
    expect(floor.objects.map(o => [o.at[0]-SIDE, o.at[1]-BED])).toEqual(zone.objects.map(o => o.at));
    expect(JSON.stringify(zone)).toEqual(before);
  }
});

test('石磨鎮退霧後，糧倉後方有林帶、低岩與通向遠景的缺口', () => {
  const zone = files.map(file => zoneSchema.parse(file)).find(z => z.id === 'millstone')!;
  const ridge = Array.from({length: 16}, (_, c) => outcrop(zone, c, 1)!);
  expect(new Set(ridge.map(o => o.id)).size).toBeGreaterThanOrEqual(4);
  expect(ridge.filter(o => o.id === 'marble').length).toBeLessThan(8);
  for (const c of [10, 11]) {
    expect(ridge[c]!.id).toBe(c === 10 ? 'marble' : 'tea');
    expect(ridge[c]!.width).toBeLessThan(80);
  }
});


test('三城的中景不伸進路面，鏡頭平移與減少動態都保留北口淨寬', () => {
  const route = files.map(file => zoneSchema.parse(file)).filter(z => onRoute(z.id));
  expect(route.map(z => z.id).sort()).toEqual(['everlight', 'millstone', 'three-lamps-harbor']);
  expect(Math.max(PASS, RISE)).toBeLessThan((NORTH - SKYLINE) * TILE);
  for (const z of route) {
    const width = z.rows[0]!.length * TILE;
    const gaps = openings(z.rows[0]!);
    const apron = (ridgeWidth(z) - width) / 2;
    if (z.id === 'three-lamps-harbor') {
      expect(gaps).toEqual([{ left: 8 * TILE - DRIFT, right: 10 * TILE + DRIFT }]);
    } else expect(gaps).toEqual([]);
    expect(Math.ceil(ridgeWidth(z) * 1.5)).toBeLessThan(4096);
    for (const centre of [-100, width / 4, width / 2, width, width + 100]) {
      expect(traverse(centre,width,true)).toBe(-apron);
      const x = traverse(centre,width,false);
      expect(x).toBeLessThanOrEqual(-SIDE * TILE);
      expect(x + ridgeWidth(z)).toBeGreaterThanOrEqual(width + SIDE * TILE);
      for (const gap of gaps) {
        expect(x + apron + gap.left).toBeLessThanOrEqual(gap.left + DRIFT);
        expect(x + apron + gap.right).toBeGreaterThanOrEqual(gap.right - DRIFT);
      }
    }
  }
});

test('長明城北面岩溝和林帶交錯，坡腳都落在不可走的兩列', () => {
  const zone = files.map(file => zoneSchema.parse(file)).find(z => z.id === 'everlight')!;
  for (const r of [0,1]) {
    const row = [...zone.rows[r]!].map((_,c) => outcrop(zone,c,r)!);
    expect(new Set(row.map(shape => shape.id)).size).toBeGreaterThan(3);
    expect(row.every(s => s.y <= 2*TILE && s.y >= 0)).toBe(true);
  }
});

test('每座城都有一幅長卷，晚鐘號保留開闊海面，陸地的山腳只用本地素材', () => {
  const zones = files.map(file => zoneSchema.parse(file));
  const names = zones.map(z => z.id).sort();
  expect(Object.keys(towns).sort()).toEqual(names);
  expect(Object.keys(vistas).sort()).toEqual(names);
  expect(new Set(Object.values(vistas).map(([url]) => url)).size).toBe(11);
  for (const zone of zones) {
    const keys = new Set(sceneryKeys(zone.id));
    if (zone.water === 'sea') expect(keys.has('town-tideline')).toBe(true);
    if (!zone.water && zone.rows.some(row => row.includes('~'))) {
      for (const bank of ['a', 'b', 'c']) expect(keys.has('town-bank-' + bank)).toBe(true);
    }
    if (zone.ground === 'snow') expect(keys.has('town-fir-snow')).toBe(true);
    const ridge = hillsOf(zone);
    if (zone.id === 'evening-bell') {
      expect(ridge).toBeUndefined();
      continue;
    }
    expect(ridge).toBeDefined();
    expect(Math.ceil(ridgeWidth(zone)*1.5)).toBeLessThanOrEqual(4096);
    for (const key of [...ridge!.roofs, ...ridge!.trees, ridge!.rocks]) {
      if (key) expect(keys.has('town-' + key)).toBe(true);
    }
  }
});

test('全區主路兩側留出淨寬，路南的岩塊和矮灌木不蓋到路心', () => {
  const lane = (t?: string) => t === '=' || t === ':' || t === 'B';
  for (const zone of files.map(file => zoneSchema.parse(file))) {
    for (const [r, row] of zone.rows.entries()) for (const [c,t] of [...row].entries()) {
      if (t !== '#' && t !== 'T') continue;
      const {x, y, width, id} = outcrop(zone, c, r)!;
      if (lane(row[c-1])) expect(x - width/2).toBeGreaterThanOrEqual(c*TILE - 6);
      if (lane(row[c+1])) expect(x + width/2).toBeLessThanOrEqual((c+1)*TILE + 6);
      if (lane(zone.rows[r-1]?.[c])) {
        const height = width * (towns[zone.id]!.ledges?.some(k => k === id) ? .56 : 1);
        expect(y - height).toBeGreaterThanOrEqual(r*TILE);
      }
    }
  }
});

test('各鎮北緣的坡道對齊出入口，河口與海面不長出陸路', () => {
  let count = 0;
  for (const file of files) {
    const zone = zoneSchema.parse(file), row = zone.rows[0]!;
    const centres = passes(zone);
    if (zone.id === 'crossroads-inn') expect(centres).toEqual([11*TILE, 19*TILE]);
    for (const x of centres) {
      expect(row.slice(x / TILE - 1, x / TILE + 1)).toBe('==');
      expect(x - 1.5*TILE).toBeGreaterThanOrEqual(0);
      expect(x + 1.5*TILE).toBeLessThanOrEqual(row.length*TILE);
      count++;
    }
  }
  expect(count).toBe(15);
});

test('各城街樹與郊林按原圖放大，偏冠翻面仍對準原根心，路旁留白且雙倍畫質足夠', () => {
  const sizes = new Map<string, [number, number]>(), grown = {street:0, outskirts:0};
  const noop = () => {};
  const ink = {beginPath:noop, ellipse:noop, fill:noop, fillRect:noop, moveTo:noop,
    quadraticCurveTo:noop, stroke:noop, createLinearGradient:() => ({addColorStop:noop})} as unknown as CanvasRenderingContext2D;
  for (const file of files) {
    const zone = zoneSchema.parse(file), map = cleared(zone);
    const check = (shape: Parameters<typeof scaledTree>[1], layer: 'street' | 'outskirts') => {
      if (!townSpecies(shape.id)) return shape;
      const key = townKey('town-'+shape.id, zone.ground === 'snow');
      if (!sizes.has(key)) sizes.set(key, dimensions(readFileSync(scenerySheets[key]!.url!))!);
      const [width, height] = sizes.get(key)!;
      const tree = scaledTree(layer === 'street' ? map : zone, shape, {width,height}, layer);
      const [, , center, bottom] = streetRoot(shape.id);
      const extra = tree.width - shape.width;
      expect(tree.x + (center-.5)*extra*(shape.flip ? -1 : 1)).toBeCloseTo(shape.x, 6);
      expect(tree.y + (bottom-.96)*extra*height/width).toBeCloseTo(shape.y, 6);
      expect(tree.width*2).toBeLessThanOrEqual(width);
      if (extra > 1) grown[layer]++;
      if (extra > 0 && layer === 'street') {
        const covered = map.objects.filter(({at:[c,r],size:[w,h]=[1,1]}) => {
          const x = (c+w/2)*TILE, y = (r+h)*TILE - 3;
          return Math.abs(x-tree.x) < tree.width/2 && y < shape.y-6 && y > tree.y - .96*tree.width*height/width;
        });
        expect(covered.map(o => o.id), map.id).toEqual([]);
      }
      return tree;
    };
    for (const [r,row] of map.rows.entries()) for (const [c,t] of [...row].entries()) {
      if (t !== 'T' && t !== '#') continue;
      const tree = check(outcrop(map,c,r)!, 'street');
      if (/[=:B]/.test(row[c-1] ?? '')) expect(tree.x - tree.width/2).toBeGreaterThanOrEqual(c*TILE - 6.001);
      if (/[=:B]/.test(row[c+1] ?? '')) expect(tree.x + tree.width/2).toBeLessThanOrEqual((c+1)*TILE + 6.001);
    }
    fringe(ink, zone, BED, SOUTH, noop, (id,x,y,width,foot,flip) => {
      if (foot === .96) check({id,x,y,width,flip}, 'outskirts');
    }, SIDE);
  }
  expect(grown.street).toBeGreaterThan(2000);
  expect(grown.outskirts).toBeGreaterThan(8000);
});

test('城邊街樹的斜影從根心落下，晴天與雪地都不在舊地圖邊界切斷', () => {
  const sizes = new Map<string,[number,number]>();
  let outside = 0;
  for (const file of files) for (const winter of [false,true]) {
    const zone = zoneSchema.parse(file);
    if (winter) zone.ground = 'snow';
    const map = cleared(zone), box = shadeBounds(map);
    const w = map.rows[0]!.length*TILE, h = map.rows.length*TILE;
    expect(box.x).toBeGreaterThanOrEqual(-SIDE*TILE);
    expect(box.x + box.width).toBeLessThanOrEqual(w + SIDE*TILE);
    expect(box.y + box.height).toBeLessThanOrEqual(h + SOUTH*TILE);
    for (const [r,row] of map.rows.entries()) for (const [c,t] of [...row].entries()) {
      if (t !== 'T' && t !== '#') continue;
      const shape = outcrop(map,c,r)!;
      if (!towns[map.id]!.trees.some(id=>id===shape.id)) continue;
      const key = townKey('town-'+shape.id, map.ground==='snow');
      if (!sizes.has(key)) sizes.set(key, dimensions(readFileSync(scenerySheets[key]!.url!))!);
      const [width,height] = sizes.get(key)!;
      const tree = scaledTree(map,shape,{width,height},'street'), tall = tree.width*height/width;
      const [a,,lean,fall,x,y] = streetShadow(tree,tall);
      const [,,center,bottom] = streetRoot(tree.id), dy = (bottom-.96)*tall;
      expect(x+a*(center-.5)*tree.width+lean*dy).toBeCloseTo(tree.x+(tree.flip?-1:1)*(center-.5)*tree.width,6);
      expect(y+fall*dy).toBeCloseTo(tree.y+dy,6);
      for (const v of [-.96*tall,.04*tall]) {
        const left=x+lean*v-tree.width/2, right=left+tree.width, row=y+fall*v;
        expect(left).toBeGreaterThanOrEqual(box.x+4);
        expect(right).toBeLessThanOrEqual(box.x+box.width-4);
        expect(row).toBeGreaterThanOrEqual(box.y+4);
        expect(row).toBeLessThanOrEqual(box.y+box.height-4);
        if (left<0 || right>w || row>h) outside++;
      }
    }
  }
  expect(outside).toBeGreaterThan(0);
});

test('城邊的高樹和岩壁不連排重複，草地正前方換成矮林和低石', () => {
  for (const file of files) {
    const z = zoneSchema.parse(file);
    for (const [r,row] of z.rows.entries()) for (const [c,mark] of [...row].entries()) {
      if (mark !== 'T' && mark !== '#') continue;
      const plant = outcrop(z,c,r)!;
      if (z.rows[r-1]?.[c] === '.') {
        const low = towns[z.id]!.ledges?.some(k => k === plant.id);
        const height = plant.width * (low ? .56 : 1.1);
        expect(plant.y - .96*height).toBeGreaterThan((r-.5)*TILE);
      }
      if (plant.width < 70) continue;
      for (const [x,y] of [[c-1,r],[c,r-1]] as const) {
        if (!/[#T]/.test(z.rows[y]?.[x] ?? '')) continue;
        const near = outcrop(z,x,y)!;
        if (near.width >= 70) expect(plant.id).not.toBe(near.id);
      }
    }
  }
});

test('山稜疏密前後錯開，接縫不動，短長株距都不擠成一團',()=>{
  for(const file of files){
    const z=zoneSchema.parse(file),width=ridgeWidth(z);
    if(!hillsOf(z))continue;
    for(const front of [false,true]){
      const x=ridgeSpacing(z,front);
      expect(x(0)).toBeCloseTo(0,6);
      expect(x(width)).toBeCloseTo(width,6);
      let lo=1,hi=1;
      for(let i=-13;i<width+36;i+=11){
        for(const gap of front?[24,41]:[14,25]){
          const ratio=(x(i+gap)-x(i))/gap;
          lo=Math.min(lo,ratio);
          hi=Math.max(hi,ratio);
        }
      }
      expect(lo).toBeGreaterThan(.5);
      expect(lo).toBeLessThan(.8);
      expect(hi).toBeGreaterThan(1.2);
      expect(hi).toBeLessThan(1.55);
    }
  }
});

test('走遍城內、屋後、山稜和北口，重複烘圖不多算樹，城鎮配方也不借用野外編號',()=>{
  const table=readFileSync(import.meta.dir+'/../../ref/resolution083/forest/towns.tsv','utf8').trimEnd().split('\n').slice(1);
  const recorded:string[]=[];
  for(const snow of [false,true]){
    const {rows,trees}=townTrees(snow);
    expect(rows.length).toBe(files.length);
    expect(trees.length).toBeGreaterThan(20000);
    expect(trees.some(([,kind,file,x,foot])=>kind==='banyan' && file.endsWith('/banyan.webp') && x===.48 && foot===.914)).toBe(true);
    expect(trees.every(([n,,file])=>n>=0x80000000 && n<0xd0000000 && file.startsWith('assets/'))).toBe(true);
    expect(new Set(trees.map(([n])=>n)).size).toBe(trees.length);
    recorded.push(...rows.map(r=>r.join('\t')));
  }
  expect(recorded).toEqual(table);
});

const northernZones = files.map(f => zoneSchema.parse(f));
test('城北多看兩格，轉向及換大按鈕時保留腳下空間，向南走平順回到街景', () => {
  expect(northOffset(120,844,150)).toBe(35 + 2*TILE);
  expect(northOffset(120,390,150)).toBe(35);
  for (const h of [568,640,844,915]) for (const below of [150,180]) {
    let previous = 35;
    for (let y = 10*TILE; y >= 0; y--) {
      const offset = northOffset(y,h,below);
      expect(offset).toBeGreaterThanOrEqual(previous);
      expect(offset - previous).toBeLessThan(.43);
      expect(h/2 + offset + 64).toBeLessThanOrEqual(h-below);
      previous = offset;
    }
  }
});

/** 使用實際城鎮地圖和掛景流程，長卷已由進場流程備妥。 */
function northernStreet(id: string, still = false) {
  const zone = northernZones.find(z => z.id === id)!;
  const events = new EventEmitter();
  const worldView = {width: 390, centerX: 214, y: -337};
  const camera = Object.assign(new EventEmitter(), { width: 780, worldView });
  class Image {
    width = 2172;
    displayWidth = this.width;
    displayHeight = 354;
    constructor(public x: number, public y: number) {}
    setOrigin() { return this; }
    setDepth() { return this; }
    setScrollFactor() { return this; }
    setScale(k: number) { return this.setDisplaySize(this.width*k, 354*k); }
    setDisplaySize(w: number, h: number) { this.displayWidth = w; this.displayHeight = h; return this; }
  }
  const frames = new Map<string,Image>();
  const scene = {
    cameras: { main: camera }, events, sys: {settings: {data: {still}}}, scale: {width: camera.width},
    textures: {exists: (key: string) => !key.startsWith('town-sky-')},
    add: { image(x: number, y: number, key: string) {
      const img = new Image(x,y);
      frames.set(key,img);
      return img;
    } },
  };
  const mount = () => mountVista(scene as unknown as Parameters<typeof mountVista>[0], zone, 2, {make() {}} as unknown as Parameters<typeof mountVista>[3]);
  mount();
  const follow = (x: number, top: number, tracking = true) => {
    worldView.centerX = x;
    worldView.y = top;
    if (tracking) camera.emit('followupdate');
    camera.emit('prerender');
  };
  return {events,camera,worldView,frames,follow,mount,sky: frames.get('vista-'+id)!, ridge: frames.get('ridge-'+id)};
}

test('石磨鎮向東走，山腳快過遠山，走回原處與進出屋子都不會累積位移或監聽', () => {
  const {camera,events,sky,ridge,follow,mount} = northernStreet('millstone');
  follow(214,-337);
  const origin = [sky.x,sky.y,ridge!.x,ridge!.y];
  follow(314,-337);
  expect(origin[0]! - sky.x).toBeCloseTo(16);
  const middle = 100 + origin[2]! - ridge!.x;
  expect(middle).toBeGreaterThan(16);
  expect(middle).toBeLessThan(100);
  follow(314,-250);
  expect(sky.y).toBeGreaterThan(origin[1]!);
  expect(ridge!.y).toBe(origin[3]!);
  follow(214,-337);
  expect([sky.x,sky.y,ridge!.x,ridge!.y]).toEqual(origin);
  for(let i=0;i<20;i++) {
    expect(camera.listenerCount('followupdate')).toBe(1);
    expect(camera.listenerCount('prerender')).toBe(1);
    events.emit('shutdown');
    expect(camera.listenerCount('followupdate')).toBe(0);
    expect(camera.listenerCount('prerender')).toBe(0);
    mount();
  }
  follow(314,-250);
  expect([sky.x,sky.y,ridge!.x,ridge!.y]).toEqual(origin);
});

test('石磨鎮從南門進城、轉向與拉遠，長卷兩端不露底，山腳不越過街道', () => {
  const {camera,worldView,sky,ridge,follow} = northernStreet('millstone');
  const north = -NORTH*TILE, foot = -SKYLINE*TILE;
  follow(384,400);
  expect(sky.y + sky.displayHeight).toBeLessThanOrEqual(foot);
  for (const w of [320,390,844,1086,1536]) for (const dpr of [1,1.5,2]) {
    worldView.width = w;
    camera.width = w*dpr;
    for (const x of [0,384,768]) for (const top of [north,north+1,-337,-220,foot-1]) {
      follow(x,top);
      const left = sky.x - (camera.width-w)/2;
      expect(left).toBeLessThanOrEqual(0);
      expect(left + sky.displayWidth).toBeGreaterThanOrEqual(w);
      expect(sky.y).toBeLessThanOrEqual(top);
      expect(sky.y + sky.displayHeight).toBeLessThanOrEqual(foot);
      expect(ridge!.x).toBeLessThanOrEqual(-SIDE*TILE);
      expect(ridge!.x + ridge!.displayWidth).toBeGreaterThanOrEqual(768+SIDE*TILE);
    }
  }
});

test('全區從跟隨切到平移再切回來，兩層景物各自移動，山口道路留在原位', () => {
  for (const zone of northernZones) {
    const {sky, ridge, events, frames, follow} = northernStreet(zone.id);
    const bends = [...frames].filter(([key]) => key.startsWith('north-bend-')).map(([,img]) => img);
    const roads = passes(zone);
    expect(bends.map(img => img.x)).toEqual(roads);
    const width = zone.rows[0]!.length * TILE, mid = width / 2;
    follow(mid-50,-337);
    const x = sky.x, r = ridge?.x;
    follow(mid+50,-337,false);
    expect(x - sky.x).toBeCloseTo(16);
    if (ridge) {
      expect(ridge.x).toBeGreaterThan(r!);
      expect(ridge.x - r!).toBeLessThan(2 * DRIFT);
    } else expect(zone.id).toBe('evening-bell');
    for (const edge of [0,width]) {
      follow(edge,-320);
      if (ridge) expect(Math.abs(ridge.x - traverse(edge,width,true))).toBeLessThanOrEqual(DRIFT);
      expect(bends.map(img => img.x)).toEqual(roads);
    }
    follow(mid-50,-337);
    expect(sky.x).toBe(x);
    expect(ridge?.x).toBe(r);
    events.emit('shutdown');
  }
});

test('減少動態保留固定遠景，省電與自動降級不用重新進城', () => {
  const original = rich();
  try {
    const fixed = northernStreet('millstone', true);
    fixed.follow(214,-337);
    const start = [fixed.sky.x, fixed.sky.y, fixed.ridge!.x];
    fixed.follow(480,-230);
    expect([fixed.sky.x, fixed.sky.y, fixed.ridge!.x]).toEqual(start);
    fixed.events.emit('shutdown');
    expect(fixed.camera.listenerCount('prerender')).toBe(0);
    setRich('plain');
    const quiet = northernStreet('millstone');
    quiet.follow(214,-337);
    const x = quiet.sky.x;
    quiet.follow(314,-337);
    expect(x - quiet.sky.x).toBeCloseTo(39);
    const before = [quiet.sky.x, quiet.sky.y, quiet.ridge!.x];
    setRich('auto');
    quiet.follow(314,-337);
    expect(quiet.sky.y).toBeGreaterThan(before[1]!);
    for (let i=0;i<46;i++) pace(20);
    quiet.follow(314,-337);
    expect([quiet.sky.x,quiet.sky.y,quiet.ridge!.x]).toEqual(before);
    setRich('full');
    quiet.follow(314,-337);
    expect(quiet.sky.y).toBeGreaterThan(before[1]!);
    quiet.events.emit('shutdown');
    expect(quiet.camera.listenerCount('followupdate')).toBe(0);
  } finally { setRich(original); }
});
