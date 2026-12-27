#!/usr/bin/env bun
/**
 * 那條龍一律叫「小龍」。「幼龍」只留給成長階段的名稱（docs/dragon-name.md）。
 *
 *   bun run dragon-word          列出還寫著「幼龍」的地方
 *   bun run dragon-word --fix    全部換成「小龍」；合併別的分支以後再跑一次
 *
 * 換完要看它最後列的句子：同一句出現兩次「小龍」，可能分不清是哪一條。
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const OLD = '幼龍', NEW = '小龍';
const root = resolve(import.meta.dir, '..');

/** 整份不看的檔案 */
export const SKIP: readonly (readonly [RegExp, string])[] = [
  [/^(scripts\/dragon-word\.ts|tests\/dragon-word\.smoke\.ts|docs\/dragon-name\.md)$/, '說明這條規則的檔案，要寫得出舊的叫法'],
  [/^AGENTS\.md$/, '協作規範由主人和維護的人改'],
  [/^(CHANGELOG\.md|docs\/(release-[\d.]+|muse-report|codex-review-reply)\.md)$/, '當時的紀錄，照原樣留著'],
  [/^data\/proof\//, '校閱章裡記著換了哪個字'],
  [/^assets\/ref\//, '一次性的稽核與參考，照原樣留著'],
  [/\.patch$/, '舊的修補檔，改了就對不上'],
];

/** 說的是成長階段，不是在叫牠：蛋、幼龍、少年龍、青年龍、成年龍、古龍 */
export const STAGE: readonly RegExp[] = [
  /hatchling[^\n]{0,24}?幼龍/g,
  /蛋(?:\/|、| → )幼龍/g,
  /幼龍(?:，或長大後的| 15\/| 3、|小火苗 → |至|[/／、和與]| → )(?=少年|古龍)/g,
  /幼龍 → 少年龍/g,
  /「幼龍」只當成長階段的名稱/g,
  /'dragon','幼龍'\], \['juvenile'/g,
  // 階段表裡的一格
  /\| 幼龍 \| (?=孵化|1200 × 1024|銀白不變|\d+ \| \d+・)/g,
  /還是幼龍時不出現/g, /幼龍約 1\.3 倍，之後每進化/g, /大於幼龍暫用少年龍/g,
  // 拿階段來比大小、比數值的句子
  /幼龍貼地蹲在希爾薇腳邊，少年龍/g, /幼龍可見約 [\d.]+ 像素，少年龍/g, /幼龍 0\.70 公尺、少年龍/g, /幼龍 \d+ 級和少年龍/g, /幼龍對石磨之牛、少年龍/g,
  /小布旁的幼龍，下排是王國小站的少年龍/g, /希爾薇加幼龍從完整留白/g, /「剛出發」是幼龍/g, /其餘同幼龍/g, /青年龍回頭練習' : '幼龍首次挑戰/g, /幼龍首次挑戰/g, /採幼龍滿三星放龍息/g,
  /變回幼龍/g, /照幼龍重算/g,
  /幼龍不載入少年龍/g, /沿用幼龍備援/g,
];

export const skipped = (file: string): boolean => SKIP.some(([p]) => p.test(file));
/** 該換的「幼龍」在第幾個字 */
export function misused(text: string): number[] {
  if (!text.includes(OLD)) return [];
  const keep = STAGE.flatMap((p) => [...text.matchAll(p)].map((m) => [m.index, m.index + m[0].length] as const));
  return [...text.matchAll(/幼龍/g)].map((m) => m.index).filter((i) => !keep.some(([a, b]) => i >= a && i < b));
}
export const mended = (text: string): string => { const at = new Set(misused(text)); return text.replace(/幼龍/g, (w, i: number) => (at.has(i) ? NEW : w)); };

const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf-8', maxBuffer: 1 << 28 });
/** 有這個字的檔案；圖和聲音不看，還沒加進 git 的新檔也看 */
export function filesWith(): string[] {
  try { return git('-c', 'core.quotepath=off', 'grep', '-lI', '--untracked', '-e', OLD).split('\n').filter((f) => f && !skipped(f)); } catch { return []; }
}
export interface Slip { file: string; line: number; text: string }
export const slipsIn = (file: string, text: string): Slip[] => misused(text).map((i) => ({ file, line: text.slice(0, i).split('\n').length, text: text.slice(Math.max(0, i - 14), i + 16).replace(/\s*\n\s*/g, '／') }));
export const slips = (files: readonly string[] = filesWith()): Slip[] => files.filter((f) => !skipped(f)).flatMap((f) => { let text = ''; try { text = readFileSync(`${root}/${f}`, 'utf-8'); } catch { /* 刪掉的檔案 */ } return slipsIn(f, text); });

if (import.meta.main) {
  const found = slips();
  if (!process.argv.includes('--fix')) {
    for (const s of found) console.log(`${s.file}:${s.line}　${s.text}`);
    console.log(found.length ? `\n還有 ${found.length} 處寫著「${OLD}」。執行 bun run dragon-word --fix 換掉；說的是成長階段，就加進 STAGE` : `✓ 除了成長階段，都寫「${NEW}」`);
    process.exit(found.length ? 1 : 0);
  }
  const twice: string[] = [];
  for (const file of new Set(found.map((s) => s.file))) {
    const was = readFileSync(`${root}/${file}`, 'utf-8'), now = mended(was);
    writeFileSync(`${root}/${file}`, now);
    // 原本就兩種都寫的句子，換完最容易分不清
    if (/^src\/content\//.test(file)) for (const s of was.split(/[。！？\n]/)) if (misused(s).length && s.includes(NEW)) twice.push(`${file}　${mended(s).trim().slice(0, 120)}`);
  }
  console.log(`✓ 換了 ${found.length} 處`);
  if (twice.length) console.log(`\n這幾句換完有兩個「${NEW}」，請看一眼分不分得清：\n${twice.join('\n')}`);
}
