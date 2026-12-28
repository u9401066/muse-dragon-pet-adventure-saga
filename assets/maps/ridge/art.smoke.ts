import { expect, test } from 'bun:test';
import { HALF, SCALE } from '../../../src/engine/realm.ts';
import { PER_METER, SHEET_SCALE } from '../../map/scale.ts';
import { art, party, scenery } from './art.ts';
import { onMesh } from './mesh.ts';
import { edge, gates, route } from './route.ts';

test('方向立牌、兩處聚落及沿途佈景的 WebP 合計不超過 1.5 MiB', () => {
  const sizes = Object.values(art).map(url => Bun.file(url).size);
  expect(Math.min(...sizes)).toBeGreaterThan(0);
  expect(sizes.reduce((sum, n) => sum + n)).toBeLessThan(1.5 * 1024 ** 2);
  // 以透明度 15% 為界，希爾薇三張立牌皆高 205px，容許半個原圖像素的四捨五入。
  expect(Math.abs(205 * SHEET_SCALE - 1.6 * PER_METER)).toBeLessThan(SHEET_SCALE / 2);
  expect(party(0, 1, true).every(p => p.key.endsWith('-side') && !p.flip)).toBe(true);
  expect(party(0, -1, true).every(p => p.key.endsWith('-side') && p.flip)).toBe(true);
  expect(party(route.length / 2, 1, true).every(p => p.key.endsWith('-back'))).toBe(true);
  expect(party(route.length / 2, -1, true).every(p => !p.key.includes('-'))).toBe(true);
});

test('分塊邊緣不重複長樹，長明城和石磨鎮皆保留門前空地', () => {
  for (const gate of gates) {
    const x = gate.x - 400, y = gate.y - 400;
    const all = scenery(x, y, 800, 800);
    const parts = [0, 1, 2, 3].flatMap(i => scenery(x + (i & 1) * 400, y + (i >> 1) * 400, 400, 400));
    const sort = (a: { x: number }, b: { x: number }) => a.x - b.x;
    expect(parts.sort(sort)).toEqual(all.sort(sort));
    expect(all.filter(o => o.key === gate.key)).toHaveLength(1);
    for (const o of all) {
      if (o.key === gate.key) continue;
      if (Math.abs(o.x - gate.x) < (gate.width + o.width) / 2 && o.y >= gate.y - 20)
        expect(o.y - gate.y).toBeGreaterThan(o.height * 2.6 + 62);
    }
  }
});

test('沿大道每半公尺檢查三位夥伴的腳點，兩種視角都不被樹冠或建築蓋住', () => {
  const all = scenery(26500, 29000, 4300, 10200);
  expect(all.filter(o => o.key === 'cat')).toHaveLength(1);
  expect(all.every(o => art[o.key])).toBe(true);
  for (const sine of [.62, .84]) {
    const project = (x: number, y: number) => y * sine - onMesh(x, y) * Math.sqrt(1 - sine * sine);
    const objects = all.map(o => ({ ...o, top: project(o.x, o.y) - (o.foot ?? .97) * o.height }));
    for (let s = 0; s < route.length; s += PER_METER / 2) {
      const team = party(s, 1, true);
      expect(team).toHaveLength(3);
      for (const p of team) {
        expect(p.hero && Boolean(art[p.key])).toBe(true);
        expect(edge(p.x, p.y)).toBeLessThan(HALF.road * SCALE);
        const foot = project(p.x, p.y);
        const cover = objects.find(o => o.y >= p.y && o.top < foot && Math.abs(o.x - p.x) < o.width / 2 + 10);
        expect(cover, p.key + '，距出發點 ' + s).toBeUndefined();
      }
    }
  }
});
