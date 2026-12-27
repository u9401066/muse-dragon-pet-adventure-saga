/**
 * bun assets/battle/trials/guard.ts。立盾要幾顆星、什麼時候立，各年級差多少（docs/release-0.7.md 第 3 項）。
 * 照 bun run pace 的走法把整本書走一遍，記下主線每一場上場時的隊伍與對手，再用同一批隊伍換打法、換價錢各打幾百場。走 5 個種子。只量測，不改遊戲。
 */
import { KIDS, seeded } from '../../../scripts/balance.ts';
import { ASSUME, PLAYS, runAll, stopsOf } from '../../../scripts/pace.ts';
import type { Foe } from '../../../src/content/schema.ts';
import { answer, canUse, cast, COST, FRESH, intentOf, newDuel, timeout, type Duel, type Team } from '../../../src/engine/duel.ts';
import { versesOf } from '../../../src/engine/growth.ts';
import { teamFor } from '../../../src/ui/useBattle.ts';
import { partner } from './partner.ts';

const ROUNDS = 120;
interface Case { foe: Foe; team: Team; verses: number; grade: number }
type Price = (d: Duel, foe: Foe) => number;
type Way = (d: Duel, foe: Foe, guard: (d: Duel) => Duel) => Duel;
/** 立盾的價錢：從前、現在，和一個還沒採用的建議 */
const PRICES: Record<string, Price> = { '2 顆': () => 2, '1 顆': () => 1, '看到預告 1 顆，平常 2 顆': (d, foe) => (intentOf(d.turn, foe.period) === 'attack' ? 2 : 1) };
const strike = (d: Duel, foe: Foe): Duel => (canUse(d, 'combo') ? cast(d, 'combo', foe).next : canUse(d, 'breath') ? cast(d, 'breath', foe).next : d);
const heavy = (d: Duel, foe: Foe): boolean => d.foeHp > 0 && intentOf(d.turn, foe.period) === 'heavy';
const WAYS: Record<string, Way> = {
  不立盾: strike,
  看預告再立: (d, foe, guard) => { const hit = strike(d, foe); return heavy(d, foe) && heavy(hit, foe) ? strike(guard(d), foe) : hit; },
  每題都立: (d, foe, guard) => strike(guard(d), foe),
  交給夥伴: (d, foe, guard) => { const plan = partner(d, foe); return !plan ? d : plan.skill === 'guard' ? guard(d) : cast(d, plan.skill, foe, plan.skill === 'breath' ? plan.air : undefined).next; },
};
/** COST 是 1 顆；要更貴的，先看夠不夠，立好再補扣 */
const guardAt = (price: Price, foe: Foe) => (d: Duel): Duel => { const more = price(d, foe) - COST.guard; if (d.stars < COST.guard + more) return d; const next = cast(d, 'guard', foe).next; return next === d ? d : { ...next, stars: Math.max(0, next.stars - more) }; };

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
    const by = new Map<number, [boolean, number][]>([3, 4, 5, 6, 7].map((g) => [g, []]));
    cases.forEach((c, i) => { const rnd = seeded(i * 7919 + 1), log = by.get(c.grade)!; for (let n = 0; n < ROUNDS; n++) log.push(fight(c, kid, way, price, rnd)); });
    console.log(`| ${name === '不立盾' ? '—' : cost} | ${name} | ${[...by].map(([, r]) => `${(mean(r.map(([won]) => (won ? 100 : 0)))).toFixed(1)}%・${mean(r.map(([, n]) => n)).toFixed(1)} 題`).join(' | ')} |`);
  }
}
