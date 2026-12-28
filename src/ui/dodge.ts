/** 整本書只說一次怎麼躲失名者：說過了沒有、誰來說（docs/foe-ecology.md 4.9）。畫面在 Dodge.tsx */
import { absent } from '../engine/company.ts';
import type { SaveData } from '../save/types.ts';
import { metNoOne } from './met.ts';

/** 說過的旗標 */
export const DODGE = 'tip-dodge';
export const DODGE_LINE = '牠過來了。想躲就往旁邊走，牠追不快。';
/** 在野外遇過了：有一隻住下來，或今天在野外打過 */
const wise = ({ progress: { settled, flags }, daily: { wild } }: SaveData): boolean => flags.includes(DODGE) || Object.keys(settled).length > 0 || wild.right + wild.wins + wild.lost > 0;
/** 希爾薇在就她說，不在就小龍說；兩個都不在，或已經說過了，就是 null */
export const dodgeTeller = (save: SaveData): 'sylvie' | 'dragon' | null => {
  const { progress, dragon } = save;
  if (wise(save) || metNoOne(progress)) return null;
  return !absent('sylvie', progress) ? 'sylvie' : dragon.stage !== 'egg' && !absent('dragon', progress) ? 'dragon' : null;
};
