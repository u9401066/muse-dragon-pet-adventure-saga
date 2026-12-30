/**
 * bun assets/battle/trials/guard.ts。立盾要幾顆星、什麼時候立，各年級差多少（docs/release-0.7.md 第 3 項）。
 * 照 bun run pace 的走法把整本書走一遍，記下主線每一場上場時的隊伍與對手，再用同一批隊伍換打法、換價錢各打幾百場。走 5 個種子。只量測，不改遊戲。
 */
import { KIDS, seeded } from '../../../scripts/balance.ts';
import { ASSUME, PLAYS, runAll, stopsOf } from '../../../scripts/pace.ts';
import type { Foe } from '../../../src/content/schema.ts';
import { answer, canUse, cast, costOf, FRESH, intentOf, newDuel, redSign, timeout, type Duel, type Team } from '../../../src/engine/duel.ts';
import { versesOf } from '../../../src/engine/growth.ts';
import { teamFor } from '../../../src/ui/battle/team.ts';
import { partner } from './partner.ts';

const ROUNDS = 120;
interface Case { foe: Foe; team: Team; verses: number; grade: number }
type Price = (d: Duel, foe: Foe) => number;
type Way = (d: Duel, foe: Foe, guard: (d: Duel) => Duel) => Duel;
/** 立盾的價錢：0.6.18 以前、一律 1 顆的那一版，和現在的（引擎真正收的，紅牌子 1 顆、平常 2 顆） */
const NOW = '平常 2 顆，紅牌子 1 顆', PRICES: Record<string, Price> = { '2 顆': () => 2, '1 顆': () => 1, [NOW]: (d, foe) => costOf(d, 'guard', foe) };
const strike = (d: Duel, foe: Foe): Duel => (canUse(d, 'combo', foe) ? cast(d, 'combo', foe).next : canUse(d, 'breath', foe) ? cast(d, 'breath', foe).next : d);
const heavy = (d: Duel, foe: Foe): boolean => d.foeHp > 0 && intentOf(d.turn, foe.period) === 'heavy';
const WAYS: Record<string, Way> = {
  不立盾: strike,
  看預告再立: (d, foe, guard) => { const hit = strike(d, foe); return heavy(d, foe) && heavy(hit, foe) ? strike(guard(d), foe) : hit; },
  // 遊戲教孩子的打法：蓄力和要用力都掛紅牌子，看到就先立（盾還在就不會再立）
  紅牌子就立: (d, foe, guard) => strike(redSign(d, foe) ? guard(d) : d, foe),
  每題都立: (d, foe, guard) => strike(guard(d), foe),
  交給夥伴: (d, foe, guard) => { const plan = partner(d, foe); return !plan ? d : plan.skill === 'guard' ? guard(d) : cast(d, plan.skill, foe, plan.skill === 'breath' ? plan.air : undefined).next; },
};
/** 換個價錢立盾：先看夠不夠，再把差額補進去，讓引擎照現在的價錢扣，剩下的就跟那個價錢一樣 */
const guardAt = (price: Price, foe: Foe) => (d: Duel): Duel => { const cost = price(d, foe); if (d.stars < cost) return d; const lent = { ...d, stars: d.stars - cost + costOf(d, 'guard', foe) }, { next } = cast(lent, 'guard', foe); return next === lent ? d : next; };

function fight({ foe, team, verses }: Case, kid: { right: readonly number[]; late: number }, way: Way, price: Price, rnd: () => number): [won: boolean, asked: number] {
  const guard = guardAt(price, foe);
  let d = newDuel(foe.hp, team, { ...FRESH, verses });
  while (d.answered < 60) {
    d = way(d, foe, guard);
    if (d.foeHp <= 0) return [true, d.answered];
    const late = rnd() < kid.late;
    if (late) { d = timeout(d, foe).next; if (d.hp <= 0) return [false, d.answered]; }
    d = answer(d, rnd() < kid.right[d.difficulty - 1]!, { difficulty: d.difficulty as 1 | 2 | 3 }, foe, late ? 0 : 0.25).next;
    if (d.foeHp <= 0) return [true, d.answered];
    if (d.hp <= 0) return [false, d.answered];
  }
  return [false, 60];
}

const stops = stopsOf(), mean = (n: readonly number[]) => n.reduce((a, b) => a + b, 0) / n.length;
for (const play of [PLAYS[0], PLAYS[2]]) for (const kid of KIDS) {
  const cases: Case[] = [];
  for (let luck = 0; luck < ASSUME.seeds; luck++) {
    const seen = new Set<string>();
    runAll([play], [kid], { luck, foe: (foe, { where, grade, save }) => {
      const key = `${foe.id} ${save.dragon.xp}`;
      if (where === 'main' && !seen.has(key)) { seen.add(key); cases.push({ foe, grade, team: teamFor(save, foe.id), verses: versesOf(grade, foe.inscription.length > 8) }); }
      return foe;
    } }, stops);
  }
  console.log(`\n### ${play.name}・${kid.name}\n\n| 立盾 | 打法 | ${[3, 4, 5, 6, 7].map((g) => (g === 7 ? '國一' : `${g} 年級`)).join(' | ')} |\n|---|---|---:|---:|---:|---:|---:|`);
  for (const [cost, price] of Object.entries(PRICES)) for (const [name, way] of Object.entries(WAYS)) {
    if (name === '不立盾' && cost !== '1 顆') continue;
    // 夥伴看引擎真正收的價錢才決定要不要立盾，換成別的價錢量不準
    if (name === '交給夥伴' && price !== PRICES[NOW]) continue;
    const by = new Map<number, [boolean, number][]>([3, 4, 5, 6, 7].map((g) => [g, []]));
    cases.forEach((c, i) => { const rnd = seeded(i * 7919 + 1), log = by.get(c.grade)!; for (let n = 0; n < ROUNDS; n++) log.push(fight(c, kid, way, price, rnd)); });
    console.log(`| ${name === '不立盾' ? '—' : cost} | ${name} | ${[...by].map(([, r]) => `${(mean(r.map(([won]) => (won ? 100 : 0)))).toFixed(1)}%・${mean(r.map(([, n]) => n)).toFixed(1)} 題`).join(' | ')} |`);
  }
}
