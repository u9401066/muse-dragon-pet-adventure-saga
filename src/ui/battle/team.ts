/** 商店試算、試煉和實戰用同一套裝備與夥伴規則。查詢不依賴畫面流程或 React。 */
import { attuned, breathOf, BREATHS, forceOf } from '../../engine/breath.ts';
import { absent } from '../../engine/company.ts';
import type { Team } from '../../engine/duel.ts';
import { forged, perksOf } from '../../engine/gear.ts';
import { levelOf } from '../../engine/growth.ts';
import { skillsOf } from '../../engine/skilltree.ts';
import type { SaveData } from '../../save/types.ts';
import { content, foeById, itemById } from '../content.ts';

export const perksIn = (save: SaveData) => perksOf(save.equipment,
  (id) => forged(itemById(id), save.progress.tempered), save.progress.lifted, content.sets, save.sylvie);

export const teamFor = (save: SaveData, id: string): Team => ({
  perks: perksIn(save),
  arts: [...skillsOf(save, 'sylvie'), ...skillsOf(save, 'dragon')].map((s) => s.id),
  equipment: save.equipment, stage: save.dragon.stage, sylvieLevel: save.sylvie.level,
  solo: absent('sylvie', save.progress), level: levelOf(save.dragon.xp),
  mastery: forceOf(save, breathOf(foeById(id).kind)),
  force: Object.fromEntries(BREATHS.map((b) => [b, forceOf(save, b)])),
  attuned: attuned(save),
});
