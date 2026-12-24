/** 喚名（戰鬥）回合規則：純函式，畫面只負責演出。設計見 docs/battle.md，傷害公式見 battle.ts */
import type { Foe, Question } from '../content/schema.ts';
import type { DragonStage, SaveData } from '../save/types.ts';
import { NO_PERKS, type Perks } from './gear.ts';
import { adjustDifficulty, breathDamage, comboDamage, slashDamage, type Difficulty } from './battle.ts';

export const PLAYER_HP = 100;
export const MAX_STARS = 5;
/** 技能需要的星星 */
export const COST = { guard: 2, breath: 3, combo: 5 } as const;
export type Skill = keyof typeof COST;
export type Intent = 'attack' | 'charge' | 'heavy';
type Rules = Pick<Foe, 'power' | 'period'>;

/** 養成帶進戰鬥的實力；mastery 為這場對應學科的熟練度 */
export interface Team { stage: DragonStage; mastery: number; hunger: number; sylvieLevel: number; /** 裝備加成（gear.ts） */ perks: Perks; equipment?: SaveData['equipment'] }
export const NEW_TEAM: Team = { stage: 'hatchling', mastery: 0, hunger: 100, sylvieLevel: 1, perks: NO_PERKS };

export interface Duel {
  team: Team;
  foeHp: number;
  hp: number;
  /** 第幾回合，從 0 起算；決定對手預告 */
  turn: number;
  /** 對手本回合已因逾時行動過 */
  acted: boolean;
  shield: boolean;
  stars: number;
  streak: number;
  wrongStreak: number;
  difficulty: Difficulty;
  answered: number;
  correct: number;
}

export const newDuel = (foeHp: number, team: Team = NEW_TEAM): Duel => ({
  team, foeHp, hp: PLAYER_HP, turn: 0, acted: false, shield: false, stars: Math.min(MAX_STARS, team.perks.stars), streak: 0, wrongStreak: 0, difficulty: 1, answered: 0, correct: 0,
});

/** 對手預告：普通攻擊……蓄力、大招，依 period 循環 */
export function intentOf(turn: number, period: number): Intent {
  const step = turn % period;
  return step === period - 1 ? 'heavy' : step === period - 2 ? 'charge' : 'attack';
}

/** 對手行動；護盾抵擋一次。蓄力回合不攻擊，也不消耗護盾 */
function foeActs(d: Duel, foe: Rules): { next: Duel; taken: number; blocked: boolean } {
  const intent = intentOf(d.turn, foe.period);
  if (intent === 'charge' || d.acted) return { next: d, taken: 0, blocked: false };
  if (d.shield) return { next: { ...d, shield: false, acted: true }, taken: 0, blocked: true };
  const taken = Math.min(d.hp, Math.ceil((intent === 'heavy' ? Math.ceil(foe.power * 1.5) : foe.power) * (1 - d.team.perks.guard)));
  return { next: { ...d, hp: d.hp - taken, acted: true }, taken, blocked: false };
}

export interface Outcome { next: Duel; dealt: number; taken: number; blocked: boolean }

/** 作答結束一回合：答對出劍；答錯或遇上大招時對手行動 */
export function answer(d: Duel, right: boolean, q: Pick<Question, 'difficulty'>, foe: Rules, speed: number): Outcome {
  const intent = intentOf(d.turn, foe.period);
  const answered = d.answered + 1;
  let dealt = 0;
  let mid: Duel;
  if (right) {
    const streak = d.streak + 1;
    dealt = Math.min(d.foeHp, Math.round(slashDamage({ difficulty: q.difficulty, sylvieLevel: d.team.sylvieLevel, streak: d.streak, speedBonus: speed }) * (1 + d.team.perks.slash)));
    mid = {
      ...d, answered, correct: d.correct + 1, streak, wrongStreak: 0, foeHp: d.foeHp - dealt,
      stars: Math.min(MAX_STARS, d.stars + (streak >= 3 ? 2 : 1)),
      difficulty: streak % 3 === 0 ? adjustDifficulty(d.difficulty, streak, 0) : d.difficulty,
    };
  } else {
    const wrongStreak = d.wrongStreak + 1, difficulty = adjustDifficulty(d.difficulty, 0, wrongStreak);
    mid = { ...d, answered, streak: 0, wrongStreak: difficulty === d.difficulty ? wrongStreak : 0, difficulty, stars: Math.max(0, d.stars - 1) };
  }
  const hit = mid.foeHp > 0 && (!right || intent === 'heavy') ? foeActs(mid, foe) : { next: mid, taken: 0, blocked: false };
  return { dealt, taken: hit.taken, blocked: hit.blocked, next: { ...hit.next, turn: d.turn + 1, acted: false } };
}

/** 逾時：對手照預告先行動一次，不算答錯、不影響連對與星星 */
export function timeout(d: Duel, foe: Rules): Outcome {
  return { dealt: 0, ...foeActs(d, foe) };
}

export const canUse = (d: Duel, skill: Skill): boolean => d.foeHp > 0 && d.hp > 0 && d.stars >= COST[skill] && !(skill === 'guard' && d.shield);

/** 放技能：不佔回合、不必作答。龍息看進化階段、學科熟練度與飽食 */
export function cast(d: Duel, skill: Skill): { next: Duel; dealt: number } {
  if (!canUse(d, skill)) return { next: d, dealt: 0 };
  const paid = { ...d, stars: d.stars - COST[skill] };
  if (skill === 'guard') return { next: { ...paid, shield: true }, dealt: 0 };
  const fire = Math.round(breathDamage(d.team) * (1 + d.team.perks.breath));
  const power = skill === 'breath' ? fire : comboDamage(slashDamage({ difficulty: d.difficulty, sylvieLevel: d.team.sylvieLevel, streak: d.streak }), fire);
  const dealt = Math.min(d.foeHp, power);
  return { next: { ...paid, foeHp: d.foeHp - dealt }, dealt };
}

/** 喝下熱湯：恢復體力，不佔回合 */
export const HEAL = 40;
export const heal = (d: Duel): Duel => ({ ...d, hp: Math.min(PLAYER_HP, d.hp + HEAL) });

/** 真名就是血條：每三字留一字，其餘依命中比例由左至右補回，全部補完才算復名 */
export function inscriptionOf(text: string, foeHp: number, max: number): { char: string; known: boolean }[] {
  const chars = [...text], missing = chars.flatMap((_, i) => (i % 3 === 0 ? [] : [i]));
  const back = new Set(missing.slice(0, Math.floor((1 - foeHp / max) * missing.length)));
  return chars.map((char, i) => ({ char, known: i % 3 === 0 || back.has(i) }));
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
