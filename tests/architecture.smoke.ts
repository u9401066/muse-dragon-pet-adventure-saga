/** 模組依賴方向（ARCHITECTURE.md「目錄結構與模組」）：規則層不准碰畫面，執行期不准循環引用 */
import { expect, test } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { ENTRIES, graph, loops, reach } from '../scripts/modules.ts';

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

test('沙盤打開才下載：主程式只碰得到它的門', () => {
  const seen = new Set<string>(), walk = (f: string): void => { if (seen.has(f) || !source.has(f)) return; seen.add(f); for (const g of uses(f, false)) walk(g); };
  walk('src/ui/App.tsx');
  expect([...seen].filter((f) => /^src\/(ui|engine)\/sand\/.*tsx?$/.test(f))).toEqual(['src/ui/sand/Door.tsx']);
});

// 遊戲用到的 assets/ 程式。分工見 docs/audit-structure.md，全貌用 bun run modules 看
const all = graph(), game = [...reach(all, ENTRIES)].sort();
/** 已經有遊戲程式的資料夾。只可以變少：改行為就改原來那一份，不要在旁邊再開一層 */
const HOMES = new Set(`battle battle/encounters battle/masters battle/spells battle/trials battle/worn battle/worn/armor dragon dragon/crest gentle
  items/checks items/economy items/icons items/learning items/pack map map/after049 map/aisles map/atlas map/atlas053 map/banks054 map/continuity map/craft049
  map/crossings070 map/daylight map/errands map/folk066 map/gestures map/gestures/dragon map/harbor070 map/horizon map/kingdom048 map/living049
  map/memory map/millstone map/motion map/old-city map/party map/party/frames map/paths049 map/props055 map/ratio048 map/road051 map/roomart069 map/roomqa069
  map/rooms069 map/route-depth map/sightline map/streets map/streets/city map/streets/common map/streets/ridge map/terrain048 map/town-life map/town048 map/verge
  map/watch050 map/wheel055 maps/boroughs maps/depth maps/expedition maps/grounding maps/route-land maps/station-fit maps/station-life maps/stations maps/turns
  maps/ways070 maps/wayside opening runtime runtime/capacity ui ui/legacy voice`.split(/\s+/).map((d) => 'assets/' + d));

test('assets 不再多長一層：新資料夾只放圖和 sheet.ts，畫法改在原來的檔案', () => {
  expect(game.filter((f) => f.startsWith('assets/') && !HOMES.has(dirname(f)) && basename(f) !== 'sheet.ts')).toEqual([]);
});

test('遊戲不引用草稿與稽核（assets/ref）', () => {
  expect(game.filter((f) => f.startsWith('assets/ref/'))).toEqual([]);
});

test('遊戲用到的 assets 程式也沒有循環引用', () => {
  expect(loops(all, game)).toEqual([]);
});
