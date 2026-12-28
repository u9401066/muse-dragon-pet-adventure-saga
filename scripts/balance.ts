#!/usr/bin/env bun
/**
 * 戰鬥數值表：bun run balance（加 --check 只檢查 docs/balance.md 是否為最新）
 * 用遊戲真正的規則（src/engine/duel.ts）模擬，列出每種對手對三種孩子的勝率與題數。改數值前後各跑一次，看表說話。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { foeFileSchema, type Foe } from '../src/content/schema.ts';
import type { Difficulty } from '../src/engine/battle.ts';
import { NO_PERKS } from '../src/engine/gear.ts';
import { answer, canUse, cast, clueOf, FRESH, intentOf, newDuel, NEW_TEAM, timeout, type Duel, type Team } from '../src/engine/duel.ts';

const FILE = new URL('../docs/balance.md', import.meta.url), ROUNDS = 1500;
/** 答對率：簡單、中等、困難。late 為沙漏流完才作答的比例；plans 是大招那一題會不會先看預告 */
export const KIDS = [
  { name: '還在學', right: [0.65, 0.5, 0.35], late: 0.25, plans: false },
  { name: '普通', right: [0.85, 0.72, 0.55], late: 0.12, plans: true },
  { name: '熟練', right: [0.96, 0.9, 0.8], late: 0.05, plans: true },
] as const;
export const TEAMS: readonly { name: string; team: Team }[] = [
  { name: '剛出發', team: { ...NEW_TEAM, mastery: 10 } },
  { name: '養成中', team: { ...NEW_TEAM, stage: 'juvenile', level: 16, mastery: 45, sylvieLevel: 6, arts: ['fire-1', 'wood-1', 'ice-1'], perks: { ...NO_PERKS, slash: 0.13, stars: 1 } } },
];
/** 目標：剛出發的孩子遇到同年級的對手 */
export const TARGET = { '還在學': [0.2, 0.75], 普通: [0.7, 0.97], 熟練: [0.95, 1] } as const, LENGTH = [4, 12] as const;

/** 固定種子，每次結果相同 */
export const seeded = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** 星星夠就出招：合擊先，再來是龍息 */
const strike = (d: Duel, foe: Foe): Duel => (canUse(d, 'combo', foe) ? cast(d, 'combo', foe).next : canUse(d, 'breath', foe) ? cast(d, 'breath', foe).next : d);
/**
 * 不看預告的孩子有星星就出招。會看預告的孩子也一樣，只有大招那一題多想一步：這一招能打完、或能念完一句讓牠重新蓄力，就出招；不能就先立盾。
 * 0.7.0 以前的寫法是把星星存到四、五顆才出招，比完全不看預告還容易輸，量出來的難度偏高。
 */
function skills(d: Duel, foe: Foe, plans: boolean): Duel {
  const hit = strike(d, foe);
  if (!plans || intentOf(d.turn, foe.period) !== 'heavy' || !canUse(d, 'guard', foe) || hit.foeHp <= 0 || intentOf(hit.turn, foe.period) !== 'heavy') return hit;
  return strike(cast(d, 'guard', foe).next, foe);
}
export function fight(foe: Foe, team: Team, kid: Fighter, rnd: () => number, /** 只出這些難度的題（心石試煉） */ levels?: readonly Difficulty[], /** 每答一題說一聲 */ heard?: (right: boolean, difficulty: Difficulty) => void, /** 真名分幾句 */ verses = 1): { won: boolean; asked: number } {
  let d = newDuel(foe.hp, team, { ...FRESH, verses });
  while (d.answered < 60) {
    d = skills(d, foe, kid.plans);
    if (d.foeHp <= 0) return { won: true, asked: d.answered };
    const late = rnd() < kid.late;
    if (late) { d = timeout(d, foe).next; if (d.hp <= 0) return { won: false, asked: d.answered }; }
    const difficulty = levels ? levels.reduce((a, b) => (Math.abs(b - d.difficulty) < Math.abs(a - d.difficulty) ? b : a)) : d.difficulty as Difficulty;
    const right = rnd() < kid.right[difficulty - 1]!;
    heard?.(right, difficulty);
    d = answer(d, right, { difficulty }, foe, late ? 0 : 0.25).next;
    if (d.foeHp <= 0) return { won: true, asked: d.answered };
    if (d.hp <= 0) return { won: false, asked: d.answered };
  }
  return { won: false, asked: 60 };
}
/** 出招的習慣可以換：同一個孩子看不看預告，差多少 */
export type Fighter = { readonly right: readonly [number, number, number]; readonly late: number; readonly plans: boolean };
export function measure(foe: Foe, team: Team, kid: Fighter, rounds = ROUNDS, levels?: readonly Difficulty[], verses = 1) {
  const rnd = seeded([...foe.id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) | 0), all = Array.from({ length: rounds }, () => fight(foe, team, kid, rnd, levels, undefined, verses));
  return { win: all.filter((x) => x.won).length / rounds, asked: all.map((x) => x.asked).sort((a, b) => a - b)[rounds >> 1]! };
}
export function warnings(foe: Foe, results: readonly { win: number; asked: number }[]): string[] {
  const out = KIDS.flatMap((k, i) => { const [lo, hi] = TARGET[k.name], { win } = results[i]!; return win < lo ? [`${k.name}太難`] : win > hi ? [`${k.name}太簡單`] : []; });
  const { asked } = results[1]!;
  return [...out, ...(asked < LENGTH[0] ? ['太短'] : asked > LENGTH[1] ? ['太長'] : [])];
}

export function table(foes: readonly Foe[]): string {
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  const rows = [...foes].sort((a, b) => a.level - b.level || a.hp * a.power - b.hp * b.power).map((f) => {
    const [fresh, grown] = TEAMS.map(({ team }) => KIDS.map((k) => measure(f, team, k)));
    const warn = warnings(f, fresh!);
    return `| ${f.name}<br>\`${f.id}\` | ${f.level} | ${f.hp} | ${f.power}／${Math.ceil(f.power * 1.5)} | ${f.period} | ${fresh!.map((r) => pct(r.win)).join('／')} | ${fresh![1]!.asked} | ${grown!.map((r) => pct(r.win)).join('／')} | ${grown![1]!.asked} | ${warn.join('、') || '✓'} |`;
  });
  const moves = [...foes].map((f) => `| ${f.name} | ${f.moves.attack} | ${f.moves.charge} | ${f.moves.heavy}（每 ${f.period} 回合） | ${clueOf(f.id) ?? '**待補**'} |`);
  return `# 戰鬥數值表

由 \`bun run balance\` 產生，請勿手改。用遊戲真正的規則各模擬 ${ROUNDS} 場。數值在 \`src/content/foes.json\`，破綻在 \`src/engine/duel.ts\`。

## 怎麼看

- **三個勝率**依序是「還在學／普通／熟練」的孩子（中等題答對率 ${KIDS.map((k) => pct(k.right[1])).join('、')}）。「剛出發」是幼龍、一級希爾薇、沒有裝備；「養成中」是少年龍、六級希爾薇、沒有裝備。
- **目標**（剛出發、同年級）：還在學 ${pct(TARGET['還在學'][0])}–${pct(TARGET['還在學'][1])}，普通 ${pct(TARGET['普通'][0])}–${pct(TARGET['普通'][1])}，熟練 ${pct(TARGET['熟練'][0])} 以上；普通孩子一場 ${LENGTH[0]}–${LENGTH[1]} 題。
- 答對率是**假設值**，要用真的孩子試玩來校正。模擬不含營火的幫助、熱湯與裝備，所以實際會再容易一點。

## 勝率與長度

| 對手 | 程度 | 血量 | 普通／大招傷害 | 大招週期 | 剛出發勝率 | 題數 | 養成中勝率 | 題數 | 判定 |
|---|---:|---:|---|---:|---|---:|---|---:|---|
${rows.join('\n')}

## 招式與破綻

| 對手 | 普通攻擊 | 蓄力 | 大招 | 破綻 |
|---|---|---|---|---|
${moves.join('\n')}
`;
}

if (import.meta.main) {
  const { foes } = foeFileSchema.parse(JSON.parse(readFileSync(new URL('../src/content/foes.json', import.meta.url), 'utf8'))), text = table(foes);
  if (process.argv.includes('--check')) { if (readFileSync(FILE, 'utf8') !== text) { console.error('docs/balance.md 不是最新的，請執行 bun run balance'); process.exit(1); } }
  else { writeFileSync(FILE, text); console.log('docs/balance.md 已更新'); }
}
