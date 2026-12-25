import type Phaser from 'phaser';

/** 濃色只留在朝向敵人的右緣。底部收尖，讓幼龍從透明的盾面透出。 */
const key = 'ward-fern';
const W = 240, H = 432;
const edge = 196, mid = 216;

function paintWard() {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d')!;
  const body = new Path2D('M45 73 Q109 74 129 30 Q150 65 175 73 C207 160 216 293 115 398 Q23 306 45 73Z');
  const gilt = g.createLinearGradient(0, 30, 0, 398);
  for (const [i, c] of ['#fff5bc', '#c18439', '#fff5c0', '#a36d2a', '#fef1ad'].entries()) gilt.addColorStop(i / 4, c);
  const glass = g.createLinearGradient(45, 0, 196, 0);
  glass.addColorStop(0, '#15394516'); glass.addColorStop(.49, '#1a726943');
  glass.addColorStop(.85, '#47c8bca6'); glass.addColorStop(1, '#dcfff4bf');
  const ink = (path: Path2D, color: string | CanvasGradient, weight: number) => {
    g.strokeStyle = color; g.lineWidth = weight; g.stroke(path);
  };
  g.lineJoin = 'round';
  g.save();
  g.shadowColor = '#88fff0'; g.shadowBlur = 22;
  ink(body, '#8aece3bc', 11);
  g.restore();
  g.fillStyle = glass; g.fill(body);
  ink(body, '#392817ba', 8); ink(body, gilt, 5);
  g.save(); g.translate(120, mid); g.scale(.87, .91); g.translate(-120, -mid);
  ink(body, '#fff2afcc', 2.6); g.restore();
  // 盾緣的金絲沿著弧面轉折，盾心一帶留空。
  const edging = new Path2D('M59 89 Q98 96 128 57 Q143 86 165 90 M54 111 Q47 274 114 373 Q182 292 183 143');
  ink(edging, '#ffeabbad', 2);
  g.fillStyle = '#fff3ba';
  for (const [x, y] of [[128, 56], [61, 90], [164, 90], [115, 369]] as const) {
    g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-4, -4, 8, 8); g.restore();
  }
  // 嫩蕨的兩列羽片鑲在盾脊，中央是透光的琥珀。
  g.save(); g.translate(136, mid); g.transform(1, 0, -.044, 1, 0, 0);
  for (const sign of [-1, 1]) {
    g.save(); g.scale(1, sign);
    const stem = new Path2D('M0 30 Q23 82 -9 135 Q-25 151 -30 128 Q-26 111 -17 126');
    ink(stem, '#4f361f9c', 6); ink(stem, gilt, 3.4);
    g.fillStyle = gilt;
    for (let i = 0; i < 4; i++) for (const d of [-1, 1]) {
      g.save(); g.translate(8 - i * i, 55 + i * 15); g.scale(d * (1 - i * .11), 1);
      g.fill(new Path2D('M0 0 Q4 14 26 21 Q19 7 0 0Z')); g.restore();
    }
    g.restore();
  }
  const star = new Path2D('M0 -71 L12 -18 L48 0 L11 17 L0 69 L-10 18 L-44 0 L-10 -17Z');
  g.fillStyle = '#175858c0'; g.fill(star); ink(star, '#694521', 7); ink(star, gilt, 4);
  const amber = g.createRadialGradient(0, -4, 2, 0, 0, 29);
  amber.addColorStop(0, '#ffffff'); amber.addColorStop(.41, '#fff7a9'); amber.addColorStop(1, '#f69216');
  g.fillStyle = amber; g.fill(new Path2D('M0 -32 L16 0 L0 32 L-16 0Z'));
  g.restore();
  return canvas;
}

/** 以騎士的公尺尺規為準，最下端不越過戰場。 */
export function wardFrame(w: number, h: number, m: number, dragon: { x: number; tall: number }) {
  const y = h * .93 - m * 1.6 * .52;
  const x = Math.min(w * .522, dragon.x + dragon.tall * .65 + m * .88);
  return { x, y, scale: Math.min(m / 217, (h - y) / mid, y / mid) };
}

export type Ward = Phaser.GameObjects.Image;

export function raiseWard(scene: Phaser.Scene, frame: ReturnType<typeof wardFrame>, still: boolean): Ward {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, paintWard());
  const { x, y, scale } = frame;
  const shield = scene.add.image(x, y, key).setDepth(3.9).setOrigin(edge / W, mid / H).setScale(scale);
  if (!still) {
    // 盾面先從騎士身旁張開。施法結束後只調整同一張圖的明暗。
    scene.tweens.add({ targets: shield, x: { from: x - 110 * scale, to: x },
      scaleX: { from: scale * .25, to: scale }, scaleY: { from: scale * .48, to: scale },
      alpha: { from: .16, to: 1 }, duration: 285, ease: 'Cubic.out',
      onComplete: () => scene.tweens.add({ targets: shield, alpha: .8, duration: 1450, ease: 'Sine.inOut', yoyo: true, repeat: -1 }),
    });
  }
  return shield;
}

export function lowerWard(scene: Phaser.Scene, shield: Ward, struck: boolean) {
  scene.tweens.killTweensOf(shield);
  if (!struck) { shield.destroy(); return; }
  // 接觸時盾面往內壓，餘波朝敵人折返。金色飛屑由 BattleScene 同步發出。
  const { x, y, scaleY: scale } = shield;
  const wave = scene.add.graphics({ x, y }).setDepth(6);
  wave.lineStyle(5 * scale, 0xfff1b2, .92).strokeEllipse(0, 0, scale * 68, scale * 178);
  wave.lineStyle(3 * scale, 0xbafff4, .9).strokeEllipse(0, 0, scale * 83, scale * 222);
  scene.tweens.add({ targets: wave, x: x + 91 * scale, scale: 1.5, alpha: 0, duration: 310,
    ease: 'Quad.out', onComplete: () => wave.destroy() });
  scene.tweens.add({ targets: shield, x: x - 20 * scale, scaleX: .7 * scale, alpha: 0,
    duration: 225, ease: 'Quad.in', onComplete: () => shield.destroy() });
}
