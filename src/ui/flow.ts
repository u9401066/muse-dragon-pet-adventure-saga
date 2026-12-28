import { flagOf, type Crossing } from '../content/crossings.ts';
/** 畫面之間怎麼接：目前蓋在地圖上的是哪一張面板，以及一場戰鬥的來歷 */
import type { Foe, Question, StoryNode, Zone, ZoneObject } from '../content/schema.ts';
import { BREATH, type Breath } from '../engine/breath.ts';
import type { Passage } from '../engine/ferry.ts';
import type { Start } from '../engine/duel.ts';
import type { Part } from '../engine/quest.ts';
import type { SurveyQuestion } from '../engine/survey.ts';
import { levelOf, rivalAt, versesOf } from '../engine/growth.ts';
import { firstFight } from '../engine/first.ts';
import { LAYERS } from '../engine/hearts.ts';
import type { Fitted } from '../engine/roam/camp.ts';
import type { GameAction, Gains } from '../save/actions.ts';
import type { DragonStage, SaveData } from '../save/types.ts';
import { curseFoe, foeById, heartFoe, itemById, kingdom, stopNamed, zoneById } from './content.ts';
import type { Tab } from './panels.ts';

export type Tune = Extract<StoryNode, { type: 'battle' }>['tune'];
/** 在野外打的。at 是牠的家；mate：找住下來的那一隻練習 */
export type Wild = { at: [number, number]; wet?: boolean; mate?: true; /** 開打前照孩子的程度調過 */ might: Fitted };
/** object：鎮上的對手；next：劇情戰勝利後的節點；script：正在走的主線或支線 */
export type Fight = { wild?: Wild; bridge?: Crossing; /** 開戰前走過、還沒存的岔路；贏了才記 */ turns?: readonly string[]; foe: string; /** 劇本只替這一場改的條件 */ tune?: Tune; object: string | null; next: string | null; script: string | null; /** 正在解咒的物品 */ curse?: string; /** 心石試煉的哪一層；開戰時就定下來 */ heart?: { breath: Breath; layer: number; won: number } };
export type Overlay =
  | { kind: 'story'; script: string; /** 這是第幾段；走完時只記這一段 */ beat?: number; at: string; until?: string | undefined; /** 走完以後再走一次：走完以前世界照舊 */ again?: true | undefined }
  | { kind: 'talk'; o: ZoneObject; line: number; /** 見面先說的一句 */ hello?: string | undefined }
  | { kind: 'ask'; o: ZoneObject }
  | { kind: 'bridge'; bridge: Crossing }
  | { kind: 'battle'; fight: Fight; /** 開打那一刻定下來的對手；打到一半升級也不會變 */ foe: Foe; start: Start; /** 第幾次開打，重來時整個畫面換新的 */ run: number }
  | { kind: 'camp'; fight: Fight; missed: Question[] }
  | { /** 碰到了，戰鬥畫面還在準備 */ kind: 'meet' }
  | { kind: 'ferry'; offer: Passage }
  | { kind: 'survey'; q: SurveyQuestion; picked: number[]; place: string }
  | { kind: 'evolve'; from: DragonStage; to: DragonStage; look: string; heart: Breath }
  | { kind: 'hearts'; at: Breath | null; won: boolean }
  | { kind: 'part'; part: Part } | { kind: 'closed'; zone: Zone } | { kind: 'wayside'; id: string } | { kind: 'plot' } | { kind: 'mend' } | { kind: 'stone' } | { kind: 'chore'; on: string }
  | { kind: 'shop'; id: string } | { kind: 'forge' } | { kind: 'dictation'; script: string; /** 從手札進來的，聽完回手札 */ back?: Tab } | { kind: 'bag' } | { /** 四組分頁的面板 */ kind: 'panel'; tab: Tab; /** 剛換好樣子，龍巢先說的一句話 */ say?: string } | { kind: 'recap'; /** 隔天回來，小龍跑過來 */ hello?: string } | { kind: 'practice' } | { /** 電子小說；back 是從哪一頁翻開的 */ kind: 'novel'; back?: Tab } | { /** 真的有這種事；parent 看得到全部，會先問 */ kind: 'truth'; who: 'child' | 'parent'; back?: Tab } | { kind: 'posts' } | { kind: 'again'; script: string };

/** 對手跟著龍一起變壯（倍數在 src/engine/growth.ts 的 RIVAL）。試煉與解咒不跟著長 */
export const rival = (f: Fight, save: SaveData): Foe => {
  if (f.heart) return heartFoe(f.heart.breath, f.heart.layer, f.heart.won);
  if (f.curse) return curseFoe(f.curse);
  if (f.wild) { const { level, hp, power } = f.wild.might; return { ...foeById(f.foe), level, hp, power }; }
  const foe = foeById(f.foe), { level, share, verse } = f.tune ?? {}, grown = rivalAt(levelOf(save.dragon.xp), save.dragon.stage, save.progress.losses[against(f)]?.times, save.player.grade);
  if (f.bridge) {
    const b = f.bridge;
    // 第一次過橋只是一小段喚名：跟著小龍長、輸了會好打一點，最多多 45 點血量
    return { ...foe, name: '忘了橋名的守橋人', level: save.player.grade, hp: 45 + Math.min(45, Math.round(grown.hp * .2)), power: Math.round(7 * Math.min(1.5, grown.power)),
      inscription: b.name + b.verse, intro: '橋頭只剩一塊空白的石牌。你能幫我念出上面的字嗎？',
      restored: '石牌上浮出「'+b.name+'」三個字。守橋人讓開一步，往後來回都能走了。' };
  }
  return { ...foe, level: level ?? foe.level, inscription: verse ?? foe.inscription, hp: Math.max(1, Math.round((share ?? 1) * (foe.hp + grown.hp))), power: Math.round(foe.power * grown.power) };
};
/** 這一場的真名分幾句念。故事裡的，和鎮上第一次遇到的才分；再來練習、過橋、試煉、解咒，還有本來就分段打的，都一口氣念完。輸過幾次就少分幾句：上回念過的那一句，牠還記得。這件事不告訴孩子 */
export const versesIn = (f: Fight, foe: Foe, { player, progress }: SaveData): number =>
  f.wild || f.bridge || f.heart || f.curse || f.tune?.part || (f.tune?.share ?? 1) < 1 || (!f.script && progress.restored.includes(f.foe)) ? 1 : Math.max(1, versesOf(player.grade, foe.inscription.length > 8) - (progress.losses[against(f)]?.times ?? 0));
/** 解咒與試煉：借用失名者的樣子，不算在圖鑑裡 */
export const rite = (f: Fight) => (f.heart ? 'heart' as const : f.curse ? 'curse' as const : undefined);
/** 開場的條件：餘燼、上次念回多少、輸過幾次、幫手、真名分幾句。念回名字的朋友自己不必再有人幫 */
export const startOf = (f: Fight, foe: Foe, save: SaveData, helper: string | null): Start => {
  const { ember, losses, restored } = save.progress;
  // 野外的每一隻都是新的，不接故事裡輸過的那一場
  if (f.wild) return { ember, kept: 0, times: 0, ally: helper, verses: 1 };
  const past = losses[against(f)];
  return { ember, kept: past?.kept ?? 0, times: past?.times ?? 0, ally: !f.bridge && !rite(f) && restored.includes(f.foe) ? null : helper, verses: versesIn(f, foe, save) };
};
/** 開打前要先載哪幾個年級的題庫。near：孩子現在做得到的年級。全書第一場一定有三年級，先出一看就會的題 */
export const gradesFor = (foe: Pick<Foe, 'level'>, near: readonly number[], save: SaveData): number[] => [...new Set([foe.level, ...near, ...(firstFight(save) ? [3] : [])])];
/** 落敗紀錄記在誰名下 */
export const against = (f: Fight) => (f.bridge ? flagOf(f.bridge) : f.heart ? `heart:${f.heart.breath}` : f.curse ? `curse:${f.curse}` : f.foe);

/** 一場戰鬥怎麼收尾：贏了、輸了、打到一半離開、從頭再打、在營火邊選重來、在營火邊選休息、在野外的營火邊選接著走 */
export type Close = 'won' | 'lost' | 'left' | 'again' | 'retry' | 'rest' | 'on';
/** 接著去哪裡。story：at 有值就翻到那一格，沒有就從開戰前接著讀；map：留在原地；town：回鎮上的路砧旁 */
export type Next =
  | { to: 'story'; script: string; at: string | undefined } | { to: 'hearts'; at: Breath; won: boolean }
  | { to: 'bag' } | { to: 'map' } | { to: 'town' } | { to: 'camp' } | { to: 'fight' };
/** saved：劇本停在哪一格已經記下來，從那裡就能再來一次 */
export function nextOf(f: Fight, how: Close, saved: boolean): Next {
  if (how === 'again') return { to: 'fight' };
  // 找夥伴練習，輸贏都留在原地
  if (f.wild) return { to: how === 'retry' ? 'fight' : how === 'lost' && !f.wild.mate ? 'camp' : how === 'rest' ? 'town' : 'map' };
  if (how === 'lost') return { to: 'camp' };
  if (how === 'left' && !rite(f)) return { to: 'map' };
  if (how === 'rest' && f.bridge) return { to: 'map' };
  if (how === 'rest' && !rite(f)) return { to: 'town' };
  if (how === 'retry' && !f.script) return { to: 'fight' };
  const won = how === 'won';
  // 劇情戰落敗：從開戰前再來一次，不必重讀殘卷
  if (f.script && f.next && (won || saved)) return { to: 'story', script: f.script, at: won ? f.next : undefined };
  if (f.heart) return { to: 'hearts', at: f.heart.breath, won: won && f.heart.layer === LAYERS - 1 };
  return { to: f.curse ? 'bag' : 'map' };
}
/** 打完（不論輸贏）要記的事：用掉帶上場的餘燼；輸了記一次，已經復名的夥伴陪練不算（故事裡再遇到的要算，下一次才會好打一點）。打到一半離開不會走到這裡 */
export const billOf = (f: Fight, won: boolean, { ember, restored, back }: { ember: boolean; restored: readonly string[]; /** 念回的真名比例 */ back: number }): GameAction[] => [
  ...(ember ? [{ type: 'kindle' } as const] : []),
  ...(!won && f.wild && !f.wild.mate ? [{ type: 'lose', foe: f.foe, back, road: true } as const] : []),
  ...(!won && !f.wild && (f.bridge || rite(f) || f.script || !restored.includes(f.foe)) ? [{ type: 'lose', foe: against(f), back } as const] : []),
];
/** 找夥伴練習：不在故事裡，也不是鎮上站著的那一隻。題目和氣息跟野外算同一個每日數字 */
export const practising = (f: Fight): boolean => !f.script && !f.object && !f.next && !f.bridge && !rite(f) && !f.tune && (!f.wild || !!f.wild.mate);
/** 贏的那一刻記下的戰果 */
export const prizeOf = (f: Fight): GameAction =>
  f.wild && !f.wild.mate ? { type: 'win', foe: f.foe, road: true, at: f.wild.at, ...(f.wild.wet && { wet: true }) } : f.bridge ? { type:'flag', flag:flagOf(f.bridge) } : f.heart ? { type: 'layer', breath: f.heart.breath } : f.curse ? { type: 'lift', item: f.curse } : { type: 'win', foe: f.foe, ...(f.tune?.part && { road: true }), ...(practising(f) && { practice: true }) };

export const home = kingdom.center;
/** 城門外的大道 */
export const START: [number, number] = [home.at[0], home.at[1] + 2.4];
export const stopOf = (zone: Zone) => zone.home ? home : stopNamed((zone.ward ? zoneById(zone.ward) : zone).name);
/** 走進一個地區之後，回到大地圖時站的地方 */
export const gateOf = (z: Zone): [number, number] => (stopOf(z) === home ? START : [stopOf(z).at[0], stopOf(z).at[1] + 1.6]);

export const airText = ({ breath, xp, level }: NonNullable<Gains['air']>) => `${BREATH[breath].name} +${xp}${level ? `，升到 ${level} 級` : ''}`;
export const gainText = (g: Gains) => [g.xp && `經驗 +${g.xp}`, g.air && airText(g.air), g.berries && `星莓 +${g.berries}`, g.coins && `銅幣 ${g.coins > 0 ? '+' : ''}${g.coins}`, ...[...new Set(g.items)].map((i) => { const n = g.items.filter((e) => e === i).length; return `得到${itemById(i)?.name ?? i}${n > 1 ? ` ×${n}` : ''}`; }), g.level && `升到 ${g.level} 級`].filter(Boolean).join('　');
