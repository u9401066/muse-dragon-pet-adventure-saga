/** 喚名（戰鬥）回合規則：純函式，畫面只負責演出。設計見 docs/battle.md，傷害公式見 battle.ts */
import type { Foe, Question } from '../content/schema.ts';
import type { DragonStage, SaveData, Subject } from '../save/types.ts';
import { BREATHS, breathOf, type Breath } from './breath.ts';
import { NO_PERKS, type Perks } from './gear.ts';
import { BURN, GIFTS, rankOf } from './skilltree.ts';
import { adjustDifficulty, breathDamage, comboDamage, slashDamage, type Difficulty } from './battle.ts';

/** HP 是希爾薇與龍共用的體力。孩子在場外念字、選技能。 */
export const PLAYER_HP = 100;
/** 心石與解咒另取題庫，不能沿用借來的怪物外觀所屬年級。 */
export const trialGrade = (grade: number) => Math.min(7, Math.max(3, grade));
export const gradeLabel = (grade: number) => grade === 7 ? '國一題' : (['', '一', '二', '三', '四', '五', '六'][grade] ?? grade) + '年級題';
export const difficultyLabel: Record<Difficulty, string> = { 1: '基礎', 2: '中等', 3: '進階' };

/** 只描述這一場能抽到的題。 */
export function difficultyRange(pool: readonly Question[]): string {
  const levels = new Set(pool.filter(q => q.type === 'choice' && q.status === 'published').map(q => q.difficulty));
  const labels = ([1, 2, 3] as const).filter(d => levels.has(d)).map(d => difficultyLabel[d]);
  return labels.length === 3 ? '基礎到進階' : labels.join('、');
}

export const MAX_STARS = 5;
/** 技能需要的星星。守護平常 2 顆，牠頭上掛著紅牌子時只要 1 顆（redSign）。改守護要連畫面上的字一起改：first-tips.ts、Campfire.tsx、Guide.tsx */
export const COST = { guard: 2, breath: 3, combo: 5 } as const;
export const RED_GUARD = 1;
export type Skill = keyof typeof COST;
/** 三題都要親自答對。守護還星，其餘增加命中點數。 */
export const CHAIN = { need: 3, guard: 1, breath: 4, combo: 12 } as const;
export const charged = (d: Duel) => d.chain === CHAIN.need;
/** 現在這一招要幾顆星，按鈕、夥伴、結算都問這裡。學會「滿月」以後，合擊少用一顆；不知道對手是誰，守護就照平常算 */
export function costOf(d: Pick<Duel, 'team' | 'turn' | 'acted'>, skill: Skill, foe: Pick<Rules, 'period'> | undefined): number {
  if (skill === 'guard') return foe && redSign(d, foe) ? RED_GUARD : COST.guard;
  return COST[skill] - (skill === 'combo' && d.team.arts?.includes('full-moon') ? 1 : 0);
}
export type Intent = 'attack' | 'charge' | 'heavy';
type Rules = Pick<Foe, 'power' | 'period'> & Partial<Pick<Foe, 'id' | 'kind'>>;

/** 養成帶進戰鬥的實力；mastery 為對手缺的那種氣息的力道 */
export interface Team { /** 希爾薇不在，孩子和龍自己上場 */ solo?: boolean; /** 每種氣息的力道 0–100；沒給就都用 mastery */ force?: Partial<Record<Breath, number>>; /** 本命氣息：法術更強，合擊時一起發動 */ attuned?: readonly Breath[]; stage: DragonStage; mastery: number; /** @deprecated 只為相容舊隊伍，戰鬥忽略此值 */ hunger?: number; sylvieLevel: number; /** 龍的等級，讓龍息每一級都長一點 */ level?: number; /** 裝備與技能的加成（gear.ts） */ perks: Perks; /** 技能樹上學會的，兩個人的放在一起 */ arts?: readonly string[]; equipment?: SaveData['equipment'] }
export const NEW_TEAM: Team = { stage: 'hatchling', mastery: 0, sylvieLevel: 1, perks: NO_PERKS };

export interface Duel {
  team: Team;
  /** 百分之一點。小額減傷與劍技加成在本場累計，不能每一擊都被取整吃掉。 */
  guardCredit?: number;
  slashCredit?: number;
  breathCredit?: number;
  foeHp: number;
  hp: number;
  /** 第幾回合，從 0 起算；決定對手預告 */
  turn: number;
  /** 對手本回合已因逾時行動過 */
  acted: boolean;
  shield: boolean;
  /** 霜還能減輕幾次攻擊。被護盾擋下不扣次數 */
  chill: 0 | 1 | 2;
  /** 餘火：還會燒幾題 */
  burn: number;
  stars: number;
  /** 只記實際連對，滿了保留到下一次成功施放。 */
  chain: number;
  /** 劍技和星星的連對數，可受風息、錯了再想影響。 */
  streak: number;
  wrongStreak: number;
  difficulty: Difficulty;
  answered: number;
  correct: number;
  /** 真名一句一句念：每一句念完時還剩幾點，由大到小。一次出招最多念完一句（growth.ts 的 versesOf） */
  gates?: readonly number[];
  /** 念完一句時，下一句先亮起來的那一兩個字，換算成點數。只有分三句的才有 */
  spark?: number;
}

/** 開場時已經有的幫助：全部由孩子看得見的事得來，不悄悄降低難度 */
export interface Start { /** 營火的餘燼 */ ember: boolean; /** 上次念回、還亮著的真名比例 */ kept: number; /** 來幫忙的夥伴 */ ally: string | null; /** 輸過幾次 */ times: number; /** 真名分幾句念（growth.ts 的 versesOf）；沒給就是一口氣念完 */ verses?: number }
export const FRESH: Start = { ember: false, kept: 0, ally: null, times: 0 };
export const EMBER_STARS = 2;

/** 分三句的大戰，念完一句，下一句開頭的一兩個字也跟著亮（十六個字缺十個，一個字是十分之一）。不然一場要答到十六題 */
export const SPARK = { from: 3, share: 0.15 };
/** 每一句念完時還剩幾點。除不盡就往下取，那一句的最後一個字才亮得起來 */
const gatesOf = (hp: number, verses = 1): number[] => Array.from({ length: verses - 1 }, (_, i) => Math.floor(hp * (verses - 1 - i) / verses));
export const newDuel = (foeHp: number, team: Team = NEW_TEAM, start: Start = FRESH): Duel => ({
  gates: gatesOf(foeHp, start.verses), spark: (start.verses ?? 1) >= SPARK.from ? Math.ceil(foeHp * SPARK.share) : 0, team, foeHp: Math.max(1, Math.round(foeHp * (1 - start.kept))), hp: PLAYER_HP, turn: 0, acted: false, shield: start.ally !== null, chill: 0, burn: 0, stars: Math.min(MAX_STARS, team.perks.stars + (start.ember ? EMBER_STARS : 0)), chain: 0, streak: 0, wrongStreak: 0, difficulty: 1, answered: 0, correct: 0,
});

/** 對手預告：普通攻擊……蓄力、大招，依 period 循環 */
export function intentOf(turn: number, period: number): Intent {
  const step = turn % period;
  return step === period - 1 ? 'heavy' : step === period - 2 ? 'charge' : 'attack';
}

/** 牠頭上掛的是不是紅牌子：正在蓄力，或馬上要用力。這一題已經出過手就收起來。畫面的顏色和立盾的價錢都看這裡 */
export const redSign = (d: Pick<Duel, 'turn' | 'acted'>, foe: Pick<Rules, 'period'>): boolean => !d.acted && intentOf(d.turn, foe.period) !== 'attack';

/** 這一句念完時還剩幾點 */
const gateOf = (d: Duel): number => d.gates?.find((at) => at < d.foeHp) ?? 0;
/** 一次出招真的打掉幾點：念完這一句就停，多的不算；分三句的，下一句開頭先亮一兩個字 */
const landed = (d: Duel, power: number): number => {
  const gate = gateOf(d), left = d.foeHp - gate;
  return power < left ? power : left + (gate ? d.spark ?? 0 : 0);
};
/** 念完一句，牠會重新蓄力：原本要打出來的那一招不算了。turn 是下一回合最早從哪裡算起 */
export const verseDone = (was: Duel, next: Pick<Duel, 'foeHp'>): boolean => next.foeHp > 0 && next.foeHp <= gateOf(was) && gateOf(was) > 0;
const rally = (turn: number, period: number): number => { while (intentOf(turn, period) !== 'charge') turn++; return turn; };

/** 每種對手都留一個可觀察的機會，預告與結算使用同一份規則。 */
type Opening = 'slash' | 'breath' | 'combo' | 'block' | 'weaken';
interface Trait {
  clue: string;
  effect: Opening;
  amount: number;
  when: (duel: Duel, intent: Intent, period: number) => boolean;
}
const heavy = (_: Duel, intent: Intent) => intent === 'heavy';
/** 剛放完大招的那一題 */
const after = (d: Duel, _: Intent, period: number) => d.turn > 0 && d.turn % period === 0;
const charging = (_: Duel, intent: Intent) => intent === 'charge';
const rulesByFoe = {
  'stone-ox': { clue: '石牛衝得太快。擋住衝撞，回復 8 點體力。', effect: 'block', amount: 8, when: heavy },
  'parchment-wyvern': { clue: '飛龍盤旋時會掉字。趁牠撿字，答對多打 2 點。', effect: 'slash', amount: 2, when: charging },
  'gate-gargoyle': { clue: '石像鬼撲下後要爬回屋簷。這時龍息多打 8 點。', effect: 'breath', amount: 8, when: after },
  'straw-guard': { clue: '騎士突刺時露出稻草。這時龍息多打 6 點。', effect: 'breath', amount: 6, when: heavy },
  'grain-measure': { clue: '石斗怕量不準。留著剛好 2 顆星，答對多打 5 點。', effect: 'slash', amount: 5, when: d => d.stars === 2 },
  'loose-page': { clue: '書頁一聚攏就怕風。牠蓄力時，龍息多打 7 點。', effect: 'breath', amount: 7, when: charging },
  'fog-bell': { clue: '每三題霧就散一次。趁霧散答對，多打 5 點。', effect: 'slash', amount: 5, when: d => d.turn % 3 === 2 },
  'chest-mimic': { clue: '寶箱認得盾牌的聲音。立著盾答對，多打 3 點。', effect: 'slash', amount: 3, when: d => d.shield },
  'old-treant': { clue: '老樹人在等春天。連對兩題後，龍息多打 5 點。', effect: 'breath', amount: 5, when: d => d.streak >= 2 },
  'prow-siren': { clue: '跟上塞壬的歌。若前兩題都答對，大招傷害減半。', effect: 'weaken', amount: 50, when: (d, i) => i === 'heavy' && d.streak >= 2 },
  'hollow-armor': { clue: '盔甲舉劍時，胸前露出空隙。牠蓄力或劈下時，合擊多打 10 點。', effect: 'combo', amount: 10, when: (_, i) => i !== 'attack' },
  'ink-wraith': { clue: '墨漬怕字連成句。從連對第三題起，每劍多打 3 點。', effect: 'slash', amount: 3, when: d => d.streak >= 2 },
  'net-crab': { clue: '網一撒開，繩結就露出來了。這時用龍息，多打 9 點。', effect: 'breath', amount: 9, when: heavy },
  'cairn-hound': { clue: '石堆犬一口氣衝下山，回頭要數三顆石子。牠每次衝完，下一題答對多打 6 點。', effect: 'slash', amount: 6, when: after },
  'half-thunderbird': { clue: '雷鳥先閃光才打雷。蓄力那題答對，雷聲就會弱三成。', effect: 'weaken', amount: 30, when: (d, i) => i === 'heavy' && d.streak >= 1 },
  'bookworm': { clue: '書蠹吞字時肚子會亮。趁牠蓄力答對，多打 4 點。', effect: 'slash', amount: 4, when: charging },
  'chained-tome': { clue: '書要咬人時，鎖扣會彈開。趁牠出大招用合擊，多打 12 點。', effect: 'combo', amount: 12, when: heavy },
  'lost-courier-horse': { clue: '信使馬一見盾牌就認得路。擋住旋牌衝撞，回復 9 點體力。', effect: 'block', amount: 9, when: heavy },
  'windless-griffin': { clue: '獅鷲張開翅膀時，會停下來聽風。趁牠蓄力答對，多打 4 點。', effect: 'slash', amount: 4, when: charging },
  'torn-banner': { clue: '戰旗大喊一聲以後，旗面會癟下去。下一題用龍息，多打 7 點。', effect: 'breath', amount: 7, when: after },
  'barnacle-knight': { clue: '大潮推過以後，盔甲裡的水會流掉一半。牠每次放完大招，下一題用龍息，多打 8 點。', effect: 'breath', amount: 8, when: after },
  'bridge-colossus': { clue: '牠怕橋掉下來，橫掃以前要先把橋扛穩。蓄力那題答對，橫掃只剩六成力氣。', effect: 'weaken', amount: 40, when: (d, i) => i === 'heavy' && d.streak >= 1 },
  'tankard-imp': { clue: '三個杯子疊不穩。牠搖晃時答對，下一招只剩一半力氣。', effect: 'weaken', amount: 50, when: (d, i) => i === 'heavy' && d.streak >= 1 },
} satisfies Record<string, Trait>;

// 野外新夥伴沿用已學過的破綻，出招時機和效果共用同一條規則。
const traits: Readonly<Record<string, Trait>> = {
  ...rulesByFoe,
  'decoy-duck': { ...rulesByFoe['stone-ox'], clue: '木頭鴨滑過去就停不下來。擋住貼地滑撞，回復 8 點體力。' },
  'weathercock': { ...rulesByFoe['windless-griffin'], clue: '風信雞轉圈的時候站不穩。趁牠蓄力答對，多打 4 點。' },
  'boundary-stone': { ...rulesByFoe['chest-mimic'], clue: '田界石聽見盾牌立好的聲音，也會跟著立正。立著盾答對，多打 3 點。' },
  'curl-fern': { ...rulesByFoe['old-treant'], clue: '捲蕨喜歡有人看牠。連對兩題後，龍息多打 5 點。' },
  'sled-deer': { ...rulesByFoe['cairn-hound'], clue: '空雪橇甩出去，要等一下才拉得回來。牠每次放完大招，下一題答對多打 6 點。' },
  'snow-gauge': { ...rulesByFoe['half-thunderbird'], clue: '標桿彎腰時看得見自己的刻度，會愣一下。蓄力那題答對，大招就會弱三成。' },
  'lost-punt': { ...rulesByFoe['lost-courier-horse'], clue: '渡船一見有人站穩，就想好好靠岸。擋住靠岸猛撞，回復 9 點體力。' },
  'bell-wether': { ...rulesByFoe['prow-siren'], clue: '繫鈴羊會跟著你的拍子走。若前兩題都答對，大招傷害減半。' },
  'stray-chart': { ...rulesByFoe['loose-page'], clue: '海圖捲起來的時候怕風。牠蓄力時，龍息多打 7 點。' },
  'lone-plough': { ...rulesByFoe['barnacle-knight'], clue: '舊犁一直往前衝，回頭很慢。牠每次放完大招，下一題用龍息，多打 8 點。' },
  'cape-watcher': { ...rulesByFoe['fog-bell'], clue: '石人每隔一陣子就停下來，回頭看一眼海。每三題有一次，趁牠停下來答對，多打 5 點。' },
  'blank-signpost': { ...rulesByFoe['hollow-armor'], clue: '路牌轉手臂的時候，中間會露出空隙。牠蓄力或放大招時，合擊多打 10 點。' },
  'still-well': { ...rulesByFoe['ink-wraith'], clue: '水井想把每一聲聽清楚。從連對第三題起，每劍多打 3 點。' },
  'loose-paver': { ...rulesByFoe['gate-gargoyle'], clue: '石頭翻起來以後，要一塊一塊躺回去。這時龍息多打 8 點。' },
};

export function opening(d: Duel, foe: Pick<Rules, 'id' | 'period'>): Trait | undefined {
  const trait = foe.id ? traits[foe.id] : undefined;
  // 逾時後仍可答題與出劍，但已經落下的大招不能再擋或減傷。
  if (!trait || (d.acted && (trait.effect === 'block' || trait.effect === 'weaken'))) return;
  if (trait.when(d, intentOf(d.turn, foe.period), foe.period)) return trait;
}
export const clueOf = (id: string) => traits[id]?.clue;

/** 凍住以後剩下的力氣 */
const cold = (d: Duel): number => (d.chill ? GIFTS.ice[rankOf(d.team.arts, 'ice')] : 1);
/** 首次不足一點先結算一點，之後扣回多算的零頭。全場誤差不到一點，詛咒同理。 */
export function gearPoints(base: number, rate: number, credit = 0) {
  const units = base * Math.round(rate * 100) - credit;
  const points = rate < 0 ? Math.floor(units / 100) : Math.ceil(units / 100);
  return { points, credit: points * 100 - units };
}

/** 先處理冰息與破綻，再讓裝備減傷。護盾擋下的攻擊不動用減傷。 */
function hurt(d: Duel, power: number) {
  const raw = Math.ceil(power);
  const guard = gearPoints(raw, d.team.perks.guard, d.guardCredit);
  const taken = Math.min(d.hp, Math.max(0, raw - guard.points));
  const chill: Duel["chill"] = d.chill === 2 ? 1 : 0;
  return { taken, next: { ...d, hp: d.hp - taken, chill, guardCredit: guard.credit } };
}

/** 兩個選項時不提示，避免直接送出答案或白白用掉木籤。 */
export function hintChoice(count: number, correct: number, rnd: () => number): number | null {
  if (count < 3 || !Number.isInteger(correct) || correct < 0 || correct >= count) return null;
  const n = Math.floor(rnd() * (count - 1));
  return n < correct ? n : n + 1;
}

export function equippedTime(base: number | null, rate: number): number | null {
  return base === null ? null : Math.max(1, Math.round(base * (1 + rate)));
}

/** 盾擋掉一擊；學會「守住大家」會還回一顆星 */
const blocked = (d: Duel): Duel => ({ ...d, shield: false, stars: Math.min(MAX_STARS, d.stars + (d.team.arts?.includes('shield-wall') ? 1 : 0)) });
/** 對手行動；護盾抵擋一次。蓄力回合不攻擊，也不消耗護盾 */
function foeActs(d: Duel, foe: Rules, chance: Trait | undefined): { next: Duel; taken: number; blocked: boolean } {
  const intent = intentOf(d.turn, foe.period);
  if (intent === 'charge' || d.acted) return { next: d, taken: 0, blocked: false };
  if (d.shield) {
    const hp = chance?.effect === 'block' ? Math.min(PLAYER_HP, d.hp + chance.amount) : d.hp;
    return { next: { ...blocked(d), hp, acted: true }, taken: 0, blocked: true };
  }
  const scale = (chance?.effect === 'weaken' ? 1 - chance.amount / 100 : 1) * cold(d);
  const hit = hurt(d, (intent === 'heavy' ? Math.ceil(foe.power * 1.5) : foe.power) * scale);
  return { ...hit, next: { ...hit.next, acted: true }, blocked: false };
}

export interface Outcome { next: Duel; dealt: number; taken: number; blocked: boolean; /** 餘火燒掉的 */ burnt?: number }

/** 作答結束一回合：答對出劍；答錯或遇上大招時對手行動 */
/** weight 是這一題的份量：動手題比較重 */
export function answer(d: Duel, right: boolean, q: Pick<Question, 'difficulty'>, foe: Rules, speed: number, weight = 1): Outcome {
  const intent = intentOf(d.turn, foe.period);
  // 一律取作答前的狀態，避免這一題的星星或連對改變已顯示的預告。
  const chance = opening(d, foe);
  const answered = d.answered + 1;
  let dealt = 0;
  let mid: Duel;
  if (right) {
    const streak = d.streak + 1;
    const base = Math.round(slashDamage({ difficulty: q.difficulty, sylvieLevel: d.team.sylvieLevel, streak: d.streak, speedBonus: speed }) * weight);
    const slash = gearPoints(base, d.team.perks.slash, d.slashCredit);
    dealt = landed(d, base + slash.points + (chance?.effect === 'slash' ? chance.amount : 0));
    mid = {
      ...d, slashCredit: slash.credit, answered, correct: d.correct + 1, chain: Math.min(CHAIN.need, d.chain + 1), streak, wrongStreak: 0, foeHp: d.foeHp - dealt,
      stars: Math.min(MAX_STARS, d.stars + (streak >= 3 ? 2 : 1)),
      difficulty: streak % 3 === 0 ? adjustDifficulty(d.difficulty, streak, 0) : d.difficulty,
    };
  } else {
    const wrongStreak = d.wrongStreak + 1, difficulty = adjustDifficulty(d.difficulty, 0, wrongStreak);
    // 「錯了再想」：每場第一次答錯，連續答對不中斷
    const kept = d.answered === d.correct && d.team.arts?.includes('try-again');
    mid = { ...d, answered, chain: charged(d) ? d.chain : 0, streak: kept ? d.streak : 0, wrongStreak: difficulty === d.difficulty ? wrongStreak : 0, difficulty, stars: Math.max(0, d.stars - 1) };
  }
  // 餘火不管答對答錯都會燒，燒完最後一點，或念完一句，對手就來不及出手
  const burnt = d.burn > 0 ? landed(mid, GIFTS.fire[rankOf(d.team.arts, 'fire')]) : 0;
  if (d.burn > 0) mid = { ...mid, foeHp: mid.foeHp - burnt, burn: d.burn - 1 };
  const done = verseDone(d, mid), hit = mid.foeHp > 0 && !done && (!right || intent === 'heavy') ? foeActs(mid, foe, chance) : { next: mid, taken: 0, blocked: false };
  const turn = done ? rally(d.turn + 1, foe.period) : d.turn + 1;
  // 答錯要扣的那顆星先算。一顆也沒有的時候，盾還回來的剛好抵掉，不然學會「守住大家」以後，一直答錯也永遠不會受傷
  const stars = !right && hit.blocked ? Math.min(hit.next.stars, d.stars) : hit.next.stars;
  return { dealt, burnt, taken: hit.taken, blocked: hit.blocked, next: { ...hit.next, stars, turn, acted: false } };
}

/** 逾時：對手照預告先行動一次，不算答錯、不影響連對與星星 */
export function timeout(d: Duel, foe: Rules): Outcome {
  return { dealt: 0, ...foeActs(d, foe, opening(d, foe)) };
}

/** 盾還立著，或沙漏漏完、牠這一題已經出過手，就不能立盾；答完就可以。不然同一題一擋再擋，永遠不會受傷 */
export const canUse = (d: Duel, skill: Skill, foe: Pick<Rules, 'period'> | undefined): boolean => d.foeHp > 0 && d.hp > 0 && d.stars >= costOf(d, skill, foe) && !(skill === 'guard' && (d.shield || d.acted));

/** 對手缺的那種氣息，龍天生就吐得出來；學會法術以後，別的氣息也能用 */
export const spellsOf = (team: Pick<Team, 'arts'>, lacks: Breath): Breath[] => [lacks, ...BREATHS.filter((b) => b !== lacks && rankOf(team.arts, b) > 0)];
/** 共鳴：吐出牠缺的氣息；本命：龍的樣子就是這種氣息。兩個都有就相乘 */
export const RESONANCE = 1.2, ATTUNED = 1.3;
/** 與劍技相同，小額加成先給一點，零頭留到本場下一口。合擊只算一次龍息。 */
function breathRoll(team: Team, air: Breath | undefined, lacks: Breath | undefined, credit = 0) {
  const born = air ? breathDamage({ ...team, mastery: team.force?.[air] ?? team.mastery }) : breathDamage(team);
  const base = Math.round(born * (air && air === lacks ? RESONANCE : 1) * (air && team.attuned?.includes(air) ? ATTUNED : 1));
  const bonus = gearPoints(base, team.perks.breath, credit);
  return { power: base + bonus.points, credit: bonus.credit };
}

/** 沒有回合資訊時只供比較第一口。戰鬥中的預告直接試算 cast。 */
export function spellPower(team: Team, air: Breath, lacks: Breath | undefined): number {
  return breathRoll(team, air, lacks).power;
}

/** 放技能：不佔回合、不必作答。air 是選的法術，沒選就吐出對手缺的氣息 */
export function cast(d: Duel, skill: Skill, foe?: Pick<Rules, 'id' | 'period' | 'kind'>, air?: Breath): { next: Duel; dealt: number } {
  const lacks = foe?.kind && breathOf(foe.kind);
  if (!canUse(d, skill, foe) || (air && lacks && !spellsOf(d.team, lacks).includes(air))) return { next: d, dealt: 0 };
  const boost = charged(d) ? CHAIN[skill] : 0;
  const paid = { ...d, chain: charged(d) ? 0 : d.chain, stars: d.stars - costOf(d, skill, foe) };
  if (skill === 'guard') return { next: { ...paid, shield: true, stars: paid.stars + boost }, dealt: 0 };
  const breath = air ?? lacks, chance = foe && opening(d, foe);
  // 合擊帶著龍的本命氣息：有幾種，就一起發動幾種
  const airs = skill === 'combo' ? d.team.attuned ?? [] : breath ? [breath] : [];
  const roll = breathRoll(d.team, breath, lacks, d.breathCredit);
  paid.breathCredit = roll.credit;
  const fire = roll.power;
  let power = fire;
  if (skill === 'combo') {
    const base = slashDamage({ difficulty: d.difficulty, sylvieLevel: d.team.sylvieLevel, streak: d.streak });
    const slash = gearPoints(base, d.team.perks.slash, d.slashCredit);
    power = comboDamage(base + slash.points, fire);
    paid.slashCredit = slash.credit;
  }
  const dealt = landed(d, power + (power > 0 ? boost + (chance?.effect === skill ? chance.amount : 0) : 0) + (airs.includes('earth') ? GIFTS.earth[rankOf(d.team.arts, 'earth')] : 0));
  const left = { foeHp: d.foeHp - dealt }, turn = foe && !d.acted && verseDone(d, left) ? rally(d.turn, foe.period) : d.turn;
  return { next: airs.reduce(gifted, { ...paid, ...left, turn }), dealt };
}
/** 五種氣息各自的餘威；土息多打的直接算在傷害裡 */
function gifted(d: Duel, breath: Breath): Duel {
  const rank = rankOf(d.team.arts, breath);
  switch (breath) {
    case 'fire': return { ...d, burn: BURN };
    case 'wood': {
      const amount = GIFTS.wood[rank];
      const rescue = rank && d.hp <= PLAYER_HP / 2 ? Math.floor(amount / 2) : 0;
      return { ...d, hp: Math.min(PLAYER_HP, d.hp + amount + rescue) };
    }
    case 'ice': return { ...d, chill: rank ? 2 : 1 };
    case 'wind': return { ...d, stars: Math.min(MAX_STARS, d.stars + (rank === 3 ? 2 : 1)), streak: d.streak + GIFTS.wind[rank] };
    case 'earth': return { ...d, shield: true };
  }
}

/** 喝下熱湯：恢復體力，不佔回合 */
export const HEAL = 40;
export const heal = (d: Duel): Duel => d.hp <= 0 || d.hp >= PLAYER_HP || d.foeHp <= 0
  ? d : { ...d, hp: Math.min(PLAYER_HP, d.hp + HEAL) };

/** 真名就是血條：每三字留一字，其餘依命中比例由左至右補回，全部補完才算復名 */
export function inscriptionOf(text: string, foeHp: number, max: number): { char: string; known: boolean }[] {
  const chars = [...text], missing = chars.flatMap((_, i) => (i % 3 === 0 ? [] : [i]));
  const back = new Set(missing.slice(0, Math.floor((1 - foeHp / max) * missing.length)));
  return chars.map((char, i) => ({ char, known: i % 3 === 0 || back.has(i) }));
}
/** 每一句念到第幾個字為止（最後一句不用標） */
export function stopsOf(text: string, gates: readonly number[] = [], max: number): Set<number> {
  const missing = [...text].flatMap((_, i) => (i % 3 === 0 ? [] : [i]));
  return new Set(gates.map((at) => missing[Math.floor((1 - at / max) * missing.length)]! - 1));
}

/** 真名補回一半以後，可以把剩下的字猜出來、直接喊完 */
export const canCall = (d: Duel, max: number): boolean => d.foeHp > 0 && d.hp > 0 && d.foeHp <= max / 2;
/** 真名一排八個字；鎮守一章的大傢伙有兩排 */
export const NAME_ROW = 8;
/** 兩排的真名拆成兩行 */
export const rowsOf = (text: string): string[] => (text.length === NAME_ROW * 2 ? [text.slice(0, NAME_ROW), text.slice(NAME_ROW)] : [text]);
/** 同一個起點，每次得到同一串亂數 */
export const steady = (seed: number) => { let x = Math.floor(seed * 2 ** 31) || 1; return () => (x = (x * 48271) % 2147483647) / 2147483647; };
const DECOYS = 6;
/** 可以挑的字：缺的那幾個，再混進別人名字裡的六個字 */
export function tilesOf(text: string, foeHp: number, max: number, others: readonly string[], rnd: () => number): string[] {
  const missing = inscriptionOf(text, foeHp, max).filter((c) => !c.known).map((c) => c.char);
  const spare = [...new Set(others.join(''))].filter((c) => !text.includes(c));
  const extra = Array.from({ length: Math.min(DECOYS, spare.length) }, () => spare.splice(Math.floor(rnd() * spare.length), 1)[0]!);
  return [...missing, ...extra].map((c) => [rnd(), c] as const).sort((a, b) => a[0] - b[0]).map(([, c]) => c);
}
/** 全部喊對，牠立刻想起自己是誰；錯一個字就直接挨一擊，只有立好的護盾擋得住。這樣擋下的不還星，不然可以一直亂猜 */
export function callName(d: Duel, said: string, text: string, foe: Pick<Rules, 'power'>): Outcome & { right: boolean } {
  if (said === text) return { right: true, next: { ...d, foeHp: 0 }, dealt: d.foeHp, taken: 0, blocked: false };
  if (d.shield) return { right: false, next: { ...d, shield: false }, dealt: 0, taken: 0, blocked: true };
  return { right: false, ...hurt(d, foe.power * cold(d)), dealt: 0, blocked: false };
}

/** 依目前難度抽一題沒出過的；該難度用完就往鄰近難度找，全部用完才重來 */
export function draw(pool: readonly Question[], used: ReadonlySet<string>, want: Difficulty, rnd: () => number): Question {
  const usable = pool.filter((q) => q.type === 'choice' && q.status === 'published');
  if (usable.length === 0) throw new Error('題庫沒有可用的選擇題');
  const fresh = usable.filter((q) => !used.has(q.id));
  const from = fresh.length > 0 ? fresh : usable;
  const nearest = Math.min(...from.map((q) => Math.abs(q.difficulty - want)));
  const list = from.filter((q) => Math.abs(q.difficulty - want) === nearest);
  return list[Math.floor(rnd() * list.length)]!;
}

/** 每場戰鬥至少一題「消失的知識」：到了第 turn 題（從 0 算）還沒出過，這一題就只從消失題裡抽。沒有消失題的年級照舊 */
export function lostDue(pool: readonly Question[], used: ReadonlySet<string>, turn: number, isLost: (id: string) => boolean): readonly Question[] {
  if (used.size !== turn || [...used].some(isLost)) return pool;
  const lost = pool.filter((q) => isLost(q.id));
  return lost.length > 0 ? lost : pool;
}

/** 解咒每輪各科出一題。先輪完仍有新題的科目，避免短戰連抽同科。
 * 一場用一份，重新洗牌時若有選擇就避開上一輪最後一科。 */
export function mixedDraw(pool: readonly Question[], subjectOf: (id: string) => Subject | undefined, rnd = Math.random) {
  const groups = new Map<Subject, Question[]>();
  for (const q of pool) {
    if (q.status !== 'published' || q.type !== 'choice') continue;
    const key = subjectOf(q.id);
    if (!key) throw new Error('解咒題目未登記學科：' + q.id);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(q);
  }
  const used = new Set<string>();
  let round: Subject[] = [], last: Subject | undefined;
  const fresh = () => [...groups.keys()].filter(key => groups.get(key)!.some(q => !used.has(q.id)));
  return (want: Difficulty): Question => {
    if (!round.length) {
      round = fresh();
      if (!round.length) { used.clear(); round = fresh(); }
    }
    const choices = round.length > 1 ? round.filter(key => key !== last) : round;
    const key = choices[Math.floor(rnd() * choices.length)];
    if (!key) throw new Error('解咒題庫沒有可用的選擇題');
    round.splice(round.indexOf(key), 1);
    last = key;
    const q = draw(groups.get(key)!, used, want, rnd);
    used.add(q.id);
    return q;
  };
}

/** 打亂選項並回傳新的答案位置；「以上皆是」這類選項保留原順序 */
export function shuffleChoices(choices: readonly string[], answerIndex: number, rnd: () => number): { choices: string[]; answer: number } {
  const order = choices.map((_, i) => i);
  if (!choices.some((c) => /以上|皆是|皆非|both|all of|none of/i.test(c))) {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
  }
  return { choices: order.map((i) => choices[i]!), answer: order.indexOf(answerIndex) };
}
