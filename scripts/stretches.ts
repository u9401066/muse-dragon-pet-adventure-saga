#!/usr/bin/env bun
/**
 * 連續閱讀量測：bun run stretches。列出每一段連著讀的旁白與對話有多少字，寫進 docs/long-reading.md。
 * 一段從停下來的地方之後開始，到下一個選擇、殘卷、推理關、戰鬥、小說頁、結局，或要走去下一個地方為止。
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { StoryNode } from '../src/content/schema.ts';
import { flows } from '../src/engine/retell.ts';
import '../src/ui/packs-all.ts';
import { quests, scriptOf, tales, zones, type Script } from '../src/ui/content.ts';
import { zh } from './volume.ts';

/** 一段的字數：低於 low 就被打斷太早，高於 high 就太久沒有事做。中間的 goal 是寫新稿的目標 */
export const RANGE = { low: 100, goal: [300, 800], high: 1200 } as const;
type Stop = Exclude<StoryNode['type'], 'narration' | 'line' | 'branch'> | 'walk';
const STOP: Record<Stop, string> = { choice: '選擇', passage: '殘卷與題目', testify: '對證', order: '排順序', mend: '拼信', recall: '填回名字', write: '自己寫一句', battle: '戰鬥', tale: '小說頁', ending: '結局', close: '闔書', walk: '走去下一個地方' };
/** 小說頁和結局也是在讀，不算打斷 */
const reads = (s: Stop) => s === 'tale' || s === 'ending' || s === 'close';

export interface Stretch { ids: string[]; chars: number; stop: Stop }
/** 分岔的兩邊都走。同一段從不同的地方接進來，只算一次 */
export function stretches({ nodes, beats }: Pick<Script, 'nodes' | 'beats'>): Stretch[] {
  const out = new Map<string, Stretch>(), begun = new Set<string>();
  const start = (at: string, until: string | undefined): void => {
    if (begun.has(`${at}/${until}`)) return;
    begun.add(`${at}/${until}`);
    const go = (id: string, ids: string[]): void => {
      const node = id === until ? undefined : nodes[id];
      if (node?.type === 'branch') { go(node.then, ids); go(node.else, ids); return; }
      if (flows(node) && !ids.includes(id)) return go(node.next, [...ids, id]);
      if (ids.length) out.set(ids.join(), { ids, chars: ids.reduce((n, i) => n + zh((nodes[i] as { text: string }).text), 0), stop: node ? node.type as Stop : 'walk' });
      if (!node || node.type === 'ending') return;
      if (node.type === 'choice') for (const o of node.options) start(o.next, until); else if (!flows(node)) start(node.next, until);
    };
    go(at, []);
  };
  for (const b of beats) start(b.at, b.until);
  return [...out.values()];
}

const row = (...c: (string | number)[]) => `| ${c.join(' | ')} |\n`, head = (...c: string[]) => row(...c) + row(...c.map(() => '---'));
export function report(): string {
  const list = [
    ...zones.map((z) => ({ kind: '主線', grade: z.home ? 0 : z.grade, id: z.story })),
    ...quests.map((q) => ({ kind: q.thread === 'main' ? '主線' : '支線', grade: q.grade, id: q.questId })),
    ...tales.map((t) => ({ kind: '路邊故事', grade: t.grade, id: t.taleId })),
  ].map((s) => ({ ...s, title: scriptOf(s.id).title, all: stretches(scriptOf(s.id)) })).sort((a, b) => a.kind.localeCompare(b.kind) || a.grade - b.grade || a.id.localeCompare(b.id));
  const mid = (n: number[]) => [...n].sort((a, b) => a - b)[n.length >> 1] ?? 0, pick = (f: (s: Stretch) => boolean) => list.flatMap((s) => s.all.filter(f).map((x) => ({ ...s, ...x })));
  const cut = (s: Stretch) => s.chars < RANGE.low && !reads(s.stop), long = pick((s) => s.chars > RANGE.high).sort((a, b) => b.chars - a.chars), short = pick(cut);
  let out = `# 連續閱讀的份量\n\n自動產生，請勿手改：\`bun run stretches\`。含劇情代號，不放進遊戲。\n\n主人希望孩子長閱讀，所以**看字數，不看句數**：一段大約 ${RANGE.goal.join('–')} 字，之後有一件事要孩子想或做。這份只量測，不代表劇本已經要改；要改的時候一段一段人工處理，不刪劇情。\n\n- **一段**：連著的旁白與對話，到下一個選擇、殘卷、推理關、戰鬥、小說頁、結局，或要走去下一個地方為止。遊戲裡排在同一頁（\`story-format.md\`「連讀頁」）。\n- 字數只算中文字，不算標點與英文。分岔的兩邊各算一段。\n- 小說頁與結局也是在讀，前面不到 ${RANGE.low} 字不算被打斷，只列在總表。\n`;
  out += `\n## 總表\n\n${head('種類', '年級', '劇本', '段數', '中位數（字）', '最長（字）', `${RANGE.goal.join('–')} 字`, `超過 ${RANGE.high} 字`, `不到 ${RANGE.low} 字就被打斷`, `不到 ${RANGE.low} 字，接小說頁或結局`)}`;
  for (const key of new Set(list.map((s) => `${s.kind}/${s.grade}`))) {
    const mine = list.filter((s) => `${s.kind}/${s.grade}` === key), all = mine.flatMap((s) => s.all), n = all.map((s) => s.chars), [kind, grade] = key.split('/');
    out += row(kind!, grade === '0' ? '序章' : grade === '7' ? '國一' : grade!, mine.length, n.length, mid(n), Math.max(0, ...n), n.filter((c) => c >= RANGE.goal[0] && c <= RANGE.goal[1]).length, n.filter((c) => c > RANGE.high).length, all.filter(cut).length, all.filter((s) => s.chars < RANGE.low && reads(s.stop)).length);
  }
  const line = (s: (typeof long)[number]) => row(`〈${s.title}〉`, `\`${s.id}\``, s.ids.length > 1 ? `\`${s.ids[0]}\`→\`${s.ids.at(-1)}\`` : `\`${s.ids[0]}\``, s.ids.length, s.chars, STOP[s.stop]);
  const cols = head('劇本', '代號', '從哪一格到哪一格', '句數', '字數', '後面接');
  out += `\n## 超過 ${RANGE.high} 字（${long.length} 段）\n\n${long.length ? cols + long.map(line).join('') : '目前沒有。\n'}`;
  out += `\n## 每一份主線最長的一段\n\n${cols}${list.filter((s) => s.kind === '主線' && s.all.length).map((s) => line({ ...s, ...s.all.reduce((a, b) => (b.chars > a.chars ? b : a)) })).join('')}`;
  out += `\n## 不到 ${RANGE.low} 字就被打斷（${short.length} 段）\n\n${head('後面接', '段數')}${Object.entries(STOP).filter(([k]) => !reads(k as Stop)).map(([k, t]) => row(t, short.filter((s) => s.stop === k).length)).join('')}`;
  for (const kind of new Set(short.map((s) => s.kind))) out += `\n<details><summary>${kind}（${short.filter((s) => s.kind === kind).length} 段）</summary>\n\n${cols}${short.filter((s) => s.kind === kind).map(line).join('')}\n</details>\n`;
  return out;
}

if (import.meta.main) { writeFileSync(resolve(import.meta.dir, '../docs/long-reading.md'), report()); console.log('docs/long-reading.md 已更新'); }
