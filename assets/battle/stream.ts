/** 龍息從龍口飛到對手，再依氣息散開。只畫演出，命中與傷害由場景和引擎負責。 */
import type Phaser from 'phaser';
import { BREATH, type Breath } from '../../src/engine/breath.ts';
import { canvas } from '../../src/ui/world/ink.ts';

const FLIGHT = 380, BURST = 410;
type Point = { x: number; y: number };

/** 命中留一道鏤空的刻紋，輪廓也能區分五種氣息。共用戰鬥色票，每種只上傳一次。 */
const MARK: Record<Breath, string> = {
  fire: 'M-6 -61 Q-11 -72 4 -89 Q0 -75 9 -71 Q6 -62 0 -58 L1 -74 Z',
  ice: 'M0 -93 L5 -73 L0 -57 L-5 -73 Z M-13 -78 L-7 -75 L-4 -66 Z M13 -78 L7 -75 L4 -66 Z',
  wood: 'M-4 -59 Q-15 -75 10 -88 Q13 -68 0 -60 Q6 -73 6 -78 Z',
  wind: 'M-16 -59 Q-3 -60 2 -75 C10 -97 30 -68 11 -71 C24 -78 9 -85 5 -71 Q0 -58 -16 -59',
  earth: 'M-12 -78 L0 -86 L12 -78 L7 -63 L0 -59 L-7 -63 Z M-7 -76 L0 -66 L7 -76 L0 -80 Z',
};

function mark(scene: Phaser.Scene, b: Breath): string {
  const key = 'breath-mark-' + b;
  if (scene.textures.exists(key)) return key;
  const [light, bright, body, edge] = BREATH[b].glow;
  scene.textures.addCanvas(key, canvas(192, 192, 1, ({ g }) => {
    g.translate(96, 96);
    const petal = new Path2D(MARK[b]);
    const metal = g.createLinearGradient(0, -58, 0, -91);
    metal.addColorStop(0, light); metal.addColorStop(.5, bright); metal.addColorStop(1, body);
    g.shadowBlur = 5; g.shadowColor = body;
    for (let i = 0; i < 6; i++) {
      g.strokeStyle = edge; g.lineWidth = 2;
      g.stroke(petal); g.fillStyle = metal; g.fill(petal, 'evenodd');
      g.beginPath();
      g.arc(0, 0, 54, -1.95, -1.19); g.strokeStyle = bright; g.stroke();
      g.beginPath();
      g.arc(0, 0, 61, -1.39, -.7); g.lineWidth = 1; g.strokeStyle = light; g.stroke();
      g.rotate(Math.PI / 3);
    }
  }));
  return key;
}

export function stream(scene: Phaser.Scene, particles: readonly { air: Breath; key: string }[], m: number, vigor: number, combo: boolean,
  endX: number, endY: number, mouth: () => Point, effect?: { step(t: number): void; destroy(): void }): void {
  const first = particles[0];
  if (!first) return;
  const count = (combo ? 15 : 10) + 2 * vigor, gap = (combo ? 540 : 340) / count;
  const duration = FLIGHT + Math.max(BURST, (count - 1) * gap);
  const scale = m / 320 * (combo ? 1.2 : 1);
  const ring = scene.add.image(endX, endY, mark(scene, first.air)).setDepth(6.5).setVisible(false);
  const shots: (Point & { angle: number; lane: number })[] = [];
  // 合擊的每種本命氣息各自重用飛屑，沿用同一條時間軸和總粒子數。
  const pools = particles.map(({ air, key }) => ({ air, key, sprites: [] as Phaser.GameObjects.Image[], used: 0 }));
  function take(pool: typeof pools[number], depth: number) {
    const p = pool.sprites[pool.used++] ??= scene.add.image(0, 0, pool.key);
    if (p.depth !== depth) p.setDepth(depth);
    return p.setVisible(true);
  }
  // 共用一條時間軸，慢幀直接跳過已消散的粒子，不補發一整排延遲事件。
  const clock = { ms: 0 };
  scene.tweens.add({ targets: clock, ms: duration, duration, onUpdate: () => {
    for (const pool of pools) pool.used = 0;
    for (let i = 0; i < count; i++) {
      const t = (clock.ms - i * gap) / FLIGHT;
      if (t < 0) break;
      if (t >= 1) continue;
      if (!shots[i]) {
        const { x, y } = mouth();
        shots[i] = { x, y, angle: Math.atan2(endY - y, endX - x), lane: Math.sin(i * 2.4) };
      }
      const { x, y, angle, lane } = shots[i]!;
      const arc = Math.sin(t * Math.PI);
      let lift = 0, spin = 0, size = 1;
      const pool = pools[i % pools.length]!;
      switch (pool.air) {
        case 'fire': lift = .19 * lane * t - .08 * t * t; size = 1.4; break;
        case 'ice': lift = .25 * lane * t; spin = lane * .18; break;
        case 'wood': lift = .29 * Math.sin(6 * t + i) * arc; spin = lane * 4 * t; size = .76; break;
        case 'wind': lift = .34 * Math.sin(7 * t + i % 2 * Math.PI) * arc; spin = .55 * Math.cos(t * 7 + i % 2 * Math.PI); size = 1.4; break;
        case 'earth': lift = -(.36 + lane * .18) * arc; spin = lane * t * 6; size = .72; break;
      }
      take(pool, 6).setPosition(x + (endX - x) * t, y + (endY - y) * t + lift * m).setRotation(angle + spin)
        .setScale(scale * size * (.22 + .83 * arc)).setAlpha(Math.min(1, (1 - t) * 5));
    }
    const t = (clock.ms - FLIGHT) / BURST;
    effect?.step(t);
    ring.setVisible(t >= 0 && t < 1);
    if (ring.visible) {
      ring.setScale(scale * (2.5 - 1.3 * (1 - t) ** 3)).setAlpha(1 - t * t);
      for (let i = 0; i < 10; i++) {
        const pool = pools[i % pools.length]!, b = pool.air;
        const dy = b === 'earth' ? t * t : b === 'fire' ? -t : b === 'wood' ? .45 * t * t : 0;
        const angle = i * Math.PI / 5 + (b === 'wind' ? 3 * t : 0);
        const d = m * (.4 + i % 3 * .14) * t * (2 - t);
        take(pool, 7).setPosition(endX + Math.cos(angle) * d, endY + Math.sin(angle) * d + dy * m)
          .setScale(scale * .48).setRotation(angle + (b === 'ice' ? 0 : b === 'wind' ? Math.PI / 2 : t * 3)).setAlpha(1 - t * t);
      }
    }
    for (const { used, sprites } of pools) for (let i = used; i < sprites.length; i++) sprites[i]!.setVisible(false);
  }, onComplete: () => {
    for (const { sprites } of pools) for (const p of sprites) p.destroy();
    effect?.destroy();
    ring.destroy();
  } });
}
