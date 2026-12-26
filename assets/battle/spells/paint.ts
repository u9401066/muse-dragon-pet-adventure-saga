/** 六格氣息只接既有演出時鐘，沒有傷害、音效或命中回呼。 */
import type Phaser from 'phaser';
import { BREATHS, type Breath } from '../../../src/engine/breath.ts';
import { loadImage } from '../../../src/ui/world/figures.ts';
import { canWarm } from '../../runtime/media.ts';
import fire from './fire.webp';
import wood from './wood.webp';
import ice from './ice.webp';
import wind from './wind.webp';
import earth from './earth.webp';

export const sheets = { fire, wood, ice, wind, earth } satisfies Record<Breath, string>;
const key = (air: Breath) => 'ground-spell-' + air;

/** 低速或省流量時沿用刻紋與飛屑。切換場景後不把舊請求寫進新場景。 */
export function warmSpells(scene: Phaser.Scene, current: () => boolean): void {
  if (!canWarm()) return;
  for (const air of BREATHS) {
    const id = key(air);
    if (scene.textures.exists(id)) continue;
    void loadImage(sheets[air]).then((img) => {
      if (!current() || scene.textures.exists(id) || img.width !== 1536 || img.height !== 256) return;
      scene.textures.addSpriteSheet(id, img, { frameWidth: 256, frameHeight: 256, endFrame: 5 });
    }).catch(() => { /* 圖包未到仍可出招，下場再試。 */ });
  }
}

type Point = { x: number; y: number };
export const frameAt = (t: number) => t >= 0 && t < 1 ? Math.floor(t * 6) : -1;

/** 合擊放主氣息，附帶木息時再畫我方，五色粒子照舊。木息跟著騎士，風息繞對手，其餘落在地面。 */
export function spell(scene: Phaser.Scene, air: Breath, m: number, width: number, floor: number, caster: Point, enemy: Point) {
  const id = key(air);
  if (!scene.textures.exists(id)) return;
  const wood = air === 'wood', wind = air === 'wind';
  const size = Math.min(m * (wood ? 1.91 : 2.25), width * (wood ? .36 : .43));
  const sprite = scene.add.image(enemy.x, wind ? enemy.y : floor, id, 0)
    .setDisplaySize(size, size).setDepth(5.5).setOrigin(.5, wind || wood ? .5 : .78).setVisible(false);
  let last = -1;
  return {
    step(t: number) {
      const next = frameAt(t);
      if (last !== next) {
        sprite.setVisible(next >= 0);
        if (next >= 0) sprite.setFrame(next);
        last = next;
      }
      if (next < 0) return;
      if (wood) sprite.setPosition(caster.x, caster.y - .77 * m);
      sprite.setAlpha(Math.min(.90, (1 - t) * 5, t * 12));
    },
    destroy() { sprite.destroy(); },
  };
}
