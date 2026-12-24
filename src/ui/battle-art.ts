/** 喚名戰的圖片登記：主角動作、對手、背景。沒有登記的自動改用墨線小人 */
import type { DragonStage } from '../save/types.ts';
import millstoneDawn from '../../assets/battle/millstone-dawn.webp';
import sylvieIdle from '../../assets/battle/actors/sylvie-idle.webp';
import sylvieAttack from '../../assets/battle/actors/sylvie-attack.webp';
import sylvieGuard from '../../assets/battle/actors/sylvie-guard.webp';
import sylvieHurt from '../../assets/battle/actors/sylvie-hurt.webp';
import dragonIdle from '../../assets/battle/actors/dragon-idle.webp';
import dragonBreath from '../../assets/battle/actors/dragon-breath.webp';
import dragonHurt from '../../assets/battle/actors/dragon-hurt.webp';
import juvenileIdle from '../../assets/battle/actors/juvenile-idle.webp';
import juvenileBreath from '../../assets/battle/actors/juvenile-breath.webp';
import juvenileHurt from '../../assets/battle/actors/juvenile-hurt.webp';
import stoneOxBlank from '../../assets/foes/stone-ox-blank.webp';
import stoneOxCharge from '../../assets/foes/stone-ox-charge.webp';
import stoneOxRestored from '../../assets/foes/stone-ox-restored.webp';
import parchmentWyvernBlank from '../../assets/foes/parchment-wyvern-blank.webp';
import parchmentWyvernCharge from '../../assets/foes/parchment-wyvern-charge.webp';
import parchmentWyvernRestored from '../../assets/foes/parchment-wyvern-restored.webp';
import gateGargoyleBlank from '../../assets/foes/gate-gargoyle-blank.webp';
import gateGargoyleCharge from '../../assets/foes/gate-gargoyle-charge.webp';
import gateGargoyleRestored from '../../assets/foes/gate-gargoyle-restored.webp';
import strawGuardBlank from '../../assets/foes/straw-guard-blank.webp';
import strawGuardCharge from '../../assets/foes/straw-guard-charge.webp';
import strawGuardRestored from '../../assets/foes/straw-guard-restored.webp';
import grainMeasureBlank from '../../assets/foes/grain-measure-blank.webp';
import grainMeasureCharge from '../../assets/foes/grain-measure-charge.webp';
import grainMeasureRestored from '../../assets/foes/grain-measure-restored.webp';
import loosePageBlank from '../../assets/foes/loose-page-blank.webp';
import loosePageCharge from '../../assets/foes/loose-page-charge.webp';
import loosePageRestored from '../../assets/foes/loose-page-restored.webp';

/** 等身戰鬥主角。畫布、比例、腳底位置見 docs/art-tasks.md；新動作交件後加進 poses（attack、guard、hurt、breath） */
export const ACTOR_ART: Record<string, { perMeter: number; foot: readonly [number, number]; poses: { idle: string } & Record<string, string> }> = {
  sylvie: { perMeter: 500, foot: [480, 992], poses: { idle: sylvieIdle, attack: sylvieAttack, guard: sylvieGuard, hurt: sylvieHurt } },
  dragon: { perMeter: 1000, foot: [480, 992], poses: { idle: dragonIdle, breath: dragonBreath, hurt: dragonHurt } },
  juvenile: { perMeter: 560, foot: [480, 992], poses: { idle: juvenileIdle, breath: juvenileBreath, hurt: juvenileHurt } },
};

/** 目前有圖的龍階段；青年龍以上先沿用少年龍 */
export const dragonActor = (stage: DragonStage): 'dragon' | 'juvenile' => (stage === 'egg' || stage === 'hatchling' ? 'dragon' : 'juvenile');

/** 對手姿勢：blank 失名、charge 蓄力、restored 復名 */
export const FOES: Record<string, { blank: string; charge?: string; restored?: string }> = {
  'stone-ox': { blank: stoneOxBlank, charge: stoneOxCharge, restored: stoneOxRestored },
  'parchment-wyvern': { blank: parchmentWyvernBlank, charge: parchmentWyvernCharge, restored: parchmentWyvernRestored },
  'gate-gargoyle': { blank: gateGargoyleBlank, charge: gateGargoyleCharge, restored: gateGargoyleRestored },
  'straw-guard': { blank: strawGuardBlank, charge: strawGuardCharge, restored: strawGuardRestored },
  'grain-measure': { blank: grainMeasureBlank, charge: grainMeasureCharge, restored: grainMeasureRestored },
  'loose-page': { blank: loosePageBlank, charge: loosePageCharge, restored: loosePageRestored },
};
/** 沒有專屬背景的地區先用石磨鎮 */
export const SCENES: Record<string, string> = { millstone: millstoneDawn, 'silent-granary': millstoneDawn };
