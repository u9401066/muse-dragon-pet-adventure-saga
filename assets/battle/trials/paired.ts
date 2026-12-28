/** bun assets/battle/trials/paired.ts。固定同一份試卷、速度和對錯，只改一件事。 */
import { packsOf } from '../../../scripts/list-content.ts';
import { partner } from './partner.ts';
import { partner as previousPartner } from './partner-035.fixture.ts';
import { KIDS } from '../../../scripts/balance.ts';
import { foes, itemById, sets } from '../../../src/ui/content.ts';
import { rivalAt } from '../../../src/engine/growth.ts';
import { answer, canUse, cast, draw, heal, intentOf, newDuel, NEW_TEAM, steady, timeout, type Team } from '../../../src/engine/duel.ts';
import { breathOf, type Breath } from '../../../src/engine/breath.ts';
import { KIND_SUBJECT, speedBonus, timeLimit } from '../../../src/engine/foe.ts';
import { perksOf } from '../../../src/engine/gear.ts';
import { bareSlots } from '../../../src/save/types.ts';
import { DRAGON, SYLVIE, learned } from '../../../src/engine/skilltree.ts';
import type { Foe, Question } from '../../../src/content/schema.ts';

type Turn = { q: Question; right: boolean; late: boolean; speed: number };
type Plan = { policy?: typeof partner; previous?: boolean; gear?: string; skills?: string[]; spell?: Breath; soup?: boolean; situational?: boolean; tactic?: 'guard' | 'mixed' | 'partner' | 'combo' | 'wait' };
type Pair = { profile: number; foe: Foe; turns: Turn[]; stage: 'hatchling' | 'juvenile' };
const packs = packsOf(), samples: Pair[] = [];
for (const [i, f] of foes.entries()) {
  const pool = packs['grade-' + f.level]!.banks.filter(b => b.subject === KIND_SUBJECT[f.kind]).flatMap(b => b.questions);
  for (const [j, kid] of KIDS.entries()) for (let seed = 0; seed < 24; seed++) {
    const rand = steady(((i + 1) * 10000 + j * 100 + seed + 1 + (process.argv.includes('--fresh') ? 40 : 0)) / 310003);
    const used = new Set<string>(), turns: Turn[] = [];
    // 先用無裝備的答題歷程選題，再固定題目，避免疾風改變出題難度而混淆對照。
    let guide = newDuel(9999);
    for (let k = 0; k < 48; k++) {
      const q = draw(pool, used, guide.difficulty, rand);
      used.add(q.id);
      const right = rand() < kid.right[q.difficulty - 1]!, late = rand() < kid.late;
      const limit = timeLimit(q.difficulty, q.prompt.length + q.choices!.join('').length, f.level, 'standard', !!q.figure)!;
      turns.push({ q, right, late, speed: speedBonus(late ? 0 : limit / 2, limit) });
      guide = answer(guide, right, q, { period: 3, power: 0 }, 0).next;
    }
    for (const stage of ['hatchling', 'juvenile'] as const) {
      const grown = rivalAt(stage === 'juvenile' ? 16 : 8, stage);
      samples.push({ profile: j, turns, stage, foe: { ...f, hp: Math.round(f.hp + grown.hp), power: Math.round(f.power * grown.power) } });
    }
  }
}

function run({ foe, turns, stage }: Pair, p: Plan) {
  const learnedIds = p.skills ?? [], sylvieLevel = 10, level = stage === 'juvenile' ? 16 : 8;
  const equipment = bareSlots(), gear = p.gear && itemById(p.gear);
  if (gear && gear.kind === 'gear') equipment[gear.slot] = gear.id;
  const perks = perksOf(equipment, itemById, [], sets, { level: sylvieLevel, skills: learnedIds });
  const arts = [...learned('sylvie', sylvieLevel, learnedIds), ...learned('dragon', level, learnedIds)].map(s => s.id);
  const team: Team = { ...NEW_TEAM, stage, mastery: 35, level, sylvieLevel, perks, arts };
  let d = newDuel(foe.hp, team), hits = 0, used = false, casts = 0;
  for (const { q, right, late, speed } of turns) {
    if (p.soup && !used && d.hp <= 60) { d = heal(d); used = true; }
    if (p.previous) d = { ...d, chain: 0 };
    const plan = p.tactic === 'partner' ? (p.policy ?? partner)(d, foe) : undefined;
    const skill = p.tactic === 'partner' ? plan?.skill : p.tactic === 'mixed' && intentOf(d.turn, foe.period) === 'heavy' && canUse(d, 'guard', foe) ? 'guard'
      : p.tactic === 'guard' ? (intentOf(d.turn, foe.period) === 'heavy' ? 'guard' : null)
      : p.tactic === 'combo' ? 'combo' : p.tactic === 'wait' ? null : 'breath';
    if (skill && canUse(d, skill, foe)) {
      // 有機會直接復名就用共鳴。否則依目前體力或對手預告決定是否改用另一種氣息。
      const air = plan?.skill === 'breath' ? plan.air : p.spell, normal = cast(d, skill, foe);
      const useOther = !p.situational || (normal.next.foeHp > 0 && (
        (air === 'wood' && d.hp <= 50) ||
        (air === 'ice' && !d.chill && intentOf(d.turn, foe.period) === 'heavy') ||
        (air === 'earth' && !d.shield && intentOf(d.turn, foe.period) === 'heavy')
      ));
      const r = air && useOther ? cast(d, skill, foe, air) : normal;
      if (r.next === d) throw Error('不可用的法術');
      d = r.next; casts++;
    }
    if (d.foeHp <= 0) break;
    if (late) {
      const r = timeout(d, foe);
      if (r.taken > 0) hits++;
      d = r.next;
      if (d.hp <= 0) break;
    }
    const r = answer(d, right, q, foe, speed);
    if (r.taken > 0) hits++;
    d = r.next;
    if (!d.foeHp || !d.hp) break;
  }
  if (d.foeHp && d.hp) throw Error('試卷不足');
  return { won: !d.foeHp, hp: d.hp, hits, asked: d.answered, used, casts };
}

function compare(title: string, a: Plan, b: Plan, pool = samples) {
  let questions = 0, hits = 0, extraHits = 0, win = 0, lose = 0, both = 0, faster = 0, slower = 0, safer = 0, healthier = 0, used = 0, before = 0;
  for (const s of pool) {
    const x = run(s, a), y = run(s, b);
    if (x.won) before++;
    if (b.soup ? y.used : y.casts > 0) used++;
    if (!x.won && y.won) win++;
    if (x.won && !y.won) lose++;
    if (x.won && y.won) {
      both++;
      questions += y.asked - x.asked; hits += y.hits - x.hits;
      if (y.hits > x.hits) extraHits++;
      if (y.asked < x.asked) faster++;
      if (y.asked > x.asked) slower++;
      if (y.hits < x.hits) safer++;
      if (y.hp > x.hp) healthier++;
    }
  }
  if (process.argv.includes('--partner')) {
    console.log('|', [title, pool.length, before, before + win - lose, win, lose, both, faster, slower, questions, safer, extraHits, hits].join(' | '), '|');
    return;
  }
  console.log('|', [title, pool.length, before, win, lose, both, faster, slower, safer, healthier, used].join(' | '), '|');
}
if (process.argv.includes('--partner')) {
  console.log('| 同場換策略 | 場數 | 舊勝 | 新勝 | 轉勝 | 轉敗 | 皆勝 | 少答 | 多答 | 題數差 | 少挨 | 多挨 | 受擊數差 |');
  console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  const check = (label: string, skills: string[], pool = samples) => {
    const plan: Plan = { tactic: 'partner', skills };
    compare(label, { ...plan, policy: previousPartner }, plan, pool);
  };
  check('天生氣息', []);
  KIDS.forEach((kid, i) => check(kid.name, [], samples.filter(s => s.profile === i)));
  check('山壁與回春', ['earth-1', 'wood-1']);
  check('燎原與霜鎖', ['fire-1', 'ice-1']);
  check('疾風與乘風', ['wind-1', 'wind-2']);
  process.exit(0);
}
console.log('| 對照 | 場數 | 原勝 | 轉勝 | 轉敗 | 皆勝 | 少答 | 多答 | 少挨打 | 多留體力 | 新組有出招（熱湯列為喝湯） |');
console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
if (process.argv.includes('--chain')) {
  for (const [title, plan] of [
    ['滿三星放龍息', {}], ['存合擊', { tactic: 'combo' }], ['大招前守護，平時用龍息', { tactic: 'mixed' }],
    ['大招前守護', { tactic: 'guard' }], ['滿三星放龍息，帶木盾', { gear: 'door-shield' }],
    ['滿三星放龍息，帶熱湯', { soup: true }],
  ] as [string, Plan][]) compare(title, { ...plan, previous: true }, plan);
  compare('滿三星放龍息 → 夥伴出招', {}, { policy: previousPartner, tactic: 'partner' });
  compare('大招前守護，平時用龍息 → 夥伴出招', { tactic: 'mixed' }, { policy: previousPartner, tactic: 'partner' });
  compare('學會山壁與回春，滿三星放龍息 → 夥伴出招', { skills: ['earth-1', 'wood-1'] }, { policy: previousPartner, tactic: 'partner', skills: ['earth-1', 'wood-1'] });
  process.exit(0);
}
for (const id of ['mill-blade', 'door-shield', 'wool-cape', 'ship-bell']) compare(itemById(id)!.name, {}, { gear: id });
compare('一罐熱湯', {}, { soup: true });
for (const b of SYLVIE) for (const [i, skill] of b.skills.entries()) {
  if (skill.perk && !['slash', 'guard', 'stars', 'breath'].includes(skill.perk.kind)) continue;
  const skills = b.skills.slice(0, i).map(s => s.id);
  const tactic = b.id === 'shield' ? 'guard' : b.id === 'sword' ? 'combo' : undefined;
  compare(skill.name, { skills, tactic }, { skills: [...skills, skill.id], tactic });
}
for (const b of DRAGON) for (const [i, skill] of b.skills.entries()) {
  const spell = skill.breath!, skills = b.skills.slice(0, i).map(s => s.id);
  const pool = samples.filter(s => i < 2 || s.stage === 'juvenile');
  compare(skill.name, { skills, spell: i ? spell : undefined }, { skills: [...skills, skill.id], spell }, pool);
  if (!i) compare(skill.name + '（只看對應氣息）', {}, { skills: [skill.id], spell }, pool.filter(s => breathOf(s.foe.kind) === spell));
}
for (const spell of ['ice', 'earth', 'wood'] as const) {
  compare({ ice: '大招前用霜鎖', earth: '大招前用山壁', wood: '體力剩一半用回春' }[spell], {}, { skills: [spell + '-1'], spell, situational: true });
}
for (const [name, id] of [['晨練', 'dawn-drill'], ['站穩', 'stand-firm']] as const) compare(name + '（同樣優先吐息）', {}, { skills: [id] });
compare('不花星星 → 大招前守護', { tactic: 'wait' }, { tactic: 'guard' });
compare('不花星星 → 優先吐息', { tactic: 'wait' }, {});
compare('不花星星 → 存合擊', { tactic: 'wait' }, { tactic: 'combo' });
