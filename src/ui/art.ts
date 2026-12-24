/** 正式美術（docs/art-tasks.md 交件）。沒有登記的人物與對手，自動改用墨線小人 */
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

/** 小說頁插圖，鍵為「章節編號/節點」。沒有登記就只顯示文字（檔名規格見 docs/art-tasks.md） */
const TALES: Record<string, string> = {};
export const taleArt = (chapter: string, node: string): string | undefined => TALES[`${chapter}/${node}`];
