#!/usr/bin/env bun
/**
 * 封面小字型要有哪些字：整套字型還沒到以前，孩子就會看到的畫面（docs/packs.md「先用封面那一份」）。
 * 改了這些畫面的字、地名或開頭的故事，要重跑：
 *   bun run scripts/fonts/cover-text.ts && uv run --no-project --with fonttools --with brotli python scripts/fonts/cover.py
 * 忘了跑，tests/cover-font.smoke.ts 會擋。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import ts from 'typescript';
import { files as stories } from '../../src/content/story/index.ts';
import { homeZone, zones } from '../../src/ui/content.ts';
import { GAME } from '../../src/ui/game.ts';
import { SHOTS } from '../../src/ui/Opening.tsx';
import { SAY } from '../boot.ts';

export const COVER_TEXT = 'src/ui/fonts/cover.txt';
/** 這些檔裡給人看的字全部要有。加了新的封面頁、提示或設定，就把檔名加進來 */
export const SCREENS = {
  封面: ['src/ui/Title.tsx', 'src/ui/Opening.tsx', 'src/ui/Outside.tsx', 'src/ui/version.ts', 'src/ui/met.ts', 'src/engine/growth.ts', 'assets/gentle/Control.tsx'],
  搬存檔: ['src/ui/Carry.tsx', 'src/ui/Take.tsx', 'src/save/carry.ts'],
  載入與更新: ['src/ui/Renewed.tsx', 'src/ui/Late.tsx', 'src/ui/world-door.ts', 'src/ui/inside-door.tsx', 'src/ui/part.ts', 'src/ui/edition.ts', 'src/ui/useNotice.ts', 'src/ui/Sheets.tsx', 'src/ui/fetched.tsx'],
  // 「還沒送到」的紙條會把原因照印出來，所以丟出原因的檔也要算
  出錯: ['src/ui/Safe.tsx', 'src/ui/mishaps.ts', 'src/ui/packs.ts', 'assets/runtime/steady.ts', 'assets/runtime/media.ts'],
  設定第一層: ['src/ui/panels.ts', 'src/ui/Settings.tsx', 'src/ui/desk.ts', 'src/ui/StillChoice.tsx', 'assets/map/daylight/SkyChoice.tsx', 'src/ui/world/fx/RichChoice.tsx'],
} as const;
/** 程式算出來的日期，和標點 */
const EXTRA = '年月日時分上午下午凌晨早中晚上星期第本、。，；：？！…—－～・·「」『』《》〈〉（）＋‘’“”';

/** 一個程式檔裡的字串和畫面文字；註解不算 */
export function shownIn(file: string): string {
  const out: string[] = [], source = ts.createSourceFile(file, readFileSync(`${import.meta.dir}/../../${file}`, 'utf8'), ts.ScriptTarget.Latest, false, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const walk = (n: ts.Node): void => {
    if (ts.isStringLiteral(n) || ts.isJsxText(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) out.push(n.text);
    ts.forEachChild(n, walk);
  };
  walk(source);
  return out.join('');
}
type Chapter = { chapterId: string; title: string; startNode: string; cast?: Record<string, string>; nodes: Record<string, { type: string; next?: unknown }> };
/** 新開一本，從第一頁讀到第一次要選以前：題名、旁白、對話、說話的人，還有要選的那幾句 */
export function firstPages(): string {
  const story = (stories as readonly Chapter[]).find((s) => s.chapterId === homeZone.story)!, out = [story.title, ...Object.values(story.cast ?? {})];
  for (let id: string | undefined = story.startNode, n = 0; id && n < 40; n++) {
    const node: Chapter['nodes'][string] = story.nodes[id]!;
    out.push(JSON.stringify(node));
    id = node.type !== 'choice' && typeof node.next === 'string' ? node.next : undefined;
  }
  return out.join('');
}
export const screens = (): Record<string, string> => ({
  ...Object.fromEntries(Object.entries(SCREENS).map(([name, files]) => [name, files.map(shownIn).join('')])),
  書名與地名: GAME.name + GAME.tagline + zones.map((z) => z.name).join(''),
  還沒載好: Object.values(SAY).join(''),
  開場: SHOTS.map((s) => s.say + (s.words ?? []).map((w) => w.text).join('')).join(''),
  第一頁: firstPages(),
  日期與標點: EXTRA,
});
export const coverChars = (): string[] => [...new Set([...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), ...Object.values(screens()).join('')])].filter((c) => !/[\p{C}\u3000]/u.test(c)).sort();

if (import.meta.main) {
  const chars = coverChars();
  writeFileSync(`${import.meta.dir}/../../${COVER_TEXT}`, `${chars.join('')}\n`);
  console.log(`${COVER_TEXT}：${chars.length} 字`);
}
