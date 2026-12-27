/** 認名以後身上的紋路（issue #33 第十三題 C，docs/dragon-lineage.md 第 9 節）。純函式：從劇情進度推算，存檔沒有這一格 */
import { petName } from './names.ts';
import type { DragonStage, SaveData } from '../save/types.ts';

/** none 還沒認名；part 認了名，還沒長成古龍；full 認了名的古龍 */
export type Crest = 'none' | 'part' | 'full';

/** 認名的那一幕，和牠說出名字以後、下一段以前的格子 */
export const NAMING = { script: 'm7-nine-oclock', after: ['n16b', 'n16c', 'n17', 'n17b', 'n18', 'n19'] } as const;

/** 認名以前還沒替牠取名字的，問一次「要不要替牠取個名字」；答過就記這個旗標，不再問 */
export const ASKED = 'tip-name';
/** 只在還沒翻開認名那一幕的時候問。讀到一半的、再走一次的都不打斷 */
export const askName = ({ dragon, progress }: SaveData, script: string): boolean =>
  script === NAMING.script && !progress.story[script] && !petName(dragon) && !progress.flags.includes(ASKED);

/** 牠自己說過要寫下哪一個名字了。重讀時結局還在，不會又變回沒認 */
export const namedItself = ({ progress }: SaveData): boolean => {
  const s = progress.story[NAMING.script];
  return !!s && (s.ending !== null || s.beat > 0 || (NAMING.after as readonly (string | null)[]).includes(s.at));
};
/** 認了名以後，這麼大的龍身上有多少紋路 */
export const crestAt = (stage: DragonStage): Crest => (stage === 'ancient' ? 'full' : 'part');
export const crestOf = (save: SaveData): Crest => (namedItself(save) ? crestAt(save.dragon.stage) : 'none');
