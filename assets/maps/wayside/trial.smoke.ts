import { expect, test } from 'bun:test';
import { extras, spots } from './trial.ts';
import { branches, WIDTH, roadY } from '../expedition/route.ts';
import { drawWayside } from './draw.ts';

test('觀察圖只分給所在的境，落點留在驛站與岔路外', async () => {
  const seen = new Set<string>();
  expect(spots).toHaveLength(5);
  for (const [region, pair] of spots.entries()) {
    expect(extras(region)).toHaveLength(2);
    for (const [id, path] of extras(region)) {
      expect(await Bun.file(path).exists()).toBe(true);
      seen.add(id);
    }
    const avoid = [0, WIDTH/3, WIDTH*2/3, WIDTH, ...branches(region).map(p=>p.x)];
    for (const [, x, side] of pair) {
      expect(Math.min(...avoid.map(u=>Math.abs(x-u)))).toBeGreaterThanOrEqual(850);
      expect(Math.abs(side)).toBe(1);
      expect(roadY(region,x)).toBeGreaterThan(160);
    }
  }
  expect(seen.size).toBe(10);
});

test('選配圖取不到時跳過繪製，不蓋上空白木牌', () => {
  const ctx = {} as CanvasRenderingContext2D;
  drawWayside(ctx, 'white-claw', undefined, 0, 0);
  drawWayside(ctx, 'white-claw', { naturalWidth: 0 } as HTMLImageElement, 0, 0);
});
