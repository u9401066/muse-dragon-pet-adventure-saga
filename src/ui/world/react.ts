/** 碰到東西時的小動作（src/engine/react.ts 決定哪一種）。動完回到原來的位置，不改物件的狀態 */
import type Phaser from 'phaser';
import type { Move } from '../../engine/react.ts';

const busy = new WeakSet<Phaser.GameObjects.Image>();
type Tween = Phaser.Types.Tweens.TweenBuilderConfig;

/** 從腳底彈出去的小點：葉子、火星 */
function scatter(scene: Phaser.Scene, x: number, y: number, depth: number, colors: readonly number[], up: number): void {
  colors.forEach((c, i) => {
    const side = i % 2 ? 1 : -1, bit = scene.add.ellipse(x + side * 4 * i, y, 5, 3.4, c).setDepth(depth + 1);
    scene.tweens.add({ targets: bit, x: bit.x + side * (12 + i * 5), y: { value: y - up - i * 3, ease: 'Quad.out' }, angle: side * 160, alpha: { from: 1, to: 0 }, duration: 620 + i * 60, onComplete: () => bit.destroy() });
  });
}

export function nudge(scene: Phaser.Scene, img: Phaser.GameObjects.Image, move: Move): void {
  if (busy.has(img) || !img.visible) return;
  busy.add(img);
  const { x, y, angle, scaleX, scaleY, depth } = img, top = y - img.displayHeight * img.originY;
  const rest = () => { busy.delete(img); if (img.active) img.setPosition(x, y).setAngle(angle).setScale(scaleX, scaleY); };
  const go = (t: Omit<Tween, 'targets' | 'onComplete'>) => { scene.tweens.add({ targets: img, ...t, onComplete: rest } as Tween); };
  if (move === 'hop') return go({ y: y - 9, scaleX: scaleX * 0.97, duration: 110, yoyo: true, repeat: 1, ease: 'Quad.out' });
  if (move === 'swing') return go({ angle: { from: angle - 5, to: angle + 5 }, duration: 170, yoyo: true, repeat: 3, ease: 'Sine.inOut' });
  if (move === 'creak') return go({ angle: angle + 2.4, duration: 150, yoyo: true, repeat: 1, ease: 'Sine.inOut' });
  if (move === 'ripple') {
    for (const i of [0, 1, 2]) {
      const ring = scene.add.ellipse(x, top + img.displayHeight * 0.42, 12, 5).setStrokeStyle(1.6, 0xdff2f5, 0.95).setDepth(depth + 1);
      scene.tweens.add({ targets: ring, scaleX: 3.4, scaleY: 3, alpha: 0, delay: i * 170, duration: 760, ease: 'Quad.out', onComplete: () => ring.destroy() });
    }
    return go({ scaleY: scaleY * 0.985, duration: 130, yoyo: true });
  }
  if (move === 'rustle') scatter(scene, x, top + img.displayHeight * 0.35, depth, [0x8aa04a, 0xc9a24a, 0x6f8a3c, 0xd8bf72], 8);
  if (move === 'flare') scatter(scene, x, top + img.displayHeight * 0.45, depth, [0xffd27a, 0xff9c3f, 0xffe6ad, 0xf2762e], 30);
  if (move === 'flare') return go({ scaleY: scaleY * 1.03, duration: 120, yoyo: true, ease: 'Quad.out' });
  return go({ x: { from: x - 1.6, to: x + 1.6 }, duration: 55, yoyo: true, repeat: move === 'rustle' ? 3 : 1 });
}
