#!/usr/bin/env bun
/**
 * 任務進度與課綱對照：bun run progress，寫入 docs/quest-progress.md（加 --check 只檢查）。
 * 大綱讀 docs/quests-g*.md，完成與否看劇本檔，課綱條目讀 data/curriculum-map.json。
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url).pathname, text = (p: string) => readFileSync(root + p, 'utf-8');
interface Script { questId?: string; chapterId?: string; taleId?: string; title: string; status: string; curriculum?: string[]; needs?: string[]; zone?: string; nodes: Record<string, { type: string; questions?: unknown[] }> }
interface Outline { id: string; title: string; kind: string; chapter: string; codes: string[] }
interface Entry { code: string; subject: string; grade: number; summary: string; via: string }

export const scripts: Script[] = ['story', 'quests', 'roads'].flatMap((d) => readdirSync(`${root}src/content/${d}`).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(text(`src/content/${d}/${f}`)) as Script));
export const entries = JSON.parse(text('data/curriculum-map.json')) as Entry[];
export const codeOf = (c: string): string => c.slice(c.indexOf(' ') + 1);
export const idOf = (s: Script): string => s.questId ?? s.taleId ?? s.chapterId!;
const gradeOf = (s: Script) => Number(/\d/.exec(idOf(s))![0]);
const KIND: Record<string, string> = { M: '主線', L: '長支線', S: '短支線', T: '鎮民故事' };

/** 劇本已改名、大綱還沒跟上的（docs/canon-v5.md 第 2 節：三年級往前移兩年）。大綱改好以後刪掉這一條 */
const RENAMED: Record<string, string> = { 元帥的十六雙靴底: '元帥的十四雙靴底' };

export function outlines(grade: number): Outline[] {
  const out: Outline[] = [];
  let chapter = '';
  // 國一還沒有支線大綱，先讀主線的排幕表
  const file = [`docs/quests-g${grade}.md`, `docs/main-g${grade}.md`].find((f) => existsSync(root + f));
  if (!file) return out;
  for (const part of text(file).split(/^(?=##+ )/m)) {
    const head = /^## (?:\d+\.\s|[一二三四五六七八九]、)(.+)/.exec(part);
    if (head) chapter = head[1]!;
    // 兩種寫法：「#### S5-1-1〈…〉」一份一節，或「- **T5-2-1〈…〉**｜…」一份一行
    for (const item of part.split(/^(?=- \*\*[MLST]\d)/m)) {
      const m = /^(?:#### |- \*\*)([MLST])(\d\S*?)〈(.+?)〉/.exec(item), codes = /課綱：([^｜\n]+)/.exec(item);
      if (m) out.push({ id: m[1]! + m[2]!, title: RENAMED[m[3]!] ?? m[3]!, kind: KIND[m[1]!]!, chapter, codes: codes?.[1]!.trim().split('、') ?? [] });
    }
  }
  return out;
}

const chars = (s: Script) => (JSON.stringify(s.nodes).match(/[\u4e00-\u9fff]/g) ?? []).length;
const row = (...c: (string | number)[]) => `| ${c.join(' | ')} |\n`;
const head = (...c: string[]) => row(...c) + row(...c.map(() => '---'));

export function progress(): string {
  let out = '# 任務進度與課綱對照\n\n自動產生，請勿手改：`bun run progress`。大綱在 `quests-g3.md`、`quests-g4.md`、`quests-g5.md`、`quests-g6.md`，課綱條目在 `data/curriculum-map.json`。含劇情祕密，不放進遊戲。\n\n**給寫手：** 從「還沒寫的大綱」領任務，寫完跑 `bun run quests`（觸發、擺放、課綱）和 `bun run progress`。\n';
  for (const grade of [3, 4, 5, 6, 7]) {
    const list = outlines(grade), done = new Map(scripts.filter((s) => gradeOf(s) === grade && s.status !== 'draft').map((s) => [s.title, s]));
    out += `\n## ${['三年級', '四年級', '五年級', '六年級', '國一'][grade - 3]}\n\n${head('章節', '主線', '長支線', '短支線', '鎮民故事')}`;
    for (const ch of new Set(list.map((o) => o.chapter))) out += row(ch, ...Object.values(KIND).map((k) => { const all = list.filter((o) => o.chapter === ch && o.kind === k); return `${all.filter((o) => done.has(o.title)).length} / ${all.length}`; }));
    out += `\n### 連續任務\n\n${head('任務', '接在誰後面', '字數', '閱讀題')}`;
    const byId = new Map(scripts.map((s) => [idOf(s), s.title]));
    for (const s of done.values()) { const prev = (s.needs ?? []).filter((n) => n.startsWith('done:')).map((n) => byId.get(n.split(':')[1]!) ?? n); if (prev.length) out += row(`〈${s.title}〉`, prev.map((t) => `〈${t}〉`).join('、'), chars(s), Object.values(s.nodes).reduce((n, k) => n + (k.questions?.length ?? 0), 0)); }
    // 課綱：一個條目可能放在好幾個地方，合併成一條
    const mine = [...new Map(entries.filter((e) => e.grade === grade).map((e) => [`${e.subject} ${e.code}`, e])).values()];
    const live = new Set([...done.values()].flatMap((s) => (s.curriculum ?? []).map(codeOf))), plan = new Set(list.flatMap((o) => o.codes.map(codeOf)));
    out += `\n### 課綱涵蓋\n\n「已寫」＝有完成的任務用到；「有大綱」＝排進大綱、還沒寫；「沒排到」＝目前只靠題庫戰鬥、書庫或聽寫練習。只算任務，不算戰鬥題。\n\n${head('科目', '條目', '已寫', '有大綱', '沒排到')}`;
    for (const sub of new Set(mine.map((e) => e.subject))) { const a = mine.filter((e) => e.subject === sub), w = a.filter((e) => live.has(e.code)).length, p = a.filter((e) => !live.has(e.code) && plan.has(e.code)).length; out += row(sub, a.length, w, p, a.length - w - p); }
    const rest = mine.filter((e) => !live.has(e.code) && !plan.has(e.code));
    out += `\n<details><summary>沒排到的 ${rest.length} 條</summary>\n\n${rest.map((e) => `- ${e.subject} \`${e.code}\`：${e.summary}（目前靠${e.via}）`).join('\n')}\n\n</details>\n`;
    const todo = list.filter((o) => !done.has(o.title));
    out += `\n### 還沒寫的大綱（${todo.length} 份）\n\n${head('編號', '任務', '種類', '章節', '課綱')}`;
    for (const o of todo) out += row(o.id, `〈${o.title}〉`, o.kind, o.chapter, o.codes.join('、'));
  }
  return out;
}

if (import.meta.main) {
  const path = `${root}docs/quest-progress.md`, now = progress();
  if (!process.argv.includes('--check')) { writeFileSync(path, now); console.log('docs/quest-progress.md 已更新'); }
  else if (readFileSync(path, 'utf-8') !== now) { console.error('docs/quest-progress.md 過期了，請執行 bun run progress'); process.exit(1); }
}
