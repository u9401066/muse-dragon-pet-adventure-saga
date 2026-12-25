/** 戰鬥專用龍圖依階段分開載入。行走地圖只需匯入 growth.ts。 */
import type { DragonStage } from '../../src/save/types.ts';
import { BREATH, LOOKS } from '../../src/engine/breath.ts';
import { dragonProfile } from './growth.ts';
import egg from './egg.webp';
import youngIdle from '../battle/actors/young-idle.webp';
import youngBreath from '../battle/actors/young-breath.webp';
import youngHurt from '../battle/actors/young-hurt.webp';
import adultIdle from '../battle/actors/adult-idle.webp';
import adultBreath from '../battle/actors/adult-breath.webp';
import adultHurt from '../battle/actors/adult-hurt.webp';
import ancientIdle from '../battle/actors/ancient-idle.webp';
import ancientBreath from '../battle/actors/ancient-breath.webp';
import ancientHurt from '../battle/actors/ancient-hurt.webp';

export type Grown = 'young' | 'adult' | 'ancient';
export const grown = (stage: DragonStage): stage is Grown => stage === 'young' || stage === 'adult' || stage === 'ancient';
export const actions = ['idle', 'breath', 'hurt'] as const;
const poses = {
  young: { idle: youngIdle, breath: youngBreath, hurt: youngHurt },
  adult: { idle: adultIdle, breath: adultBreath, hurt: adultHurt },
  ancient: { idle: ancientIdle, breath: ancientBreath, hurt: ancientHurt },
};

export function stageTextures(stage: DragonStage): [string, string][] {
  if (stage === 'egg') return [['actor-egg-idle', egg]];
  return grown(stage) ? actions.map(pose => ['actor-' + stage + '-' + pose, poses[stage][pose]]) : [];
}

/** 大龍依遠近站到希爾薇後方。保留前景劍擊、預告、受擊後退與龍口到對手的間距。
 * 1200×1024 三姿共用腳底 (600,992)，待機實高 840 像素，最大左右各 580 像素。 */
export function dragonFrame(stage: DragonStage, w: number, h: number, m: number, foeLeft: number) {
  const { height, flight } = dragonProfile(stage);
  if (!grown(stage)) {
    const small = stage !== 'juvenile';
    return { x: w * (small ? .414 : .31), y: h * (small ? .975 : .83), tall: height * m, dash: stage === 'egg' ? 0 : 10 };
  }
  const dash = Math.min(8, w * .045 * (1.25 - flight));
  const y = h * (.89 - flight * .045);
  const right = Math.min(w * .55, foeLeft - 5) - dash;
  const x = Math.min(w * .30, (right + 6) / 2);
  const cap = Math.min((right - x) * 840 / 580, (y - Math.min(105, h * .40)) / 1.018);
  const tall = Math.min(height * m, cap * (.80 + .20 * flight));
  return { x, y, tall, dash };
}

/** 左翼到角尖的鱗光。顏色由玩家收藏的外觀決定，不影響對手所需的氣息。 */
export function scaleColors(look?: string): string[] {
  const needs = LOOKS.find(l => l.id === look)?.needs;
  if (!needs) return [];
  if (typeof needs !== 'number') return needs.map(b => BREATH[b].glow[2]);
  if (needs === 3) return ['#273682', '#6b5eb0', '#f3cf78'];
  if (needs === 4) return ['#4172bf', '#5fe5ca', '#bba3ee', '#fcb291'];
  return ['#e96e44', '#eac766', '#69bf72', '#53b1e8', '#966ddc'];
}

/** 吐息圖開口處，使用原圖像素。 */
export const muzzle = { dragon: [898, 552], juvenile: [974, 505], young: [1119, 357], adult: [1128, 384], ancient: [1131, 396] } as const;

/** 龍巢和戰鬥共用。只在上色時繪一次，保留透明背景與原圖高光紋理。 */
export function paintScales(g: CanvasRenderingContext2D, image: CanvasImageSource, colors: readonly string[]) {
  g.drawImage(image, 0, 0, 600, 512);
  const grad = g.createLinearGradient(52, 352, 535, 120);
  colors.forEach((c, i) => grad.addColorStop(i / Math.max(1, colors.length - 1), c));
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = .66;
  g.fillStyle = grad;
  g.fillRect(0, 0, 600, 512);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(image, 0, 0, 600, 512);
  g.restore();
}
