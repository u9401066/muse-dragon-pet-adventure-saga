/** 模組依賴方向（ARCHITECTURE.md「目錄結構與模組」）：規則層不准碰畫面，執行期不准循環引用 */
import { expect, test } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { ENTRIES, graph, loops, reach, roadBoundaries, upwardLink } from '../scripts/modules.ts';

const files = [...new Glob('src/**/*.{ts,tsx}').scanSync('.')].filter((f) => !f.endsWith('.d.ts')).sort();
const source = new Map(files.map((f) => [f, readFileSync(f, 'utf-8')]));
const layer = (f: string): string => f.split('/')[1]!;
/** 一個檔案引用的本地檔；types 為 true 時連純型別引用也算 */
const uses = (f: string, types: boolean): string[] => [...source.get(f)!.matchAll(/^(?:import|export)( type)?[^'"]*?from ['"](\.[^'"]+)['"]/gm)].filter((m) => types || !m[1]).map((m) => join(dirname(f), m[2]!));

test('左邊的模組不引用右邊的模組', () => {
  const wrong = files.flatMap((f) => uses(f, true).filter((g) => source.has(g) && upwardLink(f, g) && g !== 'src/save/types.ts').map((g) => `${f} → ${g}`));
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

/** 從一個檔順著直接引用走到底；寫成 import() 的不算 */
const reached = (from: string): string[] => { const seen = new Set<string>(), walk = (f: string): void => { if (seen.has(f) || !source.has(f)) return; seen.add(f); for (const g of uses(f, false)) walk(g); }; walk(from); return [...seen]; };
test('封面不必等出題程式：主程式碰不到句型與知識卡，只有整包的檔案會帶進來', () => {
  // main-packs.ts 只用 import './main.tsx' 帶進整個畫面，要另外從那裡走
  const seen = ['src/ui/main-packs.ts', 'src/ui/main.tsx'].flatMap(reached);
  expect(seen).toContain('src/ui/App.tsx');
  expect(seen.filter((f) => /engine\/(made|hands|loregen|\w+gen-g\d\w*|makers-all)\.ts$|content\/knowledge\.ts$/.test(f))).toEqual([]);
});
test('封面只載封面用得到的：遊戲世界、翻開書以後的畫面、來龍去脈與線索都另外一包，只碰得到門口', () => {
  const main = reached('src/ui/main.tsx');
  expect(main).toContain('src/ui/world-door.ts'); expect(main).toContain('src/ui/inside-door.tsx');
  // 引擎本身有沒有被帶進來，打包以後才看得準（scripts/weight.ts 的 stray）
  expect(main.filter((f) => /ui\/world\/(index|KingdomScene|ZoneScene|BattleScene|rehearsal)\.ts$/.test(f))).toEqual([]);
  expect(main.filter((f) => /ui\/(Inside|Telling|Fights|Panels|Hud|Nearby|Status|Shop|Forge|Nest|BattlePanel)\.tsx$|content\/(narration|clues|ponder)\/index\.ts$/.test(f))).toEqual([]);
});
test('沙盤打開才下載：翻開書以後的那一包只碰得到它的門', () => {
  expect(reached('src/ui/Inside.tsx').filter((f) => /^src\/(ui|engine)\/sand\/.*tsx?$/.test(f))).toEqual(['src/ui/sand/Door.tsx']);
});

// 遊戲用到的 assets/ 程式。分工見 docs/audit-structure.md，全貌用 bun run modules 看
const fixed = new Map<string, string[]>();
const all = graph((from, to, lazy) => {
  if (!lazy) fixed.set(from, [...fixed.get(from) ?? [], to]);
});
for (const file of all.keys()) if (!fixed.has(file)) fixed.set(file, []);
const game = [...reach(all, ENTRIES)].sort();

test("封面共用地景原圖，但不會沿著美術程式載入整個地表場景", () => {
  const cover = reach(fixed, ["src/ui/main-packs.ts"]);
  expect(cover.has("src/ui/world/land-images.ts")).toBeTrue();
  for (const file of ["country", "land", "KingdomScene", "ZoneScene", "BattleScene"])
    expect(cover.has("src/ui/world/" + file + ".ts")).toBeFalse();
});

test("商店與試煉共用實戰編隊，試算不載入戰鬥流程", () => {
  for (const file of ["items/economy/advice", "items/economy/duels", "battle/trials/guard"]) {
    const trial = reach(all, ["assets/" + file + ".ts"]);
    expect(trial.has("src/ui/battle/team.ts")).toBeTrue();
    expect(trial.has("src/ui/useBattle.ts")).toBeFalse();
  }
});

test('道路和草坡由場景提供查詢，經過共用檔也不會反向載入介面', () => {
  expect(roadBoundaries(all)).toEqual({ missing: [], reverse: [] });
  // 之前草甸曾透過田界間接載入農作畫面，單看第一層會漏掉。
  const wrong = new Map(all);
  wrong.set('assets/map/road051/meadow.ts', ['assets/maps/route-land/fields.ts']);
  wrong.set('assets/maps/route-land/fields.ts', ['src/ui/world/crops.ts']);
  expect(roadBoundaries(wrong).reverse).toContainEqual([
    'assets/map/road051/meadow.ts', 'assets/maps/route-land/fields.ts', 'src/ui/world/crops.ts',
  ]);
});

test('執行期層級檢查也涵蓋動態匯入與轉匯出', () => {
  const wrong = [...all].flatMap(([f, links]) => links.filter(t =>
    upwardLink(f, t) && t !== 'src/save/types.ts').map(t => [f,t]));
  expect(wrong).toEqual([]);
});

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
