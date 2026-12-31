import type Phaser from 'phaser';
import type { Blow, LightLevel } from './recoil.ts';

export type HitLight = 'warm' | 'local';

/** 普攻、龍息與合擊尾刀才照亮對手。連斬前兩刀和餘火仍走原有暖色。 */
export function localHit(hit: Blow, mode: HitLight = 'local') {
  return mode === 'local' && (hit === 'slash' || hit === 'breath' || hit === 'finish');
}

/** 一場只留一張小遮罩。直接取角色原圖的透明度，Canvas 和 WebGL 都用一般透明混色。 */
export function foeLight(scene: Phaser.Scene, img: Phaser.GameObjects.Image) {
  const key = 'battle-foe-light';
  const side = 256;
  const mask = scene.textures.createCanvas(key, side, side);
  if (!mask) return;
  const layer = scene.add.image(img.x, img.y, key).setDepth(img.depth + .01).setVisible(false);
  scene.events.once('shutdown', () => scene.textures.remove(key));
  const g = mask.context;
  const light = g.createRadialGradient(110, 122, 8, 110, 122, 119);
  light.addColorStop(0, '#fffdf4');
  light.addColorStop(.55, 'rgba(255,248,222,.63)');
  light.addColorStop(1, 'rgba(255,240,203,0)');
  let pose: Phaser.Textures.Frame | undefined;
  let alpha = 0;
  const align = () => {
    if (!img.visible || img.frame !== pose) {
      layer.setVisible(false);
      scene.events.off('postupdate', align);
      return;
    }
    layer.setVisible(true).setPosition(img.x, img.y).setRotation(img.rotation).setFlip(img.flipX, img.flipY)
      .setOrigin(img.originX, img.originY).setDisplaySize(img.displayWidth, img.displayHeight)
      .setAlpha(alpha * img.alpha);
  };
  return (): LightLevel | undefined => {
    const frame = img.frame;
    if (!img.visible || img.texture.key === '__MISSING' || !frame.source.image) return;
    if (frame !== pose) {
      // 姿勢圖皆為獨立畫幅。只在換姿後的首次命中更新，呼吸和懸浮沿用原遮罩。
      g.clearRect(0, 0, side, side);
      g.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight,
        0, 0, side, side);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = light;
      g.fillRect(0, 0, side, side);
      g.globalCompositeOperation = 'source-over';
      mask.refresh();
      pose = frame;
    }
    // 換姿和呼吸可能比受擊補間晚一步。只在亮著的幾幀跟隨最後的姿勢。
    scene.events.on('postupdate', align);
    return remaining => {
      if (remaining <= 0) {
        layer.setVisible(false);
        scene.events.off('postupdate', align);
      } else {
        alpha = .56 * remaining * (2 - remaining);
        if (remaining === 1) align();
      }
    };
  };
}
