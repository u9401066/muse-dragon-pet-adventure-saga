/** 模組依賴方向（ARCHITECTURE.md「目錄結構與模組」）：規則層不准碰畫面，執行期不准循環引用 */
import { expect, test } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const files = [...new Glob('src/**/*.{ts,tsx}').scanSync('.')].filter((f) => !f.endsWith('.d.ts')).sort();
const source = new Map(files.map((f) => [f, readFileSync(f, 'utf-8')]));
const RANK: Record<string, number> = { content: 0, engine: 1, save: 2, ui: 3, host: 4 };
const layer = (f: string): string => f.split('/')[1]!;
/** 一個檔案引用的本地檔；types 為 true 時連純型別引用也算 */
const uses = (f: string, types: boolean): string[] => [...source.get(f)!.matchAll(/^(?:import|export)( type)?[^'"]*?from ['"](\.[^'"]+)['"]/gm)].filter((m) => types || !m[1]).map((m) => join(dirname(f), m[2]!));

test('左邊的模組不引用右邊的模組', () => {
  const wrong = files.flatMap((f) => uses(f, true).filter((g) => source.has(g) && RANK[layer(g)]! > RANK[layer(f)]! && g !== 'src/save/types.ts').map((g) => `${f} → ${g}`));
  expect(wrong).toEqual([]);
});

test('規則、存檔與內容不引用美術資料夾', () => {
  const wrong = files.filter((f) => ['engine', 'save', 'content'].includes(layer(f))).flatMap((f) => uses(f, true).filter((g) => g.startsWith('assets/')).map((g) => `${f} → ${g}`));
  expect(wrong).toEqual([]);
});

test('執行期沒有循環引用', () => {
  const state = new Map<string, 'open' | 'done'>(), loops: string[] = [];
  const visit = (f: string, path: string[]): void => {
    state.set(f, 'open');
    for (const g of uses(f, false)) {
      if (!source.has(g)) continue;
      if (state.get(g) === 'open') loops.push([...path.slice(path.indexOf(g)), g].join(' → '));
      else if (!state.has(g)) visit(g, [...path, g]);
    }
    state.set(f, 'done');
  };
  for (const f of files) if (!state.has(f)) visit(f, [f]);
  expect(loops).toEqual([]);
});

test('規則與存檔不碰瀏覽器，Phaser 只出現在 ui/world', () => {
  const plain = files.filter((f) => ['engine', 'save', 'content'].includes(layer(f)));
  expect(plain.filter((f) => /(?<![\w'"/-])(window|document|localStorage)\./.test(source.get(f)!))).toEqual([]);
  expect(files.filter((f) => /from ['"]phaser['"]/.test(source.get(f)!) && !f.startsWith('src/ui/world/'))).toEqual([]);
});

test('封面不必等出題程式：主程式碰不到句型與知識卡，只有整包的檔案會帶進來', () => {
  const seen = new Set<string>(), walk = (f: string): void => { if (seen.has(f) || !source.has(f)) return; seen.add(f); for (const g of uses(f, false)) walk(g); };
  walk('src/ui/main-packs.ts');
  expect([...seen].filter((f) => /engine\/(made|hands|loregen|\w+gen-g\d\w*|makers-all)\.ts$|content\/knowledge\.ts$/.test(f))).toEqual([]);
});
