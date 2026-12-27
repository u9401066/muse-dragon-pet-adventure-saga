#!/usr/bin/env bun
/** 給家長看的全書規劃：bun run content 會一起重產 src/content/plan.json。只寫份量和本領，不寫地名、人名與篇名，才不會破梗（docs/parents.md） */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Volume } from '../src/engine/novel.ts';
import type { Plan, PlanTerm } from '../src/content/plan.ts';
import { volume, zh } from './volume.ts';

const root = resolve(import.meta.dir, '..');
type Loose = { curriculum?: string[]; nodes: Record<string, { type: string; questions?: { level: string }[] }>; chapterId?: string; questId?: string; taleId?: string };
/** 課綱代號前面那個字 → 家長看得懂的科目 */
const SUBJECT = { 國: ['國語文', '國語'], 數: ['數學', '數學'], 社: ['社會', '社會'], 自: ['自然科學', '自然'], 英: ['英語文', '英語'], 藝: ['藝術', '藝術'], 綜: ['綜合活動', '綜合活動'], 健: ['健康與體育', '健康'], 本: ['本土語文', '本土語文'] } as const;
const TERM = ['上學期', '寒假', '下學期', '暑假'] as const;

/**
 * 主線讀多少、玩多久（序章算在三年級）。沿著主線真的走一遍：讀到的字除以每分鐘 250 字（讀得順）和 180 字（還在學），再加上題目、選擇、動手題和戰鬥的秒數。
 * 速度與秒數用 scripts/pace.ts 的假設。一場戰鬥幾題照 docs/pace.md 只走主線的中位數，約 4 題和 7 題。走路和養龍只佔一成以下，沒有算。
 */
const BATTLE = [4, 7] as const;
async function pacing(): Promise<{ grade: number; chars: number; hours: [number, number] }[]> {
  const { ASSUME, scenesOf, stopsOf } = await import('./pace.ts'), main = stopsOf().filter((s) => s.kind === 'main');
  return [3, 4, 5, 6, 7].map((grade) => {
    const scenes = main.filter((s) => s.volume === grade).flatMap(scenesOf), chars = scenes.reduce((n, e) => n + ('zh' in e ? e.zh : 0), 0), fights = scenes.filter((e) => e.t === 'fight').length;
    const fixed = scenes.reduce((n, e) => n + (e.t === 'ask' ? e.ids.length * ASSUME.ask : e.t === 'pick' ? ASSUME.pick : e.t === 'work' ? ASSUME.work : e.t === 'read' ? (e.sea / ASSUME.sea) * 60 : 0), 0);
    const hours = (speed: number, asked: number) => Math.round((chars / speed * 60 + fixed + fights * (ASSUME.bout + asked * ASSUME.question)) / 3600);
    return { grade, chars, hours: [hours(ASSUME.speed[1], BATTLE[0]), hours(ASSUME.speed[0], BATTLE[1])] };
  });
}

export async function plan(novel: readonly Volume[]): Promise<Plan> {
  const map = JSON.parse(readFileSync(`${root}/data/curriculum-map.json`, 'utf-8')) as { code: string; subject: string; summary: string }[];
  const told = new Map(map.map((m) => [`${m.subject}/${m.code}`, m.summary.replace(/（同 [^）]*）/, '')]));
  const all = new Map(['story', 'quests', 'roads'].flatMap((d) => readdirSync(`${root}/src/content/${d}`).filter((f) => f.endsWith('.json')).map((f) => { const j = JSON.parse(readFileSync(`${root}/src/content/${d}/${f}`, 'utf-8')) as Loose; return [j.chapterId ?? j.questId ?? j.taleId!, j] as const; })));
  const count = (l: Loose[]) => { const nodes = l.flatMap((s) => Object.values(s.nodes)); return { chars: l.reduce((n, s) => n + zh(s.nodes), 0), fights: nodes.filter((n) => n.type === 'battle').length, questions: nodes.reduce((n, x) => n + (x.questions?.length ?? 0), 0) }; };
  /** 這一段故事裡用得到的本領，常用到的排前面 */
  const skills = (l: Loose[]): PlanTerm['skills'] => {
    const seen = new Map<string, Map<string, number>>();
    for (const u of l.flatMap((s) => s.curriculum ?? [])) {
      const [head, name] = SUBJECT[u[0] as keyof typeof SUBJECT] ?? [], what = told.get(`${head}/${u.slice(u.indexOf(' ') + 1)}`);
      if (!name || !what) throw new Error(`課綱代號 ${u} 不在 data/curriculum-map.json`);
      const mine = seen.get(name) ?? new Map<string, number>(); mine.set(what, (mine.get(what) ?? 0) + 1); seen.set(name, mine);
    }
    return Object.values(SUBJECT).flatMap(([, name]) => seen.has(name) ? [{ subject: name, list: [...seen.get(name)!].sort((a, b) => b[1] - a[1]).map(([w]) => w) }] : []);
  };
  const levels = (l: Loose[]) => { const n = { retrieve: 0, infer: 0, interpret: 0, evaluate: 0 }; for (const q of l.flatMap((s) => Object.values(s.nodes)).flatMap((x) => x.questions ?? [])) n[q.level as keyof typeof n]++; return n; };
  const size = volume(), paced = await pacing();
  return { volumes: novel.map((v) => {
    const parts = v.main.map((s) => ({ name: TERM.find((t) => s.sub.startsWith(t)), of: s.leaves.map((l) => all.get(l.id)!) }));
    const side = v.side.flatMap((s) => s.leaves.map((l) => all.get(l.id)!)), main = parts.flatMap((p) => p.of), s = size.find((x) => x.grade === v.volume)!, { chars, hours } = paced.find((x) => x.grade === v.volume)!;
    return { grade: v.volume, acts: main.length, main: count(main), told: chars, hours, levels: levels(main), sides: side.length, side: count(side), books: s.readings,
      terms: parts.flatMap(({ name, of }) => name ? [{ term: name, acts: of.length, chars: count(of).chars, skills: skills(of) }] : []) };
  }) };
}
export const planText = async (): Promise<string> => `${JSON.stringify(await plan((await import('./novel.ts')).novel()), null, 1)}\n`;
if (import.meta.main) writeFileSync(`${root}/src/content/plan.json`, await planText());
