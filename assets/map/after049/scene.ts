import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { positions, windowOf } from './plan.ts';

/** 只在進入、完成任務、換房時重算。陰影跟桌子或建築同層，人物從前方走過仍會蓋住擺設。 */
export function dressAfter(scene: Phaser.Scene, map: Zone, room: string | null,
  done: readonly string[] | undefined, tinted: Phaser.GameObjects.Image[]) {
  const pieces: Phaser.GameObjects.Image[] = [];
  const sill = room ? undefined : windowOf(map);
  if (sill) {
    const window = tinted.find(img => img.active && img.texture.key === sill.key);
    if (window) window.setOrigin(.5, 1).setPosition(sill.x, sill.y).setScale(sill.width / window.width);
  }
  for (const { key, host, x, y, width, depth } of positions(map, room, done)) {
    if (!scene.textures.exists(key)) continue;
    const img = scene.add.image(x, y, key).setOrigin(.5, .98).setDepth(depth).setName('after-' + host);
    img.setScale(width / img.width);
    if (scene.textures.exists('threshold-shade')) {
      pieces.push(scene.add.image(x, y - 1, 'threshold-shade').setDisplaySize(width * 1.16, room ? 5 : 8)
        .setAlpha(.68).setDepth(depth - .1));
    }
    pieces.push(img);
    tinted.push(img);
  }
  return () => { for (const img of pieces) if (img.scene) img.destroy(); };
}
