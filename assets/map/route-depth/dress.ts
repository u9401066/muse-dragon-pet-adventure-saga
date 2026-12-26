import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';

export const atlas = 'town-route-banks';
const ids = ['stone', 'fern', 'sheaf', 'fence', 'post', 'trap'] as const;
// 以格為單位標腳底，寬度沿用 32 px/m。順著牆腳或岸邊，避開門前、寶箱和橋面。
type SetPiece = [kind: typeof ids[number], x: number, y: number, width: number, mirror?: boolean];
export const pieces: Record<string, SetPiece[]> = {
  everlight: [
    // 宮牆只留一截舊石垣，塔前兩道出口留白。其餘石垣接在兩側老城遺跡。
    ['stone', 9.24, 8.98, 57], ['fern', 9.86, 8.99, 26],
    ['fern', 15.8, 8.98, 31, true],
    ['stone', 4.96, 10.98, 54, true], ['fern', 4.38, 10.99, 25],
    ['stone', 26.9, 11.98, 54], ['fern', 27.47, 11.99, 23, true],
    // 烘焙房外的麥束與藥草屋背陰處的山蘇。街心和拱門前不陳列擺設。
    ['sheaf', 10.56, 27.98, 31], ['fern', 22.54, 27.98, 31, true],
    ['fern', 1.44, 23.98, 34], ['fern', 29.86, 29.98, 27, true],
  ],
  millstone: [
    // 糧倉只在西側曬穀，東側留給鬆動的石頭。木欄沿著草坡和菜畦。
    ['sheaf', 7.95, 4.98, 37], ['sheaf', 8.51, 4.99, 28, true],
    ['fence', 5.86, 7.95, 55], ['fern', 6.39, 7.98, 23],
    ['fern', 2.34, 9.98, 27], ['fern', 13.56, 9.98, 24, true],
    // 木輪、橋頭、河畔的箱子和小布來回走的路都不放木欄。
    ['sheaf', 1.16, 13.98, 31], ['fern', 11.86, 13.95, 27, true],
    ['fence', 11.66, 16.85, 55, true], ['fern', 11.08, 16.89, 26],
    ['fern', 3.38, 21.86, 27],
  ],
  'three-lamps-harbor': [
    // 漁具集中在結網屋、修船棚與棧橋外緣，不擋北口和旅店。
    ['fern', 7.12, 1.94, 26], ['fern', 10.92, 1.97, 29, true],
    ['trap', 13.43, 6.98, 36], ['trap', 13.99, 6.99, 27, true],
    ['fern', 15.66, 6.98, 24], ['trap', 18.63, 12.98, 30, true],
    ['fern', 2.38, 13.98, 26], ['post', 8.48, 17.94, 28],
    ['post', 11.36, 17.96, 27, true], ['trap', 16.39, 17.94, 32],
    ['post', 15.81, 17.96, 27],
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
    // 建物在牆腳前六像素排序。牆邊的小景緊貼外牆，保持在牆面之前、行人之後。
    const wall = zone.rows[Math.floor(y)]?.[Math.floor(x)] === 'H';
    const depth = wall ? Math.ceil(y) * TILE - 5 : y * TILE - 6;
    return scene.add.image(x * TILE, y * TILE, atlas, kind).setDisplaySize(width, width)
      .setFlipX(!!flip).setOrigin(.5, foot).setDepth(depth);
  });
}
