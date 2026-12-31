/** 受力與回穩只影響畫面。沿用現有碎屑的主材，懸空看實際離地高度。 */
import type Phaser from 'phaser';
import type { Foe } from '../../src/content/schema.ts';
import { canvas } from '../../src/ui/world/ink.ts';
import { HIT_MATERIALS } from './impact.ts';

const blows = {
  // 接觸停頓（毫秒）、水平退讓（公尺）、回穩（毫秒）
  singe: [16, .043, 105], cut: [27, .092, 118], slash: [43, .155, 204],
  breath: [52, .207, 244], finish: [72, .274, 290],
  strike: [38, .121, 196], heavy: [61, .188, 278],
} as const;
export type Blow = keyof typeof blows;
export type LightLevel = (remaining: number) => void;
type Surface = NonNullable<typeof HIT_MATERIALS[string]>[number];
const resistance: Partial<Record<Surface, number>> = {
  stone: 1.55, slate: 1.48, steel: 1.34, bronze: 1.4, spark: 1.27, shell: 1.16,
  paper: .69, straw: .77, feather: .83, cloth: .73, ink: .8, cider: .86,
};
type Body = Pick<Foe, 'id' | 'height' | 'lift'>;
/** 試玩只動命中節拍，保留原設定方便同場對照。 */
export type HitPause = 'original' | 'accent';
const accent: Partial<Record<Blow, number>> = { slash: 62, breath: 74, finish: 101 };
function contact(hit: Blow, body: Body, mode: HitPause) {
  const material = HIT_MATERIALS[body.id]?.[0];
  const mass = Math.max(.6, Math.min(2, ((material && resistance[material]) ?? 1) * Math.pow(body.height / 1.6, .3)));
  const base = blows[hit][0], factor = .78 + .22 * mass;
  const hold = mode === 'accent' ? (accent[hit] ?? base) : base;
  return { mass, hold: Math.round(hold * factor), tint: Math.round(base * factor) };
}

export const SWORD = { step: 110, hit: 235 } as const;
export function swordTiming(body: Body, damage: number, quiet: boolean, mode: HitPause = 'accent') {
  if (quiet || mode === 'original' || !(damage > 0)) return;
  return { duration: SWORD.hit - SWORD.step, hold: contact('slash', body, mode).hold };
}

export function response(hit: Blow, body: Body, room: number, tall: number, mode: HitPause = 'accent') {
  const [, slide, settle] = blows[hit];
  const { mass, hold, tint } = contact(hit, body, mode);
  const air = body.lift > 0;
  const shift = slide / mass;
  const lean = Math.min(.126, shift * (air ? .6 : .42));
  // 旋轉後最外緣增加量不超過高度乘以弧度。計入待機呼吸的伸展。
  // 貼近畫面邊緣時留一段給末劍，避免普攻和合擊都直接撞上同一條界線。
  const reach = Math.min(1, Math.pow(slide / blows.finish[1], .60 * Math.sqrt(mass)));
  const fit = Math.min(1, reach * Math.max(0, room) / (shift + lean * tall * 1.018));
  const duration = Math.round(settle * (.78 + .22 * mass + (air ? .18 : 0)));
  // 每刀間隔 150 毫秒，普通揮劍在第 235 毫秒接觸、第 480 毫秒可再行動。
  const budget = hit === 'cut' ? 150 : hit === 'slash' ? 245 : hit === 'breath' ? 400 : 490;
  return {
    // 從原本的回穩時間挪給接觸，讓每次收招與退色都在原來的時間完成。
    hold, tint, duration: Math.min(duration + tint, budget) - hold,
    shift: shift * fit, lean: lean * fit, air,
    peak: air ? .28 : .19 + .076 * mass,
    rebound: air ? .17 : .065 / mass,
    dust: air || hit === 'cut' || hit === 'singe' ? 0 : Math.min(1.4, (mass - .44) * slide * 5),
  };
}

/** 兩側碎沙與斜向刮痕共用一張透明圖，重心越低塵帶越寬。 */
function grit(scene: Phaser.Scene, x: number, floor: number) {
  const key = 'battle-foot-grit';
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, canvas(192, 54, 1, (pen) => {
    const { g } = pen;
    for (let i = 0; i < 72; i++) {
      const side = i % 2 ? 1 : -1, u = pen.rnd(), h = u * u * 26;
      const a = 96 + side * (12 + 70 * u), b = 42 - pen.rnd(0, h);
      pen.blot(a, b, pen.rnd(4, 13), i % 3 ? '#dab27c' : '#6a4830', .22);
      const r = pen.rnd(.5, 2.3);
      g.fillStyle = i % 3 ? '#ffe3a7' : '#583520';
      g.beginPath(); g.moveTo(a, b - r); g.lineTo(a + r * 2, b); g.lineTo(a - r, b + r); g.fill();
    }
    for (let i = 0; i < 9; i++) {
      const a = pen.rnd(17, 120), b = pen.rnd(40, 50);
      pen.line([[a, b], [a + pen.rnd(24, 51), b - 1]], 1.2, i % 2 ? '#523421' : '#ffe8ba', .65);
    }
  }));
  return scene.add.image(x, floor, key).setOrigin(.5, .83).setDepth(4.6).setVisible(false);
}

type Actor = { x: number; y: number; img: Phaser.GameObjects.Image };
/** 同一條時間軸處理接觸、退讓、反彈與落塵。連招中斷時把當下姿態交給下一擊。 */
export function recoil(scene: Phaser.Scene, actor: Actor, m: number, direction: 1 | -1, motion: ReturnType<typeof response>,
  light?: LightLevel) {
  const { img, x, y } = actor;
  const { hold, tint, duration, shift, lean, peak, rebound, dust } = motion;
  const start = img.x, tilt = img.rotation, dx = direction * shift * m;
  const sand = dust > .16 ? grit(scene, x, y) : undefined;
  const clock = { ms: 0 };
  let touching = true, pushed = false;
  if (light) light(1);
  else img.setTint(0xffdda6);
  const release = () => {
    if (!touching) return;
    if (light) light(0);
    else img.clearTint();
    touching = false;
  };
  const clear = () => { release(); sand?.destroy(); };
  return scene.tweens.add({
    targets: clock, ms: hold + duration, duration: hold + duration,
    onUpdate: () => {
      if (clock.ms >= tint) release();
      else light?.(1 - clock.ms / tint);
      if (clock.ms < hold) return;
      const elapsed = (clock.ms - hold) / duration;
      // 慢幀若直接跨過退讓，先給一次落腳。已到收尾就不補播，也不延長回合。
      const t = !pushed && elapsed < .8 ? Math.min(peak, elapsed) : elapsed;
      if (t >= peak * .72) pushed = true;
      // 前段保留上一次揮擊留下的位移，後段擦過平衡點再收回。
      const rest = Math.max(0, 1 - t / peak) ** 3;
      const u = Math.max(0, (t - peak) / (1 - peak));
      const impulse = (1 - rest) * (1 - u) ** 2 * (1 - (2 + 7 * rebound) * u);
      img.setX(x + (start - x) * rest + dx * impulse);
      img.setRotation(tilt * rest + direction * lean * impulse);
      if (sand) {
        const spread = 1 - (1 - t) ** 3;
        const width = m * (.68 + .67 * dust) * (.45 + spread);
        sand.setVisible(true).setX(x + dx * spread).setDisplaySize(width, width * .265)
          .setAlpha(Math.min(.92, dust) * Math.min(1, t * 8) * (1 - t * t));
      }
    },
    onStop: clear,
    onComplete: () => { clear(); img.setX(x).setRotation(0); },
  });
}
