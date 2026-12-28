import { expect, test } from 'bun:test';
import { sweep, canopy } from '../../maps/turns/window.ts';
import { TileDraft, groundKeys, groundPlan, nextFrame } from './draft.ts';
import { EdgeWork } from './edge.ts';

test('外圈每幀至多三段，完成前不掛上地圖，鏡頭接近時只補未完成的部分', () => {
  const log: string[] = [];
  const draft = new TileDraft(function* (key) {
    for (let i=1; i<=12; i++) { log.push(key+i); yield; }
    log.push(key+'掛圖');
  });
  draft.start('東');
  expect(log.length).toBeLessThanOrEqual(3);
  expect(draft.keep(['西','東'])).toEqual(['西']);
  let ms=0;
  const n=log.length;
  expect(draft.resume(() => ms+=4)).toBe(true);
  expect(log.length-n).toBe(1);
  draft.finish('北');
  expect(log.at(-1)).toBe('北掛圖');
  expect(log.includes('東掛圖')).toBe(false);
  draft.finish('東');
  expect(draft.resume()).toBe(false);
  expect(log.filter(s=>s[0]==='東')).toEqual([...Array.from({length:12},(_,i)=>'東'+(i+1)), '東掛圖']);
});

test('轉身和離場都不讓過期地磚隨後出現', () => {
  const done: string[]=[];
  const draft = new TileDraft(function* (key) {
    for (let i=0;i<8;i++) yield;
    done.push(key);
  });
  draft.start('東');
  expect(draft.keep(['南'])).toEqual(['南']);
  expect(draft.resume()).toBe(false);
  draft.start('南');
  draft.keep([]);
  expect(draft.resume()).toBe(false);
  expect(done).toEqual([]);
});

test('每秒四十幀沿路急轉兩次，預備量足以在進入畫面前鋪好地磚', () => {
  for (const [w,h] of [[320,568],[390,844],[760,390]] as const) {
    const queue = new EdgeWork(), tiles = new Map<string, true>(), trees = new Set<string>();
    const draft = new TileDraft(function* (key) {
      for (let i=0;i<13;i++) yield;
      yield nextFrame;
      tiles.set(key, true);
    });
    // 先停留一秒。每段 2ms，一幀兩段，地磚需跨 8 幀才畫完。
    let urgent = 0, ms = 0, lastView: {x:number; y:number} | undefined;
    const now = () => ms += 2;
    for(let frame=0;frame<1500;frame++){
      const x = Math.max(0, Math.min(frame - 40, 500)) * 3;
      const y = Math.min(0, Math.abs(frame - 1020) - 480) * 3;
      if (frame%6===0) {
        const box=sweep(x,y,w,h);
        const wanted = (pad:number) => groundKeys(x,y,w,h,pad,512);
        for (const key of canopy(box,260,512)) trees.add(key);
        const roots=new Set(canopy(box,260,512,256));
        for (const key of trees) if(!roots.has(key)) trees.delete(key);
        for (const key of wanted(80)) if(!tiles.has(key)) {
          if (frame>0) urgent++;
          draft.finish(key);
        }
        const plan = groundPlan(x,y,w,h,512,tiles,lastView);
        lastView = {x,y};
        for (const key of tiles.keys()) if (!plan.keep(key)) tiles.delete(key);
        queue.plan(canopy(box,260,512,96).filter(k=>!trees.has(k)),draft.keep(plan.queue,plan.buffer));
      }
      queue.step(k=>trees.add(k), k=>draft.start(k, now), () => draft.resume(now));
    }
    expect(urgent).toBe(0);
  }
});

test('首屏直接畫，背景才分段提交，臨時補圖不重畫已啟動的背景磚', () => {
  const steps: [string, boolean][] = [];
  const draft = new TileDraft(function* (key, background) {
    steps.push([key, background]); yield; yield; yield; yield;
  });
  draft.finish('首屏');
  draft.start('東');
  draft.finish('北');
  draft.finish('東');
  expect(steps).toEqual([['首屏', false], ['東', true], ['北', false]]);
});


test('沿預備線折返，舊地磚只投影一次，樹冠插隊後才上傳', () => {
  const log: string[] = [], edge = new EdgeWork();
  const draft = new TileDraft(function* (key) {
    log.push('畫' + key);
    yield nextFrame;
    log.push('掛' + key);
  });
  const step = () => edge.step(key => log.push('樹' + key), draft.start, () => draft.resume());
  // 1/0 原本在預備線上，轉彎後離視窗 352 像素，仍在 96 像素的緩衝區。
  const plan = groundPlan(0,0,320,568,512,new Map());
  expect(plan.queue).not.toContain('1/0');
  draft.start('1/0', () => 0);
  expect(log).toEqual(['畫1/0']);
  edge.plan(['南'], draft.keep([],plan.buffer));
  step();
  expect(log).toEqual(['畫1/0','樹南']);
  edge.plan([],draft.keep(['1/0'],plan.buffer));
  step();
  step();
  expect(log).toEqual(['畫1/0','樹南','掛1/0']);
  // 轉身後若還有別的地磚要補，不讓舊工作卡在前面。
  draft.start('1/0', () => 0);
  expect(draft.keep(['-1/0'],plan.buffer)).toEqual(['-1/0']);
  expect(draft.resume()).toBe(false);
});

test('向北走先畫上緣，轉南先畫下緣，兩邊的預備與保留範圍都沒有縮水', () => {
  const north = groundPlan(256,0,390,568,512,new Map(),{x:256,y:14});
  const south = groundPlan(256,0,390,568,512,new Map(),{x:256,y:-14});
  expect(north.queue.indexOf('0/-2')).toBeLessThan(north.queue.indexOf('0/1'));
  expect(south.queue.indexOf('0/1')).toBeLessThan(south.queue.indexOf('0/-2'));
  for (const [x,y,w,h] of [[256,0,390,568],[-128,387,760,390],[0,0,448,448],[80,88,864,1200]] as const) {
    const loaded = new Map(groundKeys(x,y,w,h,80,512).map(k=>[k,true]));
    const plan = groundPlan(x,y,w,h,512,loaded);
    expect(plan.queue.sort()).toEqual(groundKeys(x,y,w,h,330,512).filter(k=>!loaded.has(k)).sort());
    expect(groundKeys(x,y,w,h,1400,512).filter(plan.keep)).toEqual(groundKeys(x,y,w,h,800,512));
  }
});

test('手機折返帶涵蓋整個轉彎緩衝，遠處舊地磚可以提早釋放',()=>{
  const loaded=new Map<string,boolean>();
  for (const x of [0,230,516,-478]) {
    const plan=groundPlan(x,40,390,844,512,loaded,undefined,512);
    const large=groundPlan(x,40,390,844,512,loaded);
    const keys=groundKeys(x,40,390,844,900,512);
    expect(keys.filter(plan.buffer).every(plan.keep)).toBeTrue();
    expect(keys.filter(plan.keep).length).toBeLessThan(keys.filter(large.keep).length);
    expect(plan.queue).toEqual(large.queue);
  }
});
