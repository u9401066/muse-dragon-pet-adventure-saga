import { expect, test } from 'bun:test';
import { SCALE } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { artPacks } from '../../../scripts/art-packs.ts';
import { frames, overlook, stalls } from './layout.ts';
import { prepareTerrace, takeTerrace } from './terrace.ts';

test('長明城門淨空，守衛、旗座和攤車連同影子留在路肩外', () => {
  const r = realm(), [x, y] = r.k.center.at;
  for (const prop of stalls) {
    const [, , w, h] = frames[prop.id];
    const half = Math.max(prop.width, prop.h * w / h) / 2;
    expect(Math.abs(prop.x) - half).toBeGreaterThanOrEqual(40);
    for (const edge of [-half, 0, half]) {
      expect(r.verge(x + (prop.x + edge) / SCALE, y + (prop.y - 96) / SCALE)).toBeGreaterThan(.8);
    }
  }
});

test('山稜和屋群折返時連續，減少動態時固定', () => {
  const center = overlook(0, 0, false);
  let last = overlook(-880, -880, false);
  for (let d = -879; d <= 880; d++) {
    const view = overlook(d, d, false);
    expect(overlook(d, d, true)).toEqual(center);
    expect(Math.abs(view.ridgeX)).toBeLessThanOrEqual(32);
    expect(Math.abs(view.roofsX)).toBeLessThanOrEqual(15);
    expect(Math.abs(view.roofsX)).toBeLessThanOrEqual(Math.abs(view.ridgeX));
    for (const k of Object.keys(view) as (keyof typeof view)[]) {
      expect(Math.abs(view[k] - last[k])).toBeLessThan(.12);
    }
    last = view;
  }
});

test('圖集切片不越界，與原城堡共用圖包', async () => {
  // 大地圖的圖照檔名輪流放進 map-realm-1、2，走上大路時兩包一起取回，加一張圖就會換邊
  const holding = (name: string) => Object.entries(artPacks()).filter(([, files]) => files.some(f => f.endsWith(name)));
  const packs = holding('/watch-hill.webp').map(([, files]) => files);
  expect(packs).toHaveLength(1);
  for (const name of ['/watch-hill.webp', '/castle.webp']) for (const [key] of holding(name)) expect(key).toMatch(/^map-realm-[12]$/);
  const file = Bun.file(packs[0]!.find(f => f.endsWith('/watch-hill.webp'))!);
  expect(file.size).toBeLessThan(200 * 1024);
  const data = Buffer.from(await file.slice(0, 30).arrayBuffer());
  expect(data.toString('ascii', 12, 16)).toBe('VP8X');
  const width = 1 + data.readUIntLE(24, 3), height = 1 + data.readUIntLE(27, 3);
  expect(width * height * 4).toBeLessThan(3 * 1024 * 1024);
  for (const [x,y,w,h] of Object.values(frames)) {
    expect(x + w).toBeLessThanOrEqual(width);
    expect(y + h).toBeLessThanOrEqual(height);
  }
});

test('出城共用未完成的解碼，離開時放手，缺圖後可重試', async () => {
  let calls = 0;
  const image = {} as HTMLImageElement;
  const load = async () => { calls++; return image; };
  prepareTerrace(true, load);
  prepareTerrace(true, load);
  expect(await takeTerrace(load)).toBe(image);
  expect(calls).toBe(1);
  prepareTerrace(true, load);
  prepareTerrace(false, load);
  expect(await takeTerrace(async () => { throw Error('缺圖'); })).toBeNull();
  expect(await takeTerrace(load)).toBe(image);
  expect(calls).toBe(3);
});
