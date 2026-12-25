/** 行囊與龍巢共用同一份預覽。依照餵食時的上限，只顯示這一口真正能補的量。 */
import type { Item } from '../../../src/content/schema.ts';
import { applyInteraction } from '../../../src/engine/dragon.ts';
import { CARE } from '../../../src/save/actions.ts';
import type { SaveData } from '../../../src/save/types.ts';

export function meal(dragon: SaveData['dragon'], food: Extract<Item, { kind: 'food' }>) {
  const { needs, sleeping } = dragon;
  const reason = sleeping ? '牠睡著了' : needs.hunger >= CARE.fullAt ? '牠吃飽了' : '';
  const next = applyInteraction(needs, 'feed', food.effect);
  const gain = (key: 'hunger' | 'mood') => Math.round(next[key]) - Math.round(needs[key]);
  return { disabled: !!reason, text: reason || `飽食 +${gain('hunger')}　心情 +${gain('mood')}` };
}

/** 出發前先備齊大地圖。關閉行囊、換存檔或連點時，過期的回呼不得扣道具。 */
export function journeyHome(
  valid: () => boolean,
  prepare: (arrive: () => void) => void,
  spend: () => boolean,
  enter: () => void,
) {
  if (!valid()) return;
  let arrived = false;
  prepare(() => {
    if (arrived || !valid()) return;
    arrived = true;
    if (spend()) enter();
  });
}
