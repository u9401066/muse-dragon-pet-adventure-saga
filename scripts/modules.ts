#!/usr/bin/env bun
/**
 * 程式引用圖：誰會進到遊戲裡、誰只有測試或工具在用、誰沒有人用。
 * `bun run modules` 印出整理表；加上檔案路徑則說明那個檔被誰用到。
 * tests/architecture.smoke.ts 用同一份計算守住界線。
 */
import { Glob } from 'bun';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** 遊戲真正的入口：分包版、單檔版、Muse space */
export const ENTRIES = ['src/ui/main-packs.ts', 'src/ui/main-single.ts', 'src/host/server.ts'];
/** 執行時的引用，不含純型別。只收 repo 裡的程式與樣式 */
export type Graph = ReadonlyMap<string, readonly string[]>;

const isTest = (f: string): boolean => /^tests\/|\.(smoke|edge|test)\.tsx?$/.test(f);
const isCode = (f: string): boolean => /\.(tsx?|css)$/.test(f);

export function graph(): Graph {
  const ts = new Bun.Transpiler({ loader: 'ts' }), tsx = new Bun.Transpiler({ loader: 'tsx' }), out = new Map<string, readonly string[]>();
  const files = ['src', 'assets', 'scripts', 'tests', 'daemon'].flatMap((d) => [...new Glob(`${d}/**/*.{ts,tsx,css}`).scanSync('.')]).filter((f) => !f.endsWith('.d.ts')).sort();
  for (const file of files) {
    const text = readFileSync(file, 'utf-8');
    const names = file.endsWith('.css') ? [...text.matchAll(/@import\s+(?:url\()?['"]([^'"]+)/g)].map((m) => m[1]!) : (file.endsWith('x') ? tsx : ts).scanImports(text.replace(/^#!.*/, '')).map((i) => i.path);
    out.set(file, [...new Set(names.filter((n) => n.startsWith('.')).map((n) => join(dirname(file), n)).filter(isCode))]);
  }
  return out;
}

/** 從這些檔案出發，一路引用得到的全部檔案 */
export function reach(g: Graph, from: readonly string[]): Set<string> {
  const seen = new Set<string>(), todo = [...from];
  while (todo.length) {
    const f = todo.pop()!;
    if (seen.has(f) || !g.has(f)) continue;
    seen.add(f);
    todo.push(...g.get(f)!);
  }
  return seen;
}

/** 循環引用，每一圈由字母順序最前面的檔案開頭 */
export function loops(g: Graph, files: Iterable<string>): string[] {
  const inside = new Set(files), state = new Map<string, 'open' | 'done'>(), out = new Set<string>();
  const visit = (f: string, path: string[]): void => {
    state.set(f, 'open');
    for (const next of g.get(f) ?? []) {
      if (!inside.has(next)) continue;
      if (state.get(next) === 'open') {
        const ring = path.slice(path.indexOf(next)), at = ring.indexOf([...ring].sort()[0]!);
        out.add([...ring.slice(at), ...ring.slice(0, at), ring[at]!].join(' → '));
      } else if (!state.has(next)) visit(next, [...path, next]);
    }
    state.set(f, 'done');
  };
  for (const f of [...inside].sort()) if (!state.has(f)) visit(f, [f]);
  return [...out];
}

if (import.meta.main) {
  const g = graph(), game = reach(g, ENTRIES), all = [...g.keys()];
  const tools = reach(g, all.filter((f) => /^(scripts|daemon)\//.test(f))), tested = reach(g, all.filter(isTest));
  const kind = (f: string): string => (game.has(f) ? '遊戲' : isTest(f) ? '測試' : tools.has(f) ? '工具' : tested.has(f) ? '只有測試在用' : '沒有人引用');
  const lines = (fs: string[]): number => fs.reduce((n, f) => n + readFileSync(f, 'utf-8').split('\n').length - 1, 0);
  const asked = process.argv.slice(2);
  if (asked.length) {
    for (const f of asked) {
      if (!existsSync(f) || !g.has(f)) { console.log(`${f}：找不到這個程式檔`); continue; }
      console.log(`${f}（${kind(f)}）\n  用到：${g.get(f)!.join('、') || '無'}\n  被用：${all.filter((o) => g.get(o)!.includes(f)).join('、') || '無'}`);
    }
  } else {
    const mine = all.filter((f) => f.startsWith('assets/')), kinds = ['遊戲', '工具', '測試', '只有測試在用', '沒有人引用'];
    for (const k of kinds) { const fs = mine.filter((f) => kind(f) === k); console.log(`${k}\t${fs.length} 檔\t${lines(fs)} 行`); }
    console.log('\n執行時沒有人引用的程式。可能是手動工具，或只借型別；刪除前先看同一夾的 README：');
    for (const f of [...mine, ...all.filter((f) => f.startsWith('src/'))].filter((f) => kind(f) === '沒有人引用')) console.log('  ' + f);
    console.log(`\n遊戲裡的循環引用：\n  ${loops(g, game).join('\n  ') || '無'}`);
  }
}
