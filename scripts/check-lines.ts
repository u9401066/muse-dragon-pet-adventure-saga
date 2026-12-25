#!/usr/bin/env bun
/** 列出可疑的台詞（docs/dialogue.md）：bun run lines [檔案…]；不給檔案就檢查全部劇本，只印每份的數量 */
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';

const TICS: readonly [string, RegExp][] = [
  ['不是A是B', /不是[^。！？]{1,14}[，。](?:而)?是/],
  ['沒有A只有B', /沒有[^。！？]{1,12}[，。]只(?:有|剩)/],
  ['不知道自己', /[牠它]不知道自己/],
  ['半句話', /……[^。！？]{1,8}[。]$/],
  ['比喻連用', /像[^。！？]*[。！？][^。]*像/],
];
const pieces = (t: string) => t.split(/[。！？…—]+/).map((s) => s.replace(/[「」『』\s，、]/g, '')).filter(Boolean);

export function suspects(text: string, spoken: boolean): string[] {
  const p = pieces(text), found = TICS.filter(([, re]) => re.test(text)).map(([name]) => name);
  if (spoken && p.length >= 2 && p.filter((s) => s.length <= 5).length >= 2) found.push('碎句');
  if (spoken && p.length === 1 && p[0]!.length <= 4) found.push('太短');
  if (text.length > 90) found.push('太長');
  return found;
}

if (import.meta.main) {
  const given = process.argv.slice(2), files = given.length ? given : ['story', 'quests', 'roads'].flatMap((d) => [...new Glob(`src/content/${d}/*.json`).scanSync()]).sort();
  let lines = 0, bad = 0;
  for (const f of files) {
    const { nodes, title } = JSON.parse(readFileSync(f, 'utf-8')) as { title: string; nodes: Record<string, { type: string; speaker?: string; text?: string }> };
    let here = 0;
    for (const [id, n] of Object.entries(nodes)) {
      if ((n.type !== 'line' && n.type !== 'narration') || !n.text) continue;
      lines++;
      const s = suspects(n.text, n.type === 'line');
      if (!s.length) continue;
      here++;
      if (given.length) console.log(`${id}\t${n.speaker ?? '旁白'}\t[${s.join('、')}]\t${n.text}`);
    }
    bad += here;
    if (!given.length && here) console.log(`${String(here).padStart(3)} ${title}（${f.split('/').at(-1)}）`);
  }
  console.log(`${files.length} 份，${lines} 格，可疑 ${bad} 格`);
}
