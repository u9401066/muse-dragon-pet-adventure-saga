#!/usr/bin/env bun
/**
 * Pre-commit 增量測試判定（草稿版，依 AGENTS.md「測試原則」）
 *
 * 不跑 CI、不跑全量、不寫 unit test：依 staged 路徑對照模組邊界，
 * 只跑受影響的 smoke + edge test 與題庫 schema 驗證，目標 < 30 秒。
 * 新增模組時同步更新下方對照表（先做後報標記）。
 */
import { execSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { checkChanged } from '../assets/map/aisles/changed.ts';

interface Rule {
  pattern: RegExp;
  label: string;
  /** 要跑的測試檔（相對 repo 根目錄） */
  tests: string[];
  /** 額外驗證：題庫/內容 JSON schema */
  validateJson?: boolean;
}

const RULES: Rule[] = [
  { pattern: /^(src\/(engine\/(first|chart|dragon|plots|hearts)|content\/first-fight|save\/(actions|server)|ui\/(welcome|Recap|cover|first-tips|FirstTips|walk-tip|Stick|gauge|Settings|Safe|Status|pages|content|Fights))|data\/questions\/|assets\/battle\/encounters\/|tests\/first-hour)/, label: '第一個小時', tests: ['./tests/first-hour.smoke.ts'] },
  { pattern: /^(assets\/(battle\/worn|map\/party|ref\/atelier)\/|src\/(ui\/(battle-art|world\/BattleScene)|content\/(gear|goods\/))|tests\/headwear)/, label: '頭盔穿戴', tests: ['./tests/headwear.smoke.ts'] },
  { pattern: /^(src\/(engine\/streets|content\/(maps|quests|traces)|ui\/world\/(board|backdrop|passers|ZoneScene))|assets\/map\/(streets|horizon)\/|scripts\/streets|tests\/streets)/, label: '街景的房屋與路人', tests: ['./tests/streets.smoke.ts'] },
  { pattern: /^(assets\/map\/aisles\/|scripts\/check-quests|src\/ui\/world\/ZoneScene|src\/engine\/map\.ts)/, label: '互動通道', tests: ['./assets/map/aisles/aisles.smoke.ts'] },
  { pattern: /^(src\/ui\/[Oo]pening|assets\/opening\/|tests\/opening)/, label: '開場動畫', tests: ['./tests/opening.smoke.ts'] },
  { pattern: /^src\/engine\//, label: '引擎', tests: ['./tests/engine.smoke.ts', './tests/engine.edge.ts', './tests/stats.smoke.ts', './tests/zone.smoke.ts', './tests/duel.smoke.ts', './tests/save.smoke.ts', './tests/quest.smoke.ts', './tests/trace.smoke.ts'] },
  { pattern: /^(src\/engine\/(mathgen|gen[.-])|tests\/(mathgen|figure-reader))/, label: '數學出題', tests: ['./tests/mathgen.smoke.ts'] },
  { pattern: /^(src\/engine\/(sciencegen|gen[.-])|tests\/(sciencegen|figure-reader))/, label: '自然出題', tests: ['./tests/sciencegen.smoke.ts'] },
  { pattern: /^(src\/engine\/(socialgen|gen[.-])|tests\/(socialgen|figure-reader))/, label: '社會出題', tests: ['./tests/socialgen.smoke.ts'] },
  { pattern: /^(src\/engine\/(chinesegen|gen[.-])|tests\/chinesegen)/, label: '國語出題', tests: ['./tests/chinesegen.smoke.ts'] },
  { pattern: /^(src\/engine\/(englishgen|gen[.-])|tests\/englishgen)/, label: '英語出題', tests: ['./tests/englishgen.smoke.ts'] },
  { pattern: /^(src\/engine\/(heardgen|mathgen-core)|src\/content\/(heard|story|quests|roads|schema)|src\/ui\/content\.ts|scripts\/list-content|tests\/heardgen)/, label: '聽過的海語', tests: ['./tests/heardgen.smoke.ts'] },
  { pattern: /^(src\/engine\/(loregen|gen[.-])|tests\/loregen|src\/content\/knowledge|data\/knowledge\/)/, label: '知識卡出題', tests: ['./tests/loregen.smoke.ts'] },
  { pattern: /^(src\/(content\/|ui\/(Parents|ForParents|Title|Report))|scripts\/(plan|novel|volume)\.ts|data\/curriculum)/, label: '給家長的說明', tests: ['./tests/parents.smoke.ts'] },
  { pattern: /^(src\/(content|engine)|data\/(questions|knowledge)|scripts\/fonts|src\/ui\/fonts)\//, label: '字型', tests: ['./tests/font.smoke.ts'] },
  // 動手題沿用各科的句型與字詞表，戰鬥抽題也要確認沒有混進來
  { pattern: /^(src\/engine\/(hands|gen\.ts|made|mathgen|chinesegen-(words|lines)|englishgen-(core|words))|src\/save\/(actions|server)|src\/ui\/(Hands|Practice|content)|data\/knowledge\/|tests\/hands)/, label: '動手題', tests: ['./tests/hands.smoke.ts'] },
  { pattern: /^(src\/content\/(foes|gear|items|shops|finds|sets|hearts|plots|goods\/|quests\/|story\/|roads\/|maps\/kingdom)|src\/engine\/(battle|breath|duel|foe|gear|growth|hearts|reach|realm|skilltree)\.ts|src\/save\/actions|src\/ui\/flow|assets\/battle\/encounters\/road|docs\/(pace\.md|quests-g7)|scripts\/(pace|balance|novel)|tests\/pace)/, label: '全書步調', tests: ['./tests/pace.smoke.ts'] },
  { pattern: /^src\/engine\/made\.ts/, label: '現出的題目', tests: ['./tests/pool.smoke.ts'] },
  { pattern: /^src\/dragon\//, label: '養成', tests: ['./tests/engine.smoke.ts', './tests/engine.edge.ts'] },
  { pattern: /^(src\/questions|data\/questions|data\/examples)\//, label: '題庫', tests: ['./tests/content.smoke.ts'], validateJson: true },
  { pattern: /^(src\/save|dev-saves|server\/src\/db)\//, label: '存檔', tests: ['./tests/save.smoke.ts', './tests/save-safety.smoke.ts', './tests/engine.edge.ts'] },
  { pattern: /^(src\/(save\/|engine\/(retell|quest|trigger)|ui\/(Safe|Sheets|Title|Carry|Take|Record|mishaps|peek|loop-guard|held|vault|storage|useShelf|useStory))|scripts\/legacy-save|tests\/(rescue|save-safety))/, label: '存檔安全與出錯頁', tests: ['./tests/save-safety.smoke.ts', './tests/rescue.smoke.ts', './tests/storage.smoke.ts'] },
  { pattern: /^(assets\/map\/(daylight|memory|motion|horizon|atlas|continuity)|assets\/items\/learning|src\/ui\/world)\//, label: '天色、回音與地景', tests: ['./assets/map/daylight/daylight.smoke.ts', './assets/map/memory/echoes.smoke.ts', './assets/map/motion/shore.smoke.ts', './assets/map/horizon/terrain.smoke.ts', './assets/map/atlas/atlas.smoke.ts', './assets/map/continuity/set.smoke.ts', './assets/items/learning/practice.smoke.ts'] },
  { pattern: /^(src\/ui\/(aims|Tasks|Journal|Practice|content|realm|Changes)|src\/engine\/(quest|steady|made)|data\/curriculum\.json|tests\/(board|practice))/, label: '任務頁與練習', tests: ['./tests/board.smoke.ts', './tests/practice.smoke.ts', './tests/trace.smoke.ts'] },
  { pattern: /^(src\/ui\/(thumb|Stick|panels|Ribbon|Dock|Status|App|Hud|Nearby|Panels|pages|useWalk|useTravel)|tests\/walk)/, label: '走路介面', tests: ['./tests/walk.smoke.ts'] },
  { pattern: /^(src\/ui\/(motion|useTravel|Novel|StoryPanel|world\/(ZoneScene|index|nap))\.|assets\/map\/daylight\/outdoors)/, label: '改設定後重畫地圖', tests: ['./tests/redraw.smoke.ts', './tests/calm.smoke.ts'] },
  { pattern: /^(src\/ui\/(flow|useBattle|Fights|Campfire)|src\/engine\/hearts|src\/save\/actions|tests\/battle-flow)/, label: '戰鬥收尾', tests: ['./tests/battle-flow.smoke.ts'] },
  { pattern: /^(src\/(content|engine|ui)\/([Oo]verheard|knight)|src\/engine\/company|src\/save\/(actions|schema|server|types)|src\/content\/maps\/(everlight|millstone|silent-granary|three-lamps-harbor)|tests\/overheard)/, label: '路上聽見的話', tests: ['./tests/overheard.smoke.ts'] },
  { pattern: /^(src\/ui\/(FoeBook|StoryPanel)|src\/content\/(story|quests|roads|foes)|tests\/foebook)/, label: '證詞關與圖鑑', tests: ['./tests/foebook.smoke.ts'] },
  { pattern: /^(src\/ui\/(BattlePanel|battle\/)|src\/engine\/duel|tests\/(battle-words|duel-hand))/, label: '戰鬥畫面', tests: ['./tests/battle-words.smoke.ts', './tests/architecture.smoke.ts', './tests/duel.smoke.ts', './tests/duel-hand.smoke.ts', './assets/battle/encounters/grade.smoke.ts'] },
  { pattern: /^(assets\/runtime\/capacity|scripts\/art-packs|src\/ui\/(Lineage|useBattle|world\/index))/, label: '圖包與戰鬥貼圖', tests: ['./assets/runtime/capacity/capacity.smoke.ts', './tests/packs.smoke.ts'] },
  { pattern: /^(src\/engine\/retell|src\/ui\/(Novel|Retelling|StoryPanel|Telling|useTravel)|src\/content\/(story|quests|roads|schema)|scripts\/(stretches|volume)|tests\/(retell|faces))/, label: '連讀頁與往回看', tests: ['./tests/retell.smoke.ts', './tests/faces.smoke.ts'] },
  { pattern: /^(src\/engine\/(retell|quest)|src\/content\/(schema|quests\/m7-(beds-and-boats|before-daybreak|open-granary|last-shift))|tests\/relive)/, label: '重演灰渡那一夜', tests: ['./tests/relive.smoke.ts'] },
  // 新對手要先登記替身；出題、插圖與戰鬥畫面變動時，也要確認安心顯示照樣能用
  { pattern: /^(assets\/(gentle\/|foes\/gentle-|scenes\/|battle\/masters\/|runtime\/capacity\/battle)|src\/content\/(foes|story\/|quests\/|roads\/)|src\/engine\/(duel\.ts|hearts|regalia)|src\/ui\/(art|avatars|battle-art|battle\/|BattlePanel|content\.ts|world\/(foe-map|ZoneScene|BattleScene)))/, label: '安心顯示', tests: ['gentle', 'review', 'trials', 'world'].map((n) => `./assets/gentle/${n}.smoke.ts`) },
  { pattern: /^(assets\/(map\/(atlas|kingdom048|route-depth|town048|folk066)|maps\/station-fit|runtime\/paintPause)|src\/ui\/world|src\/content\/maps)[/.]/, label: '分段鋪地與鎮民巡路', tests: ['./assets/map/atlas/fogUpload.smoke.ts', './assets/map/atlas/mist-start.smoke.ts', './assets/map/kingdom048/ripples.smoke.ts', './assets/map/kingdom048/segments.smoke.ts', './assets/map/route-depth/steps.smoke.ts', './assets/map/town048/floor.smoke.ts', './assets/maps/station-fit/frame.smoke.ts', './assets/map/folk066/patrol.smoke.ts', './assets/map/town-life/layout.smoke.ts', './assets/items/checks/exploration.smoke.ts'] },
  { pattern: /^src\/ui\//, label: '畫面', tests: ['./tests/engine.smoke.ts', './tests/leave.smoke.ts'] },
  { pattern: /^(src\/ui\/(Wayside|realm|world\/country)|src\/engine\/realm|src\/content\/maps\/kingdom|assets\/maps\/wayside\/|tests\/wayside)/, label: '王國大道', tests: ['./tests/wayside.smoke.ts', './tests/realm.smoke.ts'] },
  { pattern: /^(src\/engine\/(spot|tries|mathgen-lost)|src\/ui\/(focus|back|Quiz|Practice|StoryPanel|Journal|Panels|content)|src\/content\/(story|quests|roads|readings)|tests\/reply)/, label: '答題以後', tests: ['./tests/reply.smoke.ts'] },
  // 哪一張畫面都可能多一顆關閉鈕、多聽一次 Esc，所以整個 src/ui/ 都看
  { pattern: /^(src\/ui\/|assets\/(map\/atlas|battle\/encounters)\/|tests\/back)/, label: '返回退一層', tests: ['./tests/back.smoke.ts'] },
  { pattern: /^(src\/ui\/world\/fx\/|assets\/map\/daylight\/sun|tests\/fx)/, label: '光影與特效', tests: ['./tests/fx.smoke.ts'] },
  { pattern: /^src\/ui\/audio/, label: '聲音', tests: ['./tests/audio.smoke.ts'] },
  { pattern: /^data\/[^/]+\.json$/, label: '課綱與 schema', tests: ['./tests/content.smoke.ts'] },
  { pattern: /^(src\/content\/(narration|story|quests|schema)|src\/ui\/(saga|Tasks|StoryPanel)|tests\/saga)/, label: '主線旁白', tests: ['./tests/saga.smoke.ts'] },
  { pattern: /^(src\/content\/(story|quests|roads|schema|remark)|src\/ui\/(Entry|Retelling)|tests\/titles)/, label: '標題與日記', tests: ['./tests/titles.smoke.ts', './tests/wording.smoke.ts'] },
  { pattern: /^(src\/(content\/(ponder|schema)|engine\/(ponder|company)|save\/(book|schema|server|types)|ui\/(Ponder|thoughts|Journal|useShelf))|tests\/ponder)/, label: '想一想', tests: ['./tests/ponder.smoke.ts'] },
  { pattern: /^(src\/(engine\/(stones|map)|content\/(stones|maps\/|quests\/|traces\/|plots)|ui\/(Stones|fonts\/moe))|tests\/stones)/, label: '名字石', tests: ['./tests/stones.smoke.ts'] },
  { pattern: /^(src\/(engine\/(paths|quest|retell|ponder)|save\/|content\/(habits|plots|schema|quests\/q)|ui\/(Paths|Tasks|StoryPanel|content))|tests\/paths)/, label: '同一件事走過的路', tests: ['./tests/paths.smoke.ts'] },
  { pattern: /^(src\/content\/|tests\/wording)/, label: '用詞與年份', tests: ['./tests/wording.smoke.ts'] },
  { pattern: /^(src\/content|assets)\//, label: '內容', tests: ['./tests/content.smoke.ts', './tests/objects.smoke.ts', './tests/zone.smoke.ts', './tests/quest.smoke.ts', './tests/trace.smoke.ts', './tests/reading.smoke.ts'], validateJson: true },
  { pattern: /^src\/content\/(readings\/|schema)/, label: '書庫', tests: ['./tests/reading.smoke.ts'] },
  { pattern: /^(src|assets|scripts\/modules)[/.].*tsx?$/, label: '模組界線', tests: ['./tests/architecture.smoke.ts'] },
  { pattern: /^daemon\//, label: 'daemon', tests: ['./tests/engine.smoke.ts'] },
  { pattern: /^(scripts\/(doctor|assets)|src\/ui\/([Pp]eek|main|App)|assets\/(runtime\/monitor|ref\/(scene-check071|art-review070))|tests\/doctor)/, label: '健康檢查與檢查面板', tests: ['./tests/doctor.smoke.ts', './assets/runtime/monitor.smoke.ts'] },
  { pattern: /^(scripts\/(publish-web|release|boot|build-demo|weight)|src\/ui\/(edition|Renewed|Outside|Sheets|useNotice|usePlay|packs|main-packs|Title)|src\/save\/(schema|types)|assets\/runtime\/steady|tests\/release)/, label: '開機與更新', tests: ['./tests/release.smoke.ts'] },
  // 共用型別/schema 變更：受影響模組全部（仍不跑無關模組）
  { pattern: /^(package\.json|tsconfig\.json)$/, label: '共用設定', tests: ['./tests/engine.smoke.ts', './tests/save.smoke.ts'] },
];

/**
 * 不必登記就會跑的測試：改到的測試檔本身，以及 assets/ 裡離那個檔最近的測試（同一夾，沒有就往上找）。
 * assets/ref 是一次性的稽核，內容改版後本來就會過期，不在這裡跑。
 */
function nearby(file: string): string[] {
  if (/\.(smoke|edge)\.ts$/.test(file) && !file.startsWith('assets/ref/')) return existsSync(file) ? ['./' + file] : [];
  if (!/^assets\/(?!ref\/)/.test(file)) return [];
  for (let dir = dirname(file); dir.includes('/'); dir = dirname(dir)) {
    const found = existsSync(dir) ? readdirSync(dir).filter((f) => /\.(smoke|edge)\.ts$/.test(f)) : [];
    if (found.length) return found.map((f) => `./${dir}/${f}`);
  }
  return [];
}

function stagedFiles(): string[] {
  try {
    return execSync('git diff --cached --name-only', { encoding: 'utf-8' })
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

const files = process.argv.slice(2).length > 0 ? process.argv.slice(2) : stagedFiles();
const codeFiles = files.filter((f) => !f.endsWith('.md')); // 文件不跑測試

if (codeFiles.length === 0) {
  console.log('[precommit] 僅文件變更，跳過測試');
  process.exit(0);
}

const tests = new Set<string>();
const labels = new Set<string>();
const contentJson = new Set<string>(); // 只驗題庫/劇本檔，不含課綱、schema、存檔等其他 JSON
for (const file of codeFiles) {
  nearby(file).forEach((t) => tests.add(t));
  for (const rule of RULES) {
    if (rule.pattern.test(file)) {
      labels.add(rule.label);
      rule.tests.forEach((t) => tests.add(t));
      if (rule.validateJson && file.endsWith('.json') && existsSync(file)) contentJson.add(file);
    }
  }
}

console.log(`[precommit] 變更模組：${[...labels].join('、') || '（未對照，僅 typecheck）'}`);

// 1) 增量 typecheck：上次的結果留在 precommit.tsbuildinfo（不進 git），只重查有變的檔和受牽連的檔
execSync('bun x tsc --noEmit --incremental --tsBuildInfoFile precommit.tsbuildinfo', { stdio: 'inherit' });

// 2) 題庫/內容 JSON schema 驗證（只驗變更檔）
if (contentJson.size > 0) {
  execSync(`bun run scripts/validate-content.ts ${[...contentJson].join(' ')}`, { stdio: 'inherit' });
}

// 3) 增量 smoke + edge test
if (tests.size > 0) {
  // 好幾個人同時用一臺電腦時，走遍全書的檢查會超過預設的 5 秒；放寬等候，檢查的內容不變
  execSync(`bun test --timeout 120000 ${[...tests].join(' ')}`, { stdio: 'inherit' });
}

// 4) 只重跑這次有改地圖、任務或痕跡的地區，不寫回資料。
await checkChanged(codeFiles);

console.log('[precommit] 通過');
