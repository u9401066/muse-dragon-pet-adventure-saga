import { afterEach, expect, test } from 'bun:test';
import { EventEmitter } from 'node:events';
import { giveBack, swap } from '../../../tests/kit/borrow.ts';
import { readFileSync } from 'node:fs';
import { dimensions } from '../../../scripts/webp.ts';
import { roamers } from '../../../src/content/haunts.json';
import { foes } from '../../../src/content/foes.json';
import { FOES } from '../../../src/ui/battle-art.ts';
import * as figures from '../../../src/ui/world/figures.ts';
import { Herd, type Stage } from '../../../src/ui/world/herd.ts';
import { mapPixels, PER_METER } from '../../../src/ui/world/foe-map.ts';
import { borrowMotion, borrowWalk, Footfall, sheetUsage, SheetQueue } from '../../../src/ui/world/roam-walk.ts';
import { setRich } from '../../../src/ui/world/fx/level.ts';
import { covers } from '../../../src/ui/world/link.ts';
import { motionSheets } from '../field-motion/sheet.ts';
import { createHash } from 'node:crypto';
import { roamSheets } from './sheet.ts';

afterEach(giveBack);
const catalog = readFileSync('assets/ref/field-motion/motion-index.ndjson', 'utf8').trim().split('\n').map(s => JSON.parse(s) as { id:string; w:number; h:number; tall:number; bytes:number; sha256:string; joints:string[][] });
afterEach(() => { setRich('auto'); });

test('分肢圖集、清冊、全體野外名單與打包路徑相符', () => {
  expect([...motionSheets.keys()]).toEqual(roamers.map(r=>r.id));
  expect(new Set(catalog.map(c=>c.sha256)).size).toBe(roamers.length);
  expect(catalog.map(c => c.id)).toEqual([...motionSheets.keys()]);
  for (const c of catalog) {
    const { url, w, h, tall } = motionSheets.get(c.id)!;
    const bytes = readFileSync(url);
    expect([w,h,tall,bytes.length]).toEqual([c.w,c.h,c.tall,c.bytes]);
    expect(bytes.length).toBeLessThanOrEqual(250000);
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(c.sha256);
    expect(dimensions(bytes)).toEqual([8*w,3*h]);
    expect(8*w).toBeLessThanOrEqual(2048);
    expect(w*h*24).toBeLessThanOrEqual(1440000);
    expect(c.joints).toHaveLength(3);
    expect(c.joints.every(parts => parts.length >= 2)).toBe(true);
  }
});

test('備圖名單與圖幅一致，原本懸浮、跳動與游泳的八種保留既有演出', () => {
  const other = new Set(['parchment-wyvern', 'grain-measure', 'loose-page', 'fog-bell', 'chest-mimic', 'prow-siren', 'ink-wraith', 'lamp-moth']);
  expect([...roamSheets.keys()].sort()).toEqual(roamers.map(f => f.id).filter(id => !other.has(id)).sort());
  expect(roamSheets.size).toBe(27);
  for (const [id, { url, w, h, tall }] of roamSheets) {
    const bytes = readFileSync(url);
    expect(url.endsWith('/' + id + '.webp')).toBe(true);
    expect(dimensions(bytes)).toEqual([6 * w, 3 * h]);
    expect(w * 6).toBeLessThanOrEqual(2048);
    expect(w * h * 18).toBeLessThanOrEqual(1440000);
    expect(tall).toBeGreaterThan(h * .5);
    expect(tall).toBeLessThan(h);
    expect(bytes.byteLength).toBeLessThanOrEqual(200000);
  }
});

test('同距離同腳步、側身翻面、正背不翻、停步不漂', () => {
  const feet = new Footfall(0, 0, 1);
  feet.advance(-.4, 0, true, 0, 0);
  expect([feet.frame, feet.flip]).toEqual([2, true]);
  feet.advance(-.4, -.2, true, 0, 0);
  expect([feet.frame, feet.flip]).toEqual([15, false]);
  feet.advance(-.4, -.2, false, 0, 1);
  expect(feet.frame).toBe(6);
  feet.advance(-.4, -.2, false, 0, 0);
  expect(feet.frame).toBe(6);
});

test('同種共用，最後一隻離場釋放；舊請求抵達不會蓋過新圖', async () => {
  const live = new Set<string>();
  const textures = {
    exists: (k: string) => live.has(k), remove: (k: string) => live.delete(k),
    addSpriteSheet: (k: string) => { if (live.has(k)) throw Error('重複上傳'); return live.add(k); },
  } as unknown as Parameters<typeof borrowWalk>[0];
  const load = async () => ({ width: 6 * 320, height: 3 * 216 }) as HTMLImageElement;
  const old = borrowWalk(textures, 'stone-ox', load)!;
  old.release();
  const a = borrowWalk(textures, 'stone-ox', load)!, b = borrowWalk(textures, 'stone-ox', load)!;
  expect(await old.ready).toBeNull();
  expect(await a.ready).toBeTruthy();
  expect(a.ready).toBe(b.ready);
  a.release(); a.release();
  expect(live.size).toBe(1);
  b.release(); expect(live.size).toBe(0);
  expect(borrowWalk(textures, 'gentle-stone-ox', load)).toBeUndefined();
});

// 走實際大地圖的掛圖、換圖和離場流程。場景只記錄畫出的圖、腳點、陰影和貼圖借還。
function roadside(still = false) {
  const events = new EventEmitter(), keys = new Set(['foot-shade']);
  class Figure {
    active = true; visible = false; height = 200; displayWidth = 0; displayHeight = 0;
    texture = { key: '__DEFAULT' }; frame = { name: 0 }; x = 0; y = 0; depth = 0; flipX = false;
    setTexture(key: string, frame = 0) { this.texture.key = key; return this.setFrame(frame); }
    setFrame(frame: number) { this.frame.name = frame; return this; }
    setPosition(x: number, y: number) { this.x = x; this.y = y; return this; }
    setDisplaySize(w: number, h: number) { this.displayWidth = w; this.displayHeight = h; return this; }
    setScale(scale: number) { return this.setDisplaySize(210 * scale, this.height * scale); }
    setVisible(on: boolean) { this.visible = on; return this; }
    setFlipX(on: boolean) { this.flipX = on; return this; }
    setAlpha() { return this; } setOrigin() { return this; } setDepth(n: number) { this.depth=n; return this; } setRotation() { return this; }
    destroy() { this.active = false; }
  }
  const images: Figure[] = [], labels: Figure[] = [];
  const scene = {
    events, game: { loop: { delta: 40, actualFps: 50 } },
    cameras: { main: { zoom: 1, worldView: { width: 390, left: 0, top: 0, right: 390, bottom: 844 } } },
    textures: { exists: (k: string) => keys.has(k), remove: (k: string) => keys.delete(k), addSpriteSheet: (k: string) => keys.add(k) },
    add: { text: () => { const tag = new Figure().setDisplaySize(68,22); labels.push(tag); return tag; }, image: () => { const img = new Figure(); images.push(img); return img; } },
  } as unknown as Stage['scene'];
  const b = { nest: { key: 'road' }, kind: { id: 'stone-ox' }, mood: 'wander', x: 2, y: 3, dx: 0, dy: 0 };
  const wild = {
    step: () => [], homes: [], walkingHome: () => false, thanks: [], near: () => null, roam: { bodies: [b], willing: () => false },
    kind: (id: string) => foes.find(f => f.id === id)!, gait: (id: string) => roamers.find(f => f.id === id)!.gait,
  } as unknown as ConstructorParameters<typeof Herd>[0];
  let mounted: () => void;
  const shown = new Promise<void>(resolve => { mounted = resolve; });
  const herd = new Herd(wild, { scene, still, lift: () => 5, watch: () => { mounted(); return () => {}; }, dpr: 1 });
  const step = (dx = 0, held = false) => {
    b.x += dx; b.dx = dx;
    herd.update({ x: 5, y: 9, dt: 40, left: 0, guided: false, held, sky: { fog: 0 } as never });
  };
  const close = () => events.emit('shutdown');
  return { keys, images, labels, b, step, close, wild, shown, textures: scene.textures };
}

test('木頭鴨與酒杯小妖靠近才顯名，名牌避讓介面和孩子，離開後釋放', async () => {
  const mask = {} as Element;
  for (const id of ['decoy-duck','tankard-imp']) {
    const {keys,b,step,close,labels,images}=roadside(true);
    try {
      keys.add('map-'+id+'-blank'); b.kind={id}; b.x=5;
      step(); await Promise.resolve();
      for(let i=0;i<8;i++)step();
      expect(labels.length).toBe(0);
      b.y=6; step();
      const tag=labels[0]!;
      expect(tag.visible).toBe(true);
      expect(tag.y).toBeLessThan(images[0]!.y-images[0]!.displayHeight);
      covers.set(mask,{left:100,right:300,top:100,bottom:300});
      step(); expect(tag.visible).toBe(false);
      covers.delete(mask);
      b.y=10; step(); expect(tag.visible).toBe(false);
      b.y=6; step(); expect(tag.visible).toBe(true);
      b.y=3; step(); expect(tag.visible).toBe(false);
      expect(labels).toHaveLength(1);
    } finally { covers.delete(mask); close(); }
    expect(labels[0]!.active).toBe(false);
  }
});

test('懸浮者的名牌留在最高點上方，抬起和落下都不壓到字', async () => {
  const { keys, images, labels, wild, step, close } = roadside();
  try {
    for (const { id } of roamers.filter(k => k.gait === 'float')) {
      keys.add('map-' + id + '-restored');
      wild.homes = [{ id, at: [4,7] }];
      step(); await Promise.resolve(); step();
      const img = images.at(-2)!, tag = labels.at(-1)!, y = tag.y;
      expect(tag.visible).toBe(true);
      for (let n = 0; n < 80; n++) {
        step();
        expect(tag.y).toBe(y);
        expect(img.y - img.displayHeight - tag.y).toBeGreaterThanOrEqual(6);
      }
    }
  } finally { close(); }
});

test('省電時三十五種走到鏡頭前都用戰鬥原畫，踩上坡面、停步與暫停時不換圖、不借步態備圖', async () => {
  setRich('plain');
  const loads: string[] = [];
  swap(figures, 'loadImage', async (url: string) => { loads.push(url); throw Error('不應該下載'); });
  const { keys, images, b, step, close, textures } = roadside();
  try {
    expect(roamers.length).toBe(35);
    for (const { id, gait } of roamers) {
      const key = 'map-' + id + '-blank', art = FOES[id]!;
      for (const pose of [art.blank, art.charge, art.restored]) expect(dimensions(readFileSync(pose!))).toBeDefined();
      expect(mapPixels(id)).toBeGreaterThanOrEqual(200);
      keys.add(key); b.kind = { id }; b.x = 2;
      step(); await Promise.resolve(); step();
      const img = images.at(-2)!, shade = images.at(-1)!;
      expect(img.texture.key).toBe(key);
      expect(img.displayHeight).toBeCloseTo(foes.find(f => f.id === id)!.height * PER_METER);
      const span = shade.displayWidth;
      step(.1);
      expect(img.flipX).toBe(true);
      expect(shade.y).toBe(3 * 48 - 5 + 1);
      if (gait === 'walk') {
        expect(img.y).toBeLessThan(shade.y - 1);
        expect(shade.displayWidth).toBeLessThan(span);
      }
      const at = img.y;
      step(0, true);
      expect(img.y).toBe(at);
      step(-.1);
      expect(img.flipX).toBe(false);
      expect(img.texture.key).toBe(key);
    }
    expect(loads).toEqual([]);
  } finally { close(); }
  expect(images.every(i => !i.active)).toBe(true);
});

test('移動才取分肢圖，暫停凍結，走回來翻面，切省電還原，退出歸還', async () => {
  const id = 'straw-guard', sheet = motionSheets.get(id)!, key = 'map-motion-' + id;
  const loads: string[] = [];
  swap(figures, 'loadImage', async (url: string) => {
    loads.push(url);
    return { width: sheet.w*8, height: sheet.h*3 };
  });
  const { keys, images, b, step, close, textures } = roadside();
  try {
    b.kind = { id }; keys.add('map-' + id + '-blank');
    step(); await Promise.resolve(); step();
    expect(loads).toEqual([]);
    step(.04);
    const same = borrowMotion(textures, id)!;
    await same.ready; same.release(); step(.1);
    const img = images[0]!, frame = img.frame.name;
    expect(img.texture.key).toBe(key);
    expect(frame).toBeGreaterThan(0);
    expect(img.flipX).toBe(true);
    step(0,true);
    expect(img.frame.name).toBe(frame);
    step(-.1); expect(img.flipX).toBe(false);
    step(); expect(img.frame.name).toBe(0);
    setRich('plain'); step(.1);
    expect(keys.has(key)).toBe(false);
    expect(img.texture.key).toBe('map-' + id + '-blank');
    expect(loads).toEqual([sheet.url]);
  } finally { close(); }
});

test('每種都能翻面、朝前後走，斜向保持穩定，步幅一圈剛好八格', () => {
  for (const { id } of roamers) {
    const feet=Footfall.forBody(id,0,0), step=(roamSheets.get(id)?.cycle??.62)/8;
    const right=motionSheets.get(id)!.right;
    const frames = new Set<number>();
    for (let i=0; i<8; i++) {
      feet.advance((i+.5)*step,0,true,1,0);
      frames.add(feet.poseFrame);
      expect(feet.mirror(right)).toBe(!right);
    }
    expect([...frames]).toEqual([0,1,2,3,4,5,6,7]);
    feet.advance(0,0,true,-1,0);
    expect(feet.mirror(right)).toBe(right);
    feet.advance(0,step,true,0,1);
    feet.advance(step,step*2,true,1,1);
    expect(Math.floor(feet.poseFrame/8)).toBe(1);
    expect(feet.mirror(right)).toBe(false);
    feet.advance(step,0,true,0,-1);
    feet.advance(step,0,false,0,0);
    expect(feet.poseFrame).toBe(16);
  }
});

test('分肢借圖限制張數，過期、尺寸不合都不掛上', async () => {
  const live = new Set<string>();
  const textures = { exists: (k:string) => live.has(k), remove: (k:string) => live.delete(k),
    addSpriteSheet: (k:string) => live.add(k) } as unknown as Parameters<typeof borrowMotion>[0];
  const load = async (url:string) => {
    const sheet = [...motionSheets.values()].find(s => s.url===url)!;
    return { width: sheet.w*8, height: sheet.h*3 } as HTMLImageElement;
  };
  const id = 'straw-guard', old = borrowMotion(textures,id,load)!;
  old.release();
  const leases = [id,'lost-courier-horse','windless-griffin'].map(k=>borrowMotion(textures,k,load)!);
  expect(borrowWalk(textures,'stone-ox',load)).toBeUndefined();
  const other = borrowMotion(textures,id,load)!;
  expect(other.ready).toBe(leases[0]!.ready);
  expect(await old.ready).toBeNull();
  await Promise.all(leases.map(l=>l.ready)); expect(live.size).toBe(3);
  for(const l of leases)l.release();
  expect(live.size).toBe(1);
  other.release(); expect(live.size).toBe(0);
  const bad = borrowMotion(textures,id,async()=>({width:1,height:1}) as HTMLImageElement)!;
  expect(await bad.ready).toBeNull(); bad.release();
});

test('三張同時載完分幀掛圖，取消排隊和解碼中的圖不會殘留，同行共用名額', async () => {
  const queue=new SheetQueue(), live=new Set<string>();
  const textures={exists:(k:string)=>live.has(k),addSpriteSheet:(k:string)=>live.add(k),remove:(k:string)=>live.delete(k)} as unknown as Stage['scene']['textures'];
  const ids=['straw-guard','lost-courier-horse','windless-griffin'];
  let resume!:()=>void;
  const wait=new Promise<void>(ok=>{resume=ok;});
  const load=async(url:string)=>{
    const sheet=[...motionSheets.values()].find(m=>m.url===url)!;
    return {width:sheet.w*8,height:sheet.h*3,decode:()=>wait} as HTMLImageElement;
  };
  const take=(id:string)=>borrowMotion(textures,id,load,queue)!;
  const one=take(ids[0]!),two=take(ids[1]!),three=take(ids[2]!);
  const mate=borrowMotion(textures,ids[0]!,load,queue)!;
  expect(sheetUsage(textures).users).toBe(4);
  await Promise.resolve();
  expect(queue.pending).toBe(0);
  resume(); await Promise.resolve();
  expect(queue.pending).toBe(3);
  one.release(); two.release();
  expect(await two.ready).toBeNull();
  expect(queue.pending).toBe(2);
  queue.step(10,true);
  expect(live.size).toBe(0);
  queue.step(25,false);
  expect(await mate.ready).toBe('map-motion-straw-guard');
  queue.step(50,false);
  expect(live.size).toBe(1);
  for(const time of [125,165,205,245])queue.step(time,true);
  expect(await three.ready).toBeTruthy();
  expect(live.size).toBe(2);
  mate.release(); three.release();
  const old=borrowMotion(textures,ids[1]!,load,queue)!;
  await Promise.resolve(); old.release();
  expect(await old.ready).toBeNull();
  expect(sheetUsage(textures)).toEqual({users:0,sheets:0,bytes:0});
  expect(queue.pending).toBe(0);
  expect(live.size).toBe(0);
});

test('原畫失敗才借步態圖，原畫補到就歸還。減少動態不借步態圖', async () => {
  const backup = roamSheets.get('stone-ox')!, loads: string[] = [];
  swap(figures, 'loadImage', async (url: string) => {
    loads.push(url);
    if (url !== backup.url) throw Error('沒有原畫');
    return { width: backup.w * 6, height: backup.h * 3 };
  });
  for (const still of [false, true]) {
    const { keys, images, wild, step, close, shown } = roadside(still);
    try {
      loads.length = 0;
      step();
      expect(await wild.picture!('stone-ox')).toBeNull();
      if (!still) await shown;
      step();
      expect(loads.filter(url => url === backup.url).length).toBe(still ? 0 : 1);
      if (!still) expect(images[0]!.texture.key).toBe('roam-steps-stone-ox');
      keys.add('map-stone-ox-blank');
      step(.1);
      expect(keys.has('roam-steps-stone-ox')).toBe(false);
      expect(images[0]!.texture.key).toBe('map-stone-ox-blank');
      if (still) expect(images[0]!.y).toBe(3 * 48 - 5);
    } finally { close(); }
  }
});
