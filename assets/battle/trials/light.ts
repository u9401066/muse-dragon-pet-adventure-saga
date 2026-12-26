import type Phaser from 'phaser';
import type { Skill } from '../../../src/engine/duel.ts';

/** 三道金光共用一層畫布。護盾收攏、吐息旋開、合擊交錯，跟原來的命中同步。 */
export function chainLight(scene: Phaser.Scene, skill: Skill, x: number, y: number, m: number) {
  const g = scene.add.graphics({ x, y }).setDepth(7.5);
  const line = (a: number, b: number, c: number, d: number, width: number, color: number, alpha: number) =>
    g.lineStyle(width, color, alpha).lineBetween(a, b, c, d);
  const at = (lane: number, t: number) => {
    const angle = lane * Math.PI * 2 / 3;
    if (skill === 'combo') {
      const a = angle + .44, r = (t * 2 - 1) * m * 1.06;
      return [Math.cos(a) * r, Math.sin(a) * r] as const;
    }
    const a = angle + (skill === 'guard' ? -1.3 : 2.1) * t;
    const r = m * (skill === 'guard' ? 1.03 - .69 * t : .22 + .72 * t);
    return [Math.cos(a) * r * (skill === 'guard' ? .66 : 1), Math.sin(a) * r * (skill === 'guard' ? 1 : .78)] as const;
  };
  const draw = (t: number) => {
    g.clear().setAlpha(Math.min(1, t * 9, (1 - t) * 5));
    for (let i = 0; i < 3; i++) {
      let [px, py] = at(i, t);
      const l = m * .115;
      for (const [size, color] of [[1.3, 0xe48722], [.78, 0xffef9d], [.4, 0xfffdef]] as const) {
        g.fillStyle(color, size > 1 ? .6 : 1).fillCircle(px, py, l * size * .58);
        line(px, py - l * size, px, py + l * size, 1.6, color, 1);
        line(px - l * size, py, px + l * size, py, 1.6, color, 1);
      }
      for (let j = 1; j <= 7; j++) {
        const [nx, ny] = at(i, Math.max(0, t - j * .054)), fade = 1 - j / 8;
        line(px, py, nx, ny, 6 * fade, 0xffa134, fade * .65);
        line(px, py, nx, ny, 2 * fade, 0xfff9ca, fade);
        px = nx; py = ny;
      }
    }
  };
  scene.tweens.addCounter({ from: 0, to: 1, duration: skill === 'guard' ? 420 : 370,
    onUpdate: tween => draw(tween.getValue() ?? 0), onComplete: () => g.destroy() });
}
