/** 正式美術（docs/art-tasks.md 交件）。沒有登記的人物與對手，自動改用墨線小人 */
import millstoneDawn from '../../assets/battle/millstone-dawn.webp';
import lionBlank from '../../assets/foes/gate-lion-blank.webp';
import kiteBlank from '../../assets/foes/paper-kite-blank.webp';
import oxBlank from '../../assets/foes/stone-ox-blank.webp';
import oxRestored from '../../assets/foes/stone-ox-restored.webp';
import dragonExcited from '../../assets/portraits/dragon-excited.webp';
import dragonHungry from '../../assets/portraits/dragon-hungry.webp';
import dragonNeutral from '../../assets/portraits/dragon-neutral.webp';
import dragonSad from '../../assets/portraits/dragon-sad.webp';
import sylvieDetermined from '../../assets/portraits/sylvie-determined.webp';
import sylvieGentle from '../../assets/portraits/sylvie-gentle.webp';
import sylvieNeutral from '../../assets/portraits/sylvie-neutral.webp';
import sylvieSad from '../../assets/portraits/sylvie-sad.webp';
import sylvieSurprised from '../../assets/portraits/sylvie-surprised.webp';
import thomasMoved from '../../assets/portraits/thomas-moved.webp';
import thomasNeutral from '../../assets/portraits/thomas-neutral.webp';

const PORTRAITS: Record<string, { neutral: string } & Record<string, string>> = {
  sylvie: { neutral: sylvieNeutral, gentle: sylvieGentle, smile: sylvieGentle, determined: sylvieDetermined, surprised: sylvieSurprised, sad: sylvieSad },
  dragon: { neutral: dragonNeutral, excited: dragonExcited, smile: dragonExcited, sad: dragonSad, hungry: dragonHungry },
  thomas: { neutral: thomasNeutral, gentle: thomasMoved, sad: thomasMoved },
};
export const portraitOf = (who: string, expr = 'neutral'): string | undefined => PORTRAITS[who]?.[expr] ?? PORTRAITS[who]?.neutral;

export const FOES: Record<string, { blank: string; restored?: string }> = {
  'stone-ox': { blank: oxBlank, restored: oxRestored },
  'paper-kite': { blank: kiteBlank },
  'gate-lion': { blank: lionBlank },
};
export const SCENES: Record<string, string> = { millstone: millstoneDawn };
