/** 校銘戰的圖片登記：主角動作、對手、背景。沒有登記的自動改用墨線小人 */
import type { DragonStage } from '../save/types.ts';
import millstoneDawn from '../../assets/battle/millstone-dawn.webp';
import dragonIdle from '../../assets/battle/actors/dragon-idle.webp';
import juvenileIdle from '../../assets/battle/actors/juvenile-idle.webp';
import sylvieIdle from '../../assets/battle/actors/sylvie-idle.webp';
import lionBlank from '../../assets/foes/gate-lion-blank.webp';
import kiteBlank from '../../assets/foes/paper-kite-blank.webp';
import oxBlank from '../../assets/foes/stone-ox-blank.webp';
import oxRestored from '../../assets/foes/stone-ox-restored.webp';

/** 等身戰鬥主角。畫布、比例、腳底位置見 docs/art-tasks.md；新動作交件後加進 poses（attack、guard、hurt、breath） */
export const ACTOR_ART: Record<string, { perMeter: number; foot: readonly [number, number]; poses: { idle: string } & Record<string, string> }> = {
  sylvie: { perMeter: 500, foot: [480, 992], poses: { idle: sylvieIdle } },
  dragon: { perMeter: 1000, foot: [480, 992], poses: { idle: dragonIdle } },
  juvenile: { perMeter: 560, foot: [480, 992], poses: { idle: juvenileIdle } },
};

/** 目前有圖的龍階段；青年龍以上先沿用少年龍 */
export const dragonActor = (stage: DragonStage): 'dragon' | 'juvenile' => (stage === 'egg' || stage === 'hatchling' ? 'dragon' : 'juvenile');

/** 對手姿勢：blank 失銘、charge 蓄力、restored 復原 */
export const FOES: Record<string, { blank: string; charge?: string; restored?: string }> = {
  'stone-ox': { blank: oxBlank, restored: oxRestored },
  'paper-kite': { blank: kiteBlank },
  'gate-lion': { blank: lionBlank },
};
/** 沒有專屬背景的地區先用石磨鎮 */
export const SCENES: Record<string, string> = { millstone: millstoneDawn, 'silent-granary': millstoneDawn };
