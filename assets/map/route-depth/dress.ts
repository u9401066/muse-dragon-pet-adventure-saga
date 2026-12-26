import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';

export const atlas = 'town-route-banks';
const ids = ['stone', 'fern', 'sheaf', 'fence', 'post', 'trap'] as const;
// 以格為單位標腳底，寬度沿用 32 px/m。順著牆腳或岸邊，避開門前、寶箱和橋面。
type SetPiece = [kind: typeof ids[number], x: number, y: number, width: number, mirror?: boolean];
export const pieces: Record<string, SetPiece[]> = {
  everlight: [
    ['stone', 9.3, 9.28, 60], ['fern', 9.91, 9.38, 33], ['stone', 15.82, 9.28, 60, true],
    ['fern', 15.15, 9.4, 33, true], ['fern', 19.45, 9.27, 37], ['fern', 23.66, 9.2, 31, true],
    ['stone', 21.62, 15.86, 60], ['fern', 21.17, 15.92, 26], ['fern', 11.7, 15.86, 29],
    ['fern', 13.45, 28.84, 40], ['fern', 19.51, 28.87, 34, true],
  ],
  millstone: [
    ['sheaf', 7.44, 5.15, 39], ['sheaf', 11.34, 5.13, 36, true],
    ['fence', 5.53, 6.86, 64], ['fern', 6.13, 6.95, 24],
    ['sheaf', 2.28, 10.22, 35], ['fern', 13.59, 10.26, 27, true],
    ['fern', 3.61, 13.94, 38], ['fern', 11.67, 13.95, 27, true],
    ['fence', 9.98, 16.74, 62, true], ['fern', 9.38, 16.9, 29], ['sheaf', 4.24, 20.24, 36],
  ],
  'three-lamps-harbor': [
    ['fern', 7.56, 2.1, 32], ['fern', 10.47, 2.26, 38, true],
    ['trap', 4.78, 6.18, 40], ['trap', 13.33, 7.21, 42, true],
    ['fern', 15.77, 7.04, 29], ['trap', 18.48, 13.16, 44],
    ['post', 8.61, 17.97, 31], ['post', 11.33, 17.98, 30, true],
    ['trap', 13.48, 17.95, 34], ['post', 8.5, 25.49, 27], ['post', 11.61, 25.49, 27, true],
  ],
};

export function dressBanks(scene: Phaser.Scene, zone: Zone) {
  const layout = pieces[zone.id];
  if (!layout || !scene.textures.exists(atlas)) return [];
  const tex = scene.textures.get(atlas);
  if (!tex.has(ids[0])) ids.forEach((id, i) => tex.add(id, 0, i % 3 * 192, i < 3 ? 0 : 192, 192, 192));
  return layout.map(([kind, x, y, width, flip]) => {
    // 圖集的底邊留白各不相同。
    const foot = kind === 'stone' ? .86 : kind === 'sheaf' ? .93 : .90;
    return scene.add.image(x * TILE, y * TILE, atlas, kind).setDisplaySize(width, width)
      .setFlipX(!!flip).setOrigin(.5, foot).setDepth(y * TILE - 6);
  });
}
