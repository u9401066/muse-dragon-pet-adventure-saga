import { expect, test } from 'bun:test';
import { sweep, canopy } from '../../maps/turns/window.ts';
import { TileDraft, groundKeys } from './draft.ts';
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
    const queue = new EdgeWork(), tiles = new Set<string>(), trees = new Set<string>();
    const draft = new TileDraft(function* (key) {
      for (let i=0;i<14;i++) yield;
      tiles.add(key);
    });
    // 先停留一秒。每段 2ms，一幀兩段，地磚需跨 8 幀才畫完。
    let urgent = 0, ms = 0;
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
        const keep = new Set(wanted(800));
        for (const key of tiles) if (!keep.has(key)) tiles.delete(key);
        queue.plan(canopy(box,260,512,96).filter(k=>!trees.has(k)),draft.keep(wanted(330).filter(k=>!tiles.has(k))));
      }
      if (!draft.resume(now)) queue.step(k=>trees.add(k), k=>draft.start(k, now));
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
