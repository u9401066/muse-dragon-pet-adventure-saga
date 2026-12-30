#!/usr/bin/env bun
/**
 * 程式引用圖：誰會進到遊戲裡、誰只有測試或工具在用、誰沒有人用。
 * `bun run modules` 印出整理表；加上檔案路徑則說明那個檔被誰用到。
 * `bun run modules --review` 另外量測分包、跨層與純型別引用。詳見 docs/module-review085.md。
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

/** 由底層往上列。掃描報告與提交檢查用同一份規則，舊存檔型別的例外仍分開列。 */
export const LAYERS = ['content', 'engine', 'save', 'ui', 'host'];
const layer = (f: string) => f.startsWith('src/') ? f.split('/')[1]! : f.split('/')[0]!;
export function upwardLink(source: string, target: string) {
  if (!source.startsWith('src/')) return false;
  const a = LAYERS.indexOf(layer(source)), b = LAYERS.indexOf(layer(target));
  return a >= 0 && (a < b || a <= LAYERS.indexOf('save') && layer(target) === 'assets');
}

// 走過中間的美術共用檔，找出第一次回到場景的引用。只列最短路徑，便於查找接縫。
function pathsTo(g: Graph, roots: string[], stop: (file:string)=>boolean) {
  const queue = roots.map(f => [f]), seen = new Set(roots), paths: string[][] = [];
  for (const chain of queue) {
    const f = chain.at(-1)!;
    if (stop(f)) { paths.push(chain); continue; }
    for (const t of g.get(f) ?? []) {
      if (seen.has(t)) continue;
      seen.add(t);
      queue.push([...chain,t]);
    }
  }
  return paths;
}

/** 這些繪製模組由場景提供查詢，不應透過其他檔案又把場景載回來。 */
const roadParts = ['surface','bends','land-use','tread','verge','shoulder','meadow']
  .map(name => 'assets/map/road051/'+name+'.ts');
export function roadBoundaries(g: Graph) {
  return {
    missing: roadParts.filter(f => !g.has(f)),
    reverse: pathsTo(g, roadParts, f => /^(src\/(ui|host)|assets\/ref)\//.test(f)),
  };
}

type RecordLink = (file: string, target: string, dynamic: boolean) => void;
export function graph(record?: RecordLink): Graph {
  const ts = new Bun.Transpiler({ loader: 'ts' }), tsx = new Bun.Transpiler({ loader: 'tsx' }), out = new Map<string, readonly string[]>();
  const files = ['src', 'assets', 'scripts', 'tests', 'daemon'].flatMap((d) => [...new Glob(`${d}/**/*.{ts,tsx,css}`).scanSync('.')]).filter((f) => !f.endsWith('.d.ts')).sort();
  for (const file of files) {
    const text = readFileSync(file, 'utf-8');
    const imports = file.endsWith('.css') ? [...text.matchAll(/@import\s+(?:url\()?['"]([^'"]+)/g)].map((m) => ({path:m[1]!, kind:'css'})) : (file.endsWith('x') ? tsx : ts).scanImports(text.replace(/^#!.*/, ''));
    const names = new Set<string>();
    for (const {path,kind} of imports) {
      if (!path.startsWith('.') || !isCode(path)) continue;
      const target = join(dirname(file),path);
      names.add(target);
      record?.(file,target,kind==='dynamic-import');
    }
    out.set(file, [...names]);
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

// 額外的語法樹只在人工盤點時讀；提交檢查與一般查詢仍走上面的快速掃描。
async function review() {
  const ts = await import('typescript');
  const fixed = new Map<string,string[]>(), lazy = new Map<string,string[]>(), types = new Map<string,string[]>();
  const add = (map: Map<string,string[]>, f: string, t: string) => {
    const row = map.get(f) ?? [];
    if (!row.includes(t)) row.push(t);
    map.set(f,row);
  };
  const g = graph((f,t,dynamic) => add(dynamic ? lazy : fixed,f,t));
  const game = reach(g,ENTRIES), files = [...game].sort();
  const bodies = new Map<string,string[]>(), indirect: string[] = [];
  for (const file of g.keys()) {
    if (!fixed.has(file)) fixed.set(file,[]);
    if (file.endsWith('.css')) continue;
    const src = ts.createSourceFile(file,readFileSync(file,'utf8'),ts.ScriptTarget.Latest);
    const visit = (node: import('typescript').Node): void => {
      // 同一對檔案若也有一般引用，計入執行期。保留 typeof import() 與整組具名型別匯入。
      const spec = ts.isImportDeclaration(node) || ts.isExportDeclaration(node) ? node.moduleSpecifier :
        ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) ? node.argument.literal : undefined;
      if (spec && ts.isStringLiteral(spec) && spec.text.startsWith('.') && isCode(spec.text)) {
        const target = join(dirname(file),spec.text);
        if (!g.get(file)!.includes(target)) add(types,file,target);
      }
      if (ts.isCallExpression(node) && node.expression.kind===ts.SyntaxKind.ImportKeyword &&
          (!node.arguments[0] || !ts.isStringLiteralLike(node.arguments[0]))) indirect.push(file);
      if (game.has(file) && ts.isFunctionDeclaration(node) && node.name && node.body) {
        const text = node.body.getText(src);
        if (text.length>=120) add(bodies,text,file+'#'+node.name.text);
      }
      ts.forEachChild(node,visit);
    };
    visit(src);
  }
  const entries = ENTRIES.map(file => ({file, static:reach(fixed,[file]).size, all:reach(g,[file]).size}));
  const count = (values: string[]) => {
    const tally = new Map<string,number>();
    for (const v of values) tally.set(v,(tally.get(v) ?? 0)+1);
    return Object.fromEntries([...tally].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])));
  };
  const links = (map: Graph, sources = files) => sources.flatMap(f => (map.get(f) ?? []).map(t => [f,t] as const));
  const all = links(g), tagged = links(types), areas = (edges: typeof all) =>
    count(edges.filter(([f,t]) => layer(f)!==layer(t)).map(([f,t]) => layer(f)+' → '+layer(t)));
  const top = (values: string[]) => Object.fromEntries(Object.entries(count(values)).slice(0,12));
  const sources = [...g.keys()].filter(f => f.startsWith('src/'));
  const upward = (map: Graph) => links(map,sources).filter(([f,t]) => upwardLink(f,t));
  const exceptions = (map: Graph) => upward(map).filter(([,t]) => t==='src/save/types.ts');
  const reverse = all.filter(([f,t]) => layer(f)==='assets' && layer(t)==='ui');
  const art = files.filter(f => layer(f)==='assets');
  const pack = reach(fixed,[ENTRIES[0]!]);
  console.log(JSON.stringify({
    scanned:g.size, game:files.length, byLayer:count(files.map(layer)), artDirs:new Set(art.map(dirname)).size,
    entries, staticLinks:links(fixed).length, dynamic:links(lazy), nonLiteral:indirect.filter(f=>game.has(f)),
    runtime:all.length, typeOnly:tagged.length, crossRuntime:areas(all), crossTypeOnly:areas(tagged),
    loops:loops(g,game), missing:[...all,...tagged].filter(([,t]) => !g.has(t)),
    upward:[...upward(g),...upward(types)].filter(([,t]) => t!=='src/save/types.ts'),
    saveExceptions:{runtime:exceptions(g), typeOnly:exceptions(types).length},
    refs:files.filter(f=>f.startsWith('assets/ref/')), staticWorld:[...pack].filter(f=>f.startsWith('src/ui/world/')),
    mostDependencies:top(all.map(([f])=>f)), mostUsers:top(all.map(([,t])=>t)), mostTypeUsers:top(tagged.map(([,t])=>t)),
    layers:LAYERS, road:roadBoundaries(g),
    coverToGround:pathsTo(fixed,[ENTRIES[0]!],f=>f==='src/ui/world/land.ts'),
    artUsesUI:reverse, duplicates:[...bodies.values()].filter(row=>row.length>1),
  },null,2));
}

if (import.meta.main && process.argv[2]==="--review") {
  await review();
} else if (import.meta.main) {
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
