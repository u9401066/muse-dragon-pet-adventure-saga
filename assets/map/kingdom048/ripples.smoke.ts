import { test, expect } from 'bun:test';
import { sample, SCALE } from '../../../src/engine/realm.ts';
import { Ripples } from './ripples.ts';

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
