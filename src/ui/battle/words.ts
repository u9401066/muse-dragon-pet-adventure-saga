/** 戰鬥裡不碰畫面的判斷：規則借用、這一題的秒數、預告與夥伴說的話。純函式，由 tests/battle-words.smoke.ts 守住 */
import { gentleName } from '../../../assets/gentle/display.ts';
import type { Foe, Question } from '../../content/schema.ts';
import { canUse, cast, charged, costOf, equippedTime, PLAYER_HP, verseDone, type Duel, type Intent, type opening, type Skill } from '../../engine/duel.ts';
import { HAND } from '../../engine/duel-hand.ts';
import { timeLimit } from '../../engine/foe.ts';
import type { Hand } from '../../engine/hands-core.ts';
import type { Gains } from '../../save/actions.ts';
import type { TimeMode } from '../../save/types.ts';

export type Rules = Pick<Foe, 'period' | 'power' | 'kind'> & Partial<Pick<Foe, 'id'>>;
/** 解咒與試煉只借用對手的外觀，不套用牠的破綻 */
export const rulesOf = (foe: Foe, rite: 'curse' | 'heart' | undefined): Rules => rite ? { period: foe.period, power: foe.power, kind: foe.kind } : foe;

/** 復名後的稱呼，安心顯示時跟著畫面上的模樣換 */
export const companionOf = (foe: Pick<Foe, 'id' | 'friend'>) => foe.friend && gentleName(foe.id, foe.friend);

/** 這一題有幾秒；不限時是 null */
export function limitOf(q: Question, byHand: boolean, grade: number, time: TimeMode, rate: number): number | null {
  const plain = timeLimit(q.difficulty, q.prompt.length + (q.choices ?? []).join('').length, grade, time, !!q.figure);
  return equippedTime(plain && plain * (byHand ? HAND.time : 1), rate);
}

/** 動手題沒有選項：答案位置是 -1，寫對就當成選到它 */
export const handQuestion = (h: Hand): Question => ({
  id: h.id, unitId: h.unitId, type: 'choice', difficulty: h.difficulty, prompt: h.prompt, choices: [], answer: -1, explanation: h.explanation, status: 'published',
}) as Question;

/** 念完一句、還有下一句時說的話，寫在對手的預告上面；沒有念完就是空字串。heavy：這一回合是大招。沙漏漏完、牠已經出過手的，大招就不是停住；那時出招念完，回合沒有動，牠也不會重新蓄力 */
export const verseText = (was: Duel, next: Duel, heavy: boolean): string => (!verseDone(was, next) ? '' : was.acted && next.turn === was.turn ? '這一句念完了！' : heavy && !was.acted ? '這一句念完了！牠的大招停住了，重新蓄力。' : '這一句念完了！牠愣了一下，重新蓄力。');

/** 趁這一回合的破綻能多得到什麼 */
export function bonusText(chance: ReturnType<typeof opening>, hp: number): string | undefined {
  if (!chance) return undefined;
  switch (chance.effect) {
    case 'slash': return `答對多打 ${chance.amount} 點`;
    case 'block': return hp === PLAYER_HP ? '' : `擋下可回復 ${Math.min(PLAYER_HP - hp, chance.amount)} 點`;
    case 'weaken': return `大招減弱 ${chance.amount}%`;
    case 'breath': return `龍息多打 ${chance.amount} 點`;
    case 'combo': return `合擊多打 ${chance.amount} 點`;
  }
}

/** 對手的預告。taken 是大招真的打下來會扣幾點 */
export function warningText({ acted, shield }: Pick<Duel, 'acted' | 'shield'>, intent: Intent, { attack, charge, heavy }: Foe['moves'], taken: number): string {
  if (acted) return '牠喘了口氣';
  switch (intent) {
    case 'attack': return `準備${attack}`;
    case 'charge': return `${charge}，下回合${heavy}`;
    case 'heavy': return shield ? `${heavy}！護盾已立好` : `${heavy}！會扣 ${taken} 點體力`;
  }
}

/** 夥伴接下來要做什麼。turn 是 partnerTurn 的結果，move 是要出的那一招叫什麼 */
export function adviceText({ ended, ordered, playing, move, waits, finishing, enhanced }: {
  ended: boolean; ordered: boolean; playing: boolean; move: string | undefined; waits: string | undefined; finishing: boolean; enhanced: boolean;
}): string {
  if (ended) return '戰鬥結束';
  if (ordered) return playing ? '夥伴出招中' : '這回已出招';
  if (move) return (finishing ? `用${move}收尾` : `換題時用${move}`) + (enhanced ? '（加強）' : '');
  return waits ?? '這回先存星星';
}

/** 技能按鈕上的小字：要幾顆星、打幾點。several 是有好幾種龍息可以挑，還說不準。守護平常 2 顆，紅牌子時 1 顆；連對三題的加強還一顆，所以寫真正花掉幾顆 */
export function priceText(duel: Duel, skill: Skill, rules: Rules, several: boolean): string {
  if (skill === 'guard' && duel.shield) return '盾已立好';
  if (skill === 'guard' && duel.acted) return '答完再立';
  if (skill === 'guard' && charged(duel) && canUse(duel, skill, rules)) {
    const spent = duel.stars - cast(duel, skill, rules).next.stars;
    return spent ? `這次只花 ${spent} 顆` : '這次不用星星';
  }
  const cost = '★' + costOf(duel, skill, rules);
  if (!canUse(duel, skill, rules) || skill === 'guard' || (skill === 'breath' && several)) return cost;
  return `${cost} · ${cast(duel, skill, rules).dealt}點`;
}

/** 這一場到目前為止得到的，結算頁一次寫出來 */
export interface Got { xp: number; berries: number; coins: number; level: number; items: string[]; air: Gains['air'] }
export const NOTHING: Got = { xp: 0, berries: 0, coins: 0, level: 0, items: [], air: undefined };
export const addGains = (s: Got, g: Gains): Got => ({
  xp: s.xp + g.xp, berries: s.berries + g.berries, coins: s.coins + g.coins, level: g.level ?? s.level, items: [...s.items, ...g.items], air: g.air ?? s.air,
});
