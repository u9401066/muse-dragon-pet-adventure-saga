/** 一場戰鬥從外面收到什麼、打完怎麼回報。一般戰鬥由 Fights.tsx 傳入，路上的影子由 RoadEncounter.tsx 傳入 */
import type { Foe, Question } from '../../content/schema.ts';
import type { Start, Team } from '../../engine/duel.ts';
import type { Reviews, Units } from '../../engine/study.ts';
import type { Gains, GameAction, Result } from '../../save/actions.ts';
import type { SaveData, TimeMode } from '../../save/types.ts';
import type { World } from '../world/index.ts';

export interface BattleProps {
  world: World; foe: Foe; team: Team; grade: number; time: TimeMode;
  /** 餘燼、保留的真名、來幫忙的夥伴 */
  start: Start;
  /** 幼龍的名字與目前累計經驗 */
  growth: { name: string; xp: number };

  /** 旅途上的殘影，只在本場練習 */
  road?: boolean;
  /** 已經復名、只是來練習的夥伴 */
  friend: boolean;
  /** 解咒戰或心石試煉 */
  rite?: 'curse' | 'heart' | undefined;
  /** 替禮甲喚名（regalia.ts） */
  regalia?: boolean;
  /** 分好幾場才念得完，這一場贏了要寫的話 */
  part?: string | undefined;

  /** 解咒與試煉自己準備題目 */
  deck?: (() => Question[]) | undefined;
  /** 這一科的程度；題目照它混不同年級 */
  reach?: number;
  seen: Readonly<Record<string, number>>;
  /** 錯題本 */
  wrong: readonly string[];
  /** 讀過的故事 */
  story?: Readonly<Record<string, { ending: string | null }>>;
  /** 各單元練得如何、隔幾天要再遇到的題 */
  study?: { units: Units; review: Reviews; today: string };

  /** 交給夥伴或自己指揮。正式遊戲記在存檔裡，獨立試打可不傳入 */
  command?: { auto: boolean; change: (on: boolean) => void };
  /** 戰前換裝直接穿在存檔裡；路上的殘影不換 */
  dress?: { save: SaveData; act: (a: GameAction) => Result };
  /** 設定裡開著英文配音 */
  voice?: boolean;
  /** 行囊裡可用的提示用品與熱湯 */
  tools: { hint: number; heal: number };

  /** 用掉一個用品，成功才回傳 true */
  onUse: (kind: 'hint' | 'heal') => boolean;
  /** 每題作答呼叫一次。動手題沒有選項，改交寫下的 text */
  onAnswer: (q: Question, choice: number, text?: string) => Gains;
  /** 贏的那一刻呼叫一次 */
  onWin: () => Gains;
  /** back 為這一場念回的真名比例，missed 為答錯的題 */
  onEnd: (won: boolean, back: number, missed: Question[]) => void;
  /** 打到一半不打了：again 是從頭再打一次。都當作沒打過這一場，只有答過的題留著 */
  onQuit: (again: boolean) => void;
}
