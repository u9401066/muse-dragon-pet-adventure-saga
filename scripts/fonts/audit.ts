/** 靜態字型盤點。只判斷明寫的字型來源，實際載入與缺字仍需在裝置上檢查。 */
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';

const cwd = `${import.meta.dir}/../..`;
const read = (path: string) => readFileSync(`${cwd}/${path}`, 'utf8');
const list = (pattern: string) => [...new Glob(pattern).scanSync({ cwd })].sort();
const css = read('src/ui/game.css');
const roles = new Map<string, string>();
for (const match of css.matchAll(/--([\w-]+):\s*([^;{}]+);/g)) {
  if (/Game'|Song Text|Moe Li|Andika|Georgia|monospace|BiauKai/.test(match[2]!)) roles.set(match[1]!, match[2]!);
}
const counts = new Map<string, number>();
const entries: string[] = [];
const findings: string[] = [];
const missing = new Set<string>();
const files = list('{src,assets,scripts}/**/*.{css,tsx,ts,jsx,js,html,svg,mjs,cjs}');
for (const file of files) {
  if (file === 'scripts/fonts/audit.ts' || /\.(?:smoke|edge|d)\.ts$/.test(file)) continue;
  const source = read(file).replace(/\/\*[\s\S]*?\*\//g, s => s.replace(/[^\n]/g, ' '));
  const lines = source.split('\n');
  const record = (line: number, kind: string, status: string, value: string) => {
    const row = `${file}:${line}  ${kind}  ${status}  ${value.slice(0, 120)}`;
    entries.push(row);
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
    if (status === '寫死' || status === '待查' || status === '變數未定義') findings.push(row);
  };
  const style = /\.(css|html)$/.test(file);
  // CSS 速記中的 clamp()、var() 與後備字型都可能含逗號，需一路取到宣告結尾。
  const pattern = style
    ? /\b(font-family|font)\s*:\s*([^;}]+)/g
    : /(\.font(?:Family)?\s*=|\b(?:font-family|fontFamily|font)\s*:|\b(?:font-family|fontFamily)\s*=)\s*("[^"]*"|'[^']*'|`[^`]*`|[^;{},]+)/g;
  for (const [i, line] of lines.entries()) {
    for (const m of line.matchAll(pattern)) {
      const key = m[1]!, value = m[2]!.trim();
      if (value === 'string' || /@font-face\s*\{[^}]*$/.test(line.slice(0, m.index))) continue;
      const kind = style ? 'CSS' : key.startsWith('.') ? 'Canvas／DOM' : key.startsWith('font-family') ? 'SVG／HTML' : '行內／Phaser';
      // --t 是遊戲設定的字級倍率。
      const names = [...value.matchAll(/var\(\s*--([\w-]+)|mapFont\(['"]([\w-]+)/g)].map(v => v[1] ?? v[2]!).filter(n => n !== 't');
      const unknown = names.filter(name => !roles.has(name));
      const status = unknown.length ? '變數未定義' : names.length ? '共用' : /^(inherit|unset)$/.test(value) ? '繼承'
        : style || /^(?:['"]|`[^$]*`)|serif|system-ui|monospace|Georgia|Game|Song Text|Moe Li/.test(value) ? '寫死' : '待查';
      if (unknown.length) missing.add(`${file}:${i + 1} --${unknown.join(' --')}`);
      record(i + 1, kind, status, value);
    }
    for (const m of line.matchAll(/\.(?:fillText|strokeText|add\.text)\(|<text\b|new FontFace\(/g)) {
      record(i + 1, '繪字／登記', '待查', m[0]);
    }
  }
}

// 題目附圖由 img 載入，無法繼承網頁 CSS。統計有文字的圖，避免逐筆列出相同宣告。
const figures = new Map<string, number>();
let han = 0;
for (const path of list('data/questions/**/*.json')) {
  const { questions } = JSON.parse(read(path)) as { questions?: { figure?: string }[] };
  for (const { figure } of questions ?? []) {
    if (!figure || !/<text\b/.test(figure)) continue;
    const family = /<svg\b[^>]*\bfont-family=["']([^"']+)/.exec(figure)?.[1] ?? '未指定';
    figures.set(family, (figures.get(family) ?? 0) + 1);
    if (/<text\b[^>]*>[^<]*\p{Script=Han}/u.test(figure)) han++;
  }
}

console.log('根元素字型（src/ui/game.css）');
for (const [name, value] of roles) console.log(`--${name}  ${value}`);
console.log('\n明寫字型或繪字位置（同一處可能含多種操作）');
for (const [kind, count] of counts) console.log(kind, count);
console.log('\n題庫獨立 SVG（有文字的圖，依根元素字型）');
for (const [family, count] of figures) console.log(family, count);
console.log('其中含漢字', han);
console.log('\n檢查位置（含工具與獨立預覽）。繪字須回查上層樣式或畫布狀態。');
for (const row of process.argv.includes('--all') ? entries : findings) console.log(row);
console.log('靜態掃描無法確認動態設定、字形替補、點陣圖及向量輪廓內的文字。');
if (missing.size) {
  console.error('請確認字型變數', [...missing]);
  process.exitCode = 1;
}
