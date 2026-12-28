import { workshopFrame } from '../craft049/workshop.ts';
import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';

import { fits } from '../traces/sheet.ts';
import { atlas, heaps, ids, pieces as banks } from './banks.ts';
import { sheet, keys, frame, foot } from '../town-life/atlas.ts';
import { layout as pieces } from '../town-life/layout.ts';

// ZoneScene 在鏡頭開啟前一次掛上整座鎮，不用鏡頭距離決定物件存在與否。
export { pieces };
function verge(scene: Phaser.Scene, zone: Zone) {
  const layout = banks[zone.id];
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

export function dressBanks(scene: Phaser.Scene, zone: Zone) {
  const images = verge(scene, zone);
  for (const { art, at: [x, y] } of heaps[zone.id] ?? []) {
    const { scale, foot } = fits[art];
    if (scene.textures.exists('trace-' + art)) images.push(scene.add.image(x * TILE, y * TILE, 'trace-' + art).setOrigin(.5, foot).setScale(scale).setDepth(y * TILE + 1));
  }
  const settings = pieces[zone.id];
  if (!settings || !scene.textures.exists(sheet)) return images;
  const tex = scene.textures.get(sheet);
  if (!tex.has(keys[0])) keys.forEach((name, i) =>
    tex.add(name, 0, (i%4)*frame, Math.floor(i/4)*frame, frame, frame));
  let local = workshopFrame(scene, zone.id);
  for (const [kind,x,y,width] of settings) {
    // 與樹根同格時貼在前緣。行人經過物件前方，依然照腳下前後排序。
    const ground = zone.rows[Math.floor(y/TILE)]?.[Math.floor(x/TILE)];
    const depth = ground === 'T' || ground === '#' ? y+1 : y-2;
    if (local?.trade === kind) {
      images.push(scene.add.image(x,y,local.key,zone.id).setDisplaySize(width,width)
        .setOrigin(.5,local.foot).setDepth(depth));
      local = undefined;
      continue;
    }
    images.push(scene.add.image(x,y,sheet,kind).setDisplaySize(width,width)
      .setOrigin(.5,foot).setFlipX((x+y)%5 < 2).setDepth(depth));
  }
  return images;
}
