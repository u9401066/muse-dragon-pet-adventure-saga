/** 畫面之間怎麼接：目前蓋在地圖上的是哪一張面板，以及一場戰鬥的來歷 */
import type { Encounter } from '../../assets/battle/encounters/road.ts';
import type { Question, Zone, ZoneObject } from '../content/schema.ts';
import type { Breath } from '../engine/breath.ts';
import type { Start } from '../engine/duel.ts';
import type { Part } from '../engine/quest.ts';
import type { SurveyQuestion } from '../engine/survey.ts';
import type { Gains } from '../save/actions.ts';
import type { DragonStage, SaveData } from '../save/types.ts';
import { curseFoe, foeById, heartFoe, itemById, kingdom } from './content.ts';
import type { JournalTab } from './Journal.tsx';

/** object：鎮上的對手；next：劇情戰勝利後的節點；script：正在走的主線或支線 */
export type Fight = { /** 開戰前走過、還沒存的岔路；贏了才記 */ turns?: readonly string[]; foe: string; object: string | null; next: string | null; script: string | null; /** 正在解咒的物品 */ curse?: string; /** 心石試煉的哪一層；開戰時就定下來 */ heart?: { breath: Breath; layer: number; won: number } };
export type Overlay =
  | { kind: 'story'; script: string; at: string; until?: string | undefined }
  | { kind: 'talk'; o: ZoneObject; line: number }
  | { kind: 'ask'; o: ZoneObject }
  | { kind: 'battle'; fight: Fight; start: Start }
  | { kind: 'camp'; fight: Fight; missed: Question[] }
  | { kind: 'road'; encounter: Encounter }
  | { kind: 'survey'; q: SurveyQuestion; picked: number[]; place: string }
  | { kind: 'evolve'; from: DragonStage; to: DragonStage; look: string; heart: Breath }
  | { kind: 'hearts'; at: Breath | null; won: boolean }
  | { kind: 'part'; part: Part } | { kind: 'closed'; zone: Zone } | { kind: 'wayside'; id: string }
  | { kind: 'shop'; id: string } | { kind: 'forge' } | { kind: 'dictation'; script: string } | { kind: 'settings' } | { kind: 'bag' } | { kind: 'nest' } | { kind: 'book'; tab?: JournalTab } | { kind: 'map' } | { kind: 'town' } | { kind: 'recap' } | { kind: 'practice' } | { kind: 'posts' } | { kind: 'again'; script: string };

/** 找回名字的對手再來練習，會跟著龍一起變壯；第一次遇到的不變 */
export const GROWN: Record<DragonStage, number> = { egg: 1, hatchling: 1, juvenile: 1.25, young: 1.6, adult: 2.1, ancient: 2.8 };
export const rival = (f: Fight, save: SaveData) => {
  if (f.heart) return heartFoe(f.heart.breath, f.heart.layer, f.heart.won);
  if (f.curse) return curseFoe(f.curse);
  const foe = foeById(f.foe);
  return save.progress.restored.includes(f.foe) ? { ...foe, hp: Math.round(foe.hp * GROWN[save.dragon.stage]) } : foe;
};
/** 解咒與試煉：借用失名者的樣子，不算在圖鑑裡 */
export const rite = (f: Fight) => (f.heart ? 'heart' as const : f.curse ? 'curse' as const : undefined);
/** 落敗紀錄記在誰名下 */
export const against = (f: Fight) => (f.heart ? `heart:${f.heart.breath}` : f.curse ? `curse:${f.curse}` : f.foe);

export const home = kingdom.center;
/** 城門外的大道 */
export const START: [number, number] = [home.at[0], home.at[1] + 2.4];
export const stopOf = (zone: Zone) => zone.home ? home : kingdom.regions.flatMap((r) => r.stops).find((s) => s.name === zone.name)!;
/** 走進一個地區之後，回到大地圖時站的地方 */
export const gateOf = (z: Zone): [number, number] => (z.home ? START : [stopOf(z).at[0], stopOf(z).at[1] + 1.6]);

export const gainText = (g: Gains) => [g.xp && `經驗 +${g.xp}`, g.berries && `星莓 +${g.berries}`, g.coins && `金幣 ${g.coins > 0 ? '+' : ''}${g.coins}`, ...g.items.map((i) => `得到${itemById(i)?.name ?? i}`), g.level && `升到 ${g.level} 級`].filter(Boolean).join('　');
