import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { cycles } from './frames/files.ts';
import { setStill } from '../../../src/ui/motion.ts';
import { bounds, columns, count, drawRoadFrame, prepare, size } from './frames/play.ts';

test('四套穿戴和兩種龍各有三面八格透明原圖，裁切框保留腳點', () => {
  const files = Object.values(cycles).flat();
  expect(new Set(files).size).toBe(18);
  for (const file of files) {
    const bytes = readFileSync(file);
    expect(bytes.toString('ascii',8,16)).toBe('WEBPVP8X');
    expect(bytes[20]! & 16).toBe(16);
    expect(bytes.readUIntLE(24,3)+1).toBe(size*columns);
    expect(bytes.readUIntLE(27,3)+1).toBe(size*count/columns);
  }
  for (const actor of Object.keys(cycles)) {
    const { left, top, w, h } = bounds(actor);
    expect([left*2+w,top+h<=size,top<226,top+h>226]).toEqual([size,true,true,true]);
  }
});

test('實際起步才讀取該面一次，缺檔、錯誤尺寸或龍蛋不會中斷備援動畫', async () => {
  const calls: string[] = [];
  for (const actor of ['dragon','sylvie','egg']) {
    const standing = {} as HTMLCanvasElement;
    const step = () => drawRoadFrame({} as CanvasRenderingContext2D,standing,20,50,1);
    const before = calls.length;
    prepare(standing,actor,'-side',async url => {
      calls.push(url);
      if (actor==='dragon') throw new Error('缺圖');
      return {width:1,height:1} as HTMLImageElement;
    }, () => { throw new Error('不應製圖'); });
    expect(calls.length).toBe(before);
    expect(step()).toBe(false);
    await Promise.resolve();
    expect(step()).toBe(false);
  }
  expect(calls).toEqual([cycles.dragon![1],cycles.sylvie![1]]);
});

test('一律減少動態時不下載，中途改回來，下一步就去抓原畫', () => {
  const calls: string[] = [], standing = {} as HTMLCanvasElement;
  const step = () => drawRoadFrame({} as CanvasRenderingContext2D,standing,20,50,1);
  try {
    setStill(true);
    prepare(standing,'sylvie','-side',url => { calls.push(url); return new Promise(() => {}); }, () => {});
    expect([step(),calls.length]).toEqual([false,0]);
    setStill(false);
    expect([step(),calls]).toEqual([false,[cycles.sylvie![1]]]);
  } finally { setStill(false); }
});
