/** 全書第一場戰鬥的三句提示：說哪一句、什麼時候說。每句一輩子只說一次，記成旗標（docs/battle.md「第一場的三句話」） */
import type { SaveData } from '../save/types.ts';
import { firstFight } from '../engine/first.ts';
import { redSign } from '../engine/duel.ts';

export interface Tip { id: 'warn' | 'name' | 'star'; who: 'sylvie' | 'dragon'; text: string }
/** 紅色預告過了就看不到，所以排最前面 */
export const TIPS: readonly Tip[] = [
  // 只說價錢，不叫孩子現在就按：剛翻開的書是「交給夥伴」，沒有守護鈕，手上也可能一顆星都沒有
  { id: 'warn', who: 'sylvie', text: '紅牌子是牠要用力了。這時「守護」只要一顆星，我就能擋住。' },
  { id: 'name', who: 'sylvie', text: '看，牠的名字亮了。答對越多，亮越多字。' },
  { id: 'star', who: 'dragon', text: '答對就有星星！三顆，我就能噴一大口氣。' },
];
export const flagOfTip = (id: Tip['id']): string => `tip-fight-${id}`;
/** 一句停多久；上一句收掉或剛答完題，等一下再說 */
export const TIP_MS = 7000, TIP_WAIT = 1300;

/** 現在該說哪一句。answers 是這一場答過幾題，right 是答對幾題 */
export function tipNow(save: SaveData, period: number, { answers, right }: { answers: number; right: number }): Tip | undefined {
  if (!firstFight(save) || answers === 0) return undefined;
  const on = { warn: redSign({ turn: answers, acted: false }, { period }), name: right > 0, star: right > 0 };
  return TIPS.find((t) => on[t.id] && !save.progress.flags.includes(flagOfTip(t.id)));
}
