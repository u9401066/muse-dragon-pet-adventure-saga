#!/usr/bin/env bun
/** 全作統計：bun run stats 重產 docs/stats.md（劇本、題目、文本、物品、美術各有多少）。時數算法見 volume.ts */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { version } from '../package.json';
import { CHARS_PER_HOUR, TARGET, volume, zh } from './volume.ts';

const root = resolve(import.meta.dir, '..');
type Loose = Record<string, any>;
const load = (dir: string): Loose[] => readdirSync(`${root}/${dir}`).filter((f) => f.endsWith('.json')).sort().map((f) => ({ file: f, ...JSON.parse(readFileSync(`${root}/${dir}/${f}`, 'utf-8')) }));
const GRADES = [[3, '三年級'], [4, '四年級'], [5, '五年級'], [6, '六年級'], [7, '國一']] as const;
const SUBJECTS = [['chinese', '國語'], ['math', '數學'], ['english', '英語'], ['science', '自然'], ['social', '社會']] as const;
const num = (n: number) => n.toLocaleString('en-US');
const table = (head: string[], rows: (string | number)[][]) => [`| ${head.join(' | ')} |`, `|${head.map((_, i) => i ? '---:' : '---').join('|')}|`, ...rows.map((r) => `| ${r.map((c) => typeof c === 'number' ? num(c) : c).join(' | ')} |`)].join('\n');
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);

export function stats(): string {
  const story = load('src/content/story'), quests = load('src/content/quests'), roads = load('src/content/roads'), readings = load('src/content/readings'), banks = load('data/questions');
  const scripts = [...story, ...quests, ...roads], nodes = (l: Loose[]) => l.flatMap((s) => Object.values(s.nodes as Loose) as Loose[]);
  const acts = quests.filter((q) => q.thread === 'main'), sides = quests.filter((q) => q.thread !== 'main'), tales = roads.filter((r) => !r.station), stops = roads.filter((r) => r.station);
  const asked = (l: Loose[]) => sum(nodes(l).map((n) => n.questions?.length ?? 0)), typed = (l: Loose[], ...t: string[]) => nodes(l).filter((n) => t.includes(n.type)).length;
  const chars = (l: Loose[]) => sum(l.map((x) => zh(x))), all = volume();
  const of = (l: Loose[], g: number) => l.filter((x) => +(x.grade ?? /-g(\d)/.exec(x.file)?.[1] ?? 0) === g).length;
  const part = (name: string, l: Loose[]) => [name, l.length, ...[3, 4, 5, 6, 7].map((g) => of(l, g)), chars(l), asked(l), typed(l, 'order', 'testify', 'mend', 'recall'), typed(l, 'ending')];
  const level = {} as Record<string, number>;
  for (const q of [...nodes(scripts).flatMap((n) => n.questions ?? []), ...readings.flatMap((r) => r.questions)]) level[q.level] = (level[q.level] ?? 0) + 1;
  const bank = (g: number, s: string) => sum(banks.filter((b) => b.grade === g && b.subject === s).map((b) => b.questions.length));
  const zones = load('src/content/maps').filter((z) => z.rows && z.id && z.objects), kinds = (s: Loose[]) => { const c = new Map<string, number>(); for (const x of s) for (const k of new Set((x.curriculum ?? []).map((u: string) => u.split(' ')[0]) as string[])) c.set(k, (c.get(k) ?? 0) + 1); return c; };
  const heard = GRADES.filter(([g]) => existsSync(`${root}/src/content/heard/g${g}.json`)).map(([g, n]) => `${n} ${JSON.parse(readFileSync(`${root}/src/content/heard/g${g}.json`, 'utf-8')).lines.length} 句`);
  const lines = readFileSync(`${root}/docs/voice-lines.tsv`, 'utf-8').trim().split('\n').length - 1;
  const wanted = new Set([...readFileSync(`${root}/docs/scene-list.md`, 'utf-8').matchAll(/^\| `((?:ch|q|m|w|s\d-)[a-z0-9-]+--[a-z0-9]+)`/gm)].map((m) => m[1]!)), drawn = [...wanted].filter((k) => existsSync(`${root}/assets/scenes/${k}.webp`)).length;
  const count = (dir: string) => readdirSync(`${root}/${dir}`).filter((f) => f.endsWith('.webp')).length;
  const marks = sum(load('src/content/traces').map((t) => t.traces.length)) + sum(load('src/content/maps').map((t) => t.traces?.length ?? 0));
  const wares = [...['items', 'gear'].map((f) => JSON.parse(readFileSync(`${root}/src/content/${f}.json`, 'utf-8')) as { items: { kind: string }[] }), ...(load('src/content/goods') as unknown as { items: { kind: string }[] }[])].flatMap((g) => g.items);
  const gear = wares.filter((i) => i.kind === 'gear').length, items = wares.length - gear;
  const foes = JSON.parse(readFileSync(`${root}/src/content/foes.json`, 'utf-8')).foes.length, cur = kinds(scripts);
  const total = [...GRADES].map(([g]) => sum(SUBJECTS.map(([s]) => bank(g, s))));
  return `# 全作統計

${version} 版的內容量。由 \`bun run stats\` 產生，請不要手改。

## 任務與文本

${table(['種類', '份數', '三年級', '四年級', '五年級', '六年級', '國一', '中文字數', '閱讀題', '推理關', '結局'], [part('主線章（每個地方的第一段）', story), part('主線幕（後續）', acts), part('支線', sides), part('路邊故事', tales), part('小站故事', stops), ['書庫短文', readings.length, ...[3, 4, 5, 6, 7].map((g) => readings.filter((x) => +x.grade === g).length), chars(readings), sum(readings.map((r) => r.questions.length)), '—', '—'], ['**合計**', scripts.length + readings.length, ...[3, 4, 5, 6, 7].map((g) => of(scripts, g) + of(readings, g)), chars(scripts) + chars(readings), asked(scripts) + sum(readings.map((r) => r.questions.length)), typed(scripts, 'order', 'testify', 'mend', 'recall'), typed(scripts, 'ending')]])}

序章五卷共用，不分年級。推理關是排順序、對證詞、拼紙片。地圖上的對話與說明另有 ${num(chars(load('src/content/maps')))} 字，沒算在上表。英文台詞 ${num(lines)} 句，海語讀物 ${sum(all.map((r) => r.sea))} 篇（英文 ${num(sum(all.map((r) => r.words)))} 字）。

閱讀題的層次：直接找得到 ${num(level.retrieve!)}、推論 ${num(level.infer!)}、詮釋整合 ${num(level.interpret!)}、評估 ${num(level.evaluate!)}。

## 遊戲時數

一小時約讀 ${num(CHARS_PER_HOUR)} 字（四成時間在閱讀）。這是由字數推估，還沒有真人實測。

${table(['年級', '主線', '主線目標', '支線、書庫、路邊', '目標'], all.map((r) => [GRADES.find(([g]) => g === r.grade)![1], `${(r.main / CHARS_PER_HOUR).toFixed(1)} 小時`, `${TARGET.main} 小時`, `${(r.side / CHARS_PER_HOUR).toFixed(1)} 小時`, `${TARGET.side} 小時`]))}

## 戰鬥題庫

${table(['年級', ...SUBJECTS.map(([, n]) => n), '合計'], [...GRADES.map(([g, n], i) => [n, ...SUBJECTS.map(([s]) => bank(g, s)), total[i]!]), ['**合計**', ...SUBJECTS.map(([s]) => sum(GRADES.map(([g]) => bank(g, s)))), sum(total)]])}

五個年級都另有現場出題，數字、句子與情境每次不同，不算在上表。從故事裡的英文出題的句子：${heard.join('、')}。

## 課綱

${num(scripts.filter((s) => (s.curriculum ?? []).length).length)} 份劇本寫了對應的課綱條目。各科出現在幾份劇本裡：${[...cur].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join('、')}。

## 每個地方

${table(['地方', '主線', '支線', '支線字數'], zones.map((z) => { const s = sides.filter((q) => q.zone === z.id); return [z.name, acts.filter((q) => q.zone === z.id).length + (z.story ? 1 : 0), s.length, chars(s)]; }).filter((r) => (r[1] as number) + (r[2] as number) > 0))}

## 世界與美術

${table(['項目', '數量'], [['地方（可以走進去的地圖）', zones.length], ['對手', foes], ['裝備', gear], ['其他物品', items], ['做完任務後留在世界裡的變化', marks], ['劇情插圖：已完成／要畫', `${drawn}／${wanted.size}`], ['對話立繪', count('assets/portraits')], ['頭像', count('assets/avatars')]])}
`;
}
/** README 裡「現在有多少」那張小表：數字跟著統計走，不用手改 */
export function brief(full = stats()): string {
  const cell = (head: string, name: string, at: number): string => full.split(`## ${head}`)[1]!.split('\n').find((l) => l.startsWith(`| ${name} |`))!.split('|')[at]!.replaceAll('*', '').trim();
  const text = (name: string, at: number) => cell('任務與文本', name, at);
  const rows = [['主線', `${+text('主線章（每個地方的第一段）', 2) + +text('主線幕（後續）', 2)} 份劇本`], ['支線', `${text('支線', 2)} 個`], ['路邊與小站故事', `${+text('路邊故事', 2) + +text('小站故事', 2)} 則`],
    ['中文文本', `${text('**合計**', 8)} 字`], ['故事裡的閱讀題', `${text('**合計**', 9)} 題`], ['戰鬥題庫', `${cell('戰鬥題庫', '**合計**', 7)} 題，另有現場出題`], ['可以走進去的地方', `${cell('世界與美術', '地方（可以走進去的地圖）', 2)} 處`]];
  return `${table(['內容', '數量'], rows)}\n\n${version} 版的數字，由 \`bun run stats\` 更新。完整統計見 [docs/stats.md](docs/stats.md)。`;
}
const MARKS = ['<!-- 統計開始 -->', '<!-- 統計結束 -->'] as const;
export const refill = (readme: string, body: string): string => { const a = readme.indexOf(MARKS[0]), b = readme.indexOf(MARKS[1]); if (a < 0 || b < a) throw new Error('README 少了統計的標記'); return `${readme.slice(0, a + MARKS[0].length)}\n${body}\n${readme.slice(b)}`; };
if (import.meta.main) {
  const full = stats(), readme = `${root}/README.md`; writeFileSync(`${root}/docs/stats.md`, full);
  writeFileSync(readme, refill(readFileSync(readme, 'utf-8'), brief(full))); console.log('docs/stats.md 與 README 的數字已更新');
}
