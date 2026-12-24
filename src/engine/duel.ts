/** 校銘（戰鬥）回合狀態：純函式，畫面只負責演出。限時見 foe.ts，傷害公式見 battle.ts */
import type { Question } from '../content/schema.ts';
import { adjustDifficulty, breathDamage, comboDamage, slashDamage, type Difficulty } from './battle.ts';

export const PLAYER_HP = 100;

export interface Duel {
  foeHp: number;
  hp: number;
  streak: number;
  wrongStreak: number;
  /** 龍息能量 0–100 */
  energy: number;
  difficulty: Difficulty;
  answered: number;
  correct: number;
}

export const newDuel = (foeHp: number): Duel => ({
  foeHp, hp: PLAYER_HP, streak: 0, wrongStreak: 0, energy: 0, difficulty: 1, answered: 0, correct: 0,
});

/** 答對：希爾薇出劍並累積龍息；答錯：對手行動 */
export function answer(d: Duel, right: boolean, q: Pick<Question, 'difficulty'>, foePower: number, speed: number): { next: Duel; damage: number } {
  const answered = d.answered + 1;
  if (!right) {
    const wrongStreak = d.wrongStreak + 1;
    const difficulty = adjustDifficulty(d.difficulty, 0, wrongStreak);
    return {
      damage: foePower,
      next: { ...d, answered, streak: 0, wrongStreak: difficulty === d.difficulty ? wrongStreak : 0, difficulty, hp: Math.max(0, d.hp - foePower) },
    };
  }
  const damage = slashDamage({ difficulty: q.difficulty, sylvieLevel: 1, streak: d.streak, speedBonus: speed });
  const streak = d.streak + 1;
  return {
    damage,
    next: {
      ...d, answered, correct: d.correct + 1, streak, wrongStreak: 0,
      energy: Math.min(100, d.energy + 20 + q.difficulty * 5),
      difficulty: streak % 3 === 0 ? adjustDifficulty(d.difficulty, streak, 0) : d.difficulty,
      foeHp: Math.max(0, d.foeHp - damage),
    },
  };
}

/** 逾時：對手先行動一次，不算答錯、不影響連對 */
export const timeout = (d: Duel, foePower: number): Duel => ({ ...d, hp: Math.max(0, d.hp - Math.ceil(foePower / 2)) });

/** 龍息：能量滿才能用；連對 5 題以上時與希爾薇連攜 */
export function breath(d: Duel): { next: Duel; damage: number; combo: boolean } {
  if (d.energy < 100) return { next: d, damage: 0, combo: false };
  const fire = breathDamage({ stage: 'hatchling', mastery: 0, hunger: 100 });
  const combo = d.streak >= 5;
  const damage = combo ? comboDamage(slashDamage({ difficulty: d.difficulty, sylvieLevel: 1, streak: d.streak }), fire) : fire;
  return { damage, combo, next: { ...d, energy: 0, foeHp: Math.max(0, d.foeHp - damage) } };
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
