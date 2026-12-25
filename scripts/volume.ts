#!/usr/bin/env bun
/** 份量統計：bun run volume。照 docs/volume-plan.md 的算法，看每一年級離目標還有多遠。書庫的草稿還沒進遊戲，不算 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { englishWords } from '../src/content/schema.ts';

/** 每分鐘讀 250 字、四成時間在閱讀 → 一小時約 6,000 字 */
export const CHARS_PER_HOUR = 6000;
/** 每個年級的目標時數（取主人定案範圍的下限） */
export const TARGET = { main: 40, side: 60 } as const;
const root = resolve(import.meta.dir, '..', 'src/content');
type Loose = Record<string, unknown>;
/** 玩家讀得到的中文字；英文配音與代號不算 */
export const zh = (v: unknown): number => typeof v === 'string' ? (v.match(/[\u4e00-\u9fff]/g)?.length ?? 0)
  : Array.isArray(v) ? v.reduce<number>((n, x) => n + zh(x), 0)
  : v && typeof v === 'object' ? Object.entries(v).reduce((n, [k, x]) => n + (['source', 'tags', 'note', 'cast'].includes(k) ? 0 : zh(x)), 0) : 0;
const load = (dir: string): Loose[] => readdirSync(`${root}/${dir}`).filter((f) => f.endsWith('.json') && !f.startsWith('kingdom')).sort().map((f) => ({ file: f, ...JSON.parse(readFileSync(`${root}/${dir}/${f}`, 'utf-8')) as Loose }));
/** 海語讀物裡的英文字數：不算進中文字數，另外列 */
const english = (l: Loose[]): number => l.reduce((n, f) => n + (String(f.file).startsWith('s') ? englishWords(String(f.text)) : 0), 0);
const gradeOf = (f: Loose): number => Number(f.grade ?? /(?:-g|^q|^m|^r|^e|^s|^w)(\d)/.exec(String(f.file))?.[1] ?? 0);

export function volume(): { grade: number; main: number; side: number; chapters: number; quests: number; readings: number; roads: number; sea: number; words: number }[] {
  const story = load('story'), maps = load('maps'), quests = load('quests'), readings = load('readings').filter((r) => r.status === 'verified'), roads = load('roads');
  return [3, 4, 5, 6, 7].map((grade) => {
    const mine = (l: Loose[]) => l.filter((f) => gradeOf(f) === grade), sum = (l: Loose[]) => l.reduce((n, f) => n + zh(f), 0);
    const acts = mine(quests).filter((q) => q.thread === 'main'), sides = mine(quests).filter((q) => q.thread !== 'main');
    return { grade, main: sum(mine(story)) + sum(mine(maps)) + sum(acts), side: sum(sides) + sum(mine(readings)) + sum(mine(roads)), chapters: mine(story).length + acts.length, quests: sides.length, readings: mine(readings).length, roads: mine(roads).length, sea: mine(readings).filter((f) => String(f.file).startsWith('s')).length, words: english(mine(readings)) };
  });
}

if (import.meta.main) {
  const h = (n: number) => (n / CHARS_PER_HOUR).toFixed(1).padStart(5), all = volume();
  console.log('年級  主線幕  主線字數  主線時數/目標   支線  書庫  支線字數  支線時數/目標');
  for (const r of all) console.log(`${r.grade === 7 ? '國一' : `${r.grade} 年`}  ${String(r.chapters).padStart(4)}  ${String(r.main).padStart(8)}  ${h(r.main)} / ${TARGET.main}   ${String(r.quests).padStart(6)}  ${String(r.readings).padStart(4)}  ${String(r.side).padStart(8)}  ${h(r.side)} / ${TARGET.side}`);
  console.log(`海語讀物（已含在書庫裡）：${all.filter((r) => r.sea).map((r) => `${r.grade} 年級 ${r.sea} 篇、英文 ${r.words} 字`).join('；')}`);
  const main = all.reduce((n, r) => n + r.main, 0), side = all.reduce((n, r) => n + r.side, 0);
  console.log(`合計  主線 ${h(main)} / ${TARGET.main * 5} 小時，支線與書庫 ${h(side)} / ${TARGET.side * 5} 小時，還差約 ${Math.round(((TARGET.main + TARGET.side) * 5 * CHARS_PER_HOUR - main - side) / 10000)} 萬字`);
}
