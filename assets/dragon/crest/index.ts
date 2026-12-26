/** 認名後才用。每個姿勢和同名角色圖共用全幅座標。 */
import { crestAt, type Crest } from '../../../src/engine/crest.ts';
import type { DragonStage } from '../../../src/save/types.ts';
import hatchlingIdle from './hatchling-idle.webp';
import hatchlingBreath from './hatchling-breath.webp';
import hatchlingHurt from './hatchling-hurt.webp';
import juvenileIdle from './juvenile-idle.webp';
import juvenileBreath from './juvenile-breath.webp';
import juvenileHurt from './juvenile-hurt.webp';
import youngIdle from './young-idle.webp';
import youngBreath from './young-breath.webp';
import youngHurt from './young-hurt.webp';
import adultIdle from './adult-idle.webp';
import adultBreath from './adult-breath.webp';
import adultHurt from './adult-hurt.webp';
import ancientIdle from './ancient-idle.webp';
import ancientBreath from './ancient-breath.webp';
import ancientHurt from './ancient-hurt.webp';

const drawings = {
  hatchling: { idle: hatchlingIdle, breath: hatchlingBreath, hurt: hatchlingHurt },
  juvenile: { idle: juvenileIdle, breath: juvenileBreath, hurt: juvenileHurt },
  young: { idle: youngIdle, breath: youngBreath, hurt: youngHurt },
  adult: { idle: adultIdle, breath: adultBreath, hurt: adultHurt },
  ancient: { idle: ancientIdle, breath: ancientBreath, hurt: ancientHurt },
};

export function markings(stage: DragonStage, crest?: Crest) {
  return stage !== 'egg' && crest === crestAt(stage) ? drawings[stage] : undefined;
}

export function crestTextures(stage: DragonStage, crest?: Crest): [string, string][] {
  return Object.entries(markings(stage, crest) ?? {}).map(([pose, url]) => [`crest-${stage}-${pose}`, url]);
}
