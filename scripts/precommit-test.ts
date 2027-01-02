#!/usr/bin/env bun
/**
 * Pre-commit 增量測試判定（草稿版，依 AGENTS.md「測試原則」）
 *
 * 不跑 CI、不跑全量、不寫 unit test：依 staged 路徑對照模組邊界，
 * 只跑受影響的 smoke + edge test 與題庫 schema 驗證，目標 < 30 秒。同時兩條線，一條線一個行程。
 * 量時間不必真的提交：`bun run precommit <檔名…>`，最後一行印出實際秒數與 CPU 秒數（電腦忙的時候看後者）。
 * 新增模組時同步更新下方對照表（先做後報標記）。
 */
import { execSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { availableParallelism, loadavg, tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { learn, slower, spentIn, split, typesOf, waitedIn } from './lanes.ts';
import { check, treeOf } from './proof-core.ts';
import { graph, reach } from './modules.ts';
import { otherSide, remember, stagedAgainst, unproven, unsaved } from './passed.ts';
import { curfew, LIMIT, seat } from './queue.ts';
import { LIST, onlyVersion, zonesOf } from './scope.ts';

interface Rule {
  pattern: RegExp;
  label: string;
  /** 要跑的測試檔（相對 repo 根目錄） */
  tests: string[];
  /** 額外驗證：題庫/內容 JSON schema */
  validateJson?: boolean;
}

const RULES: Rule[] = [
  { pattern: /^(src\/ui\/world\/(tree-scale|banyan|country|survey)|scripts\/tree-scale|assets\/maps\/turns\/window|assets\/map\/millstone\/contact)/,
    label: '全境樹木尺度與視野', tests: ['./assets/maps/turns/window.smoke.ts','./assets/map/road051/town-trees.smoke.ts',
      './assets/map/horizon/terrain.smoke.ts','./assets/ref/resolution083/forest/pilot/live.smoke.ts','./assets/ref/resolution083/wild/frame.smoke.ts'] },
  { pattern: /^(scripts\/play\/landscape\/|docs\/landscape\/|tests\/landscape-review)/, label: '十景實拍與原畫對照', tests: ['./tests/landscape-review.smoke.ts'] },
  { pattern: /^(assets\/map\/(streets\/facades|millstone\/streets)|src\/ui\/world\/backdrop)/, label: '街屋接地與前後排', tests: ['./assets/map/streets/facades.smoke.ts'] },
  { pattern: /^src\/ui\/world\/school-brook/, label: '環形谷溪線', tests: ['./assets/map/height074/network.smoke.ts', './tests/ecology.smoke.ts'] },
  { pattern: /^assets\/map\/route-depth\/crown-shade/, label: '樹冠投影', tests: ['./assets/map/route-depth/crown-shade.smoke.ts'] },
  { pattern: /^assets\/maps\/turns\/frustum/, label: '城鎮地面取景', tests: ['./assets/maps/turns/window.smoke.ts'] },
  { pattern: /^(src\/ui\/world\/(glade|aloft|country|ZoneScene|resident-labels)\.|assets\/map\/sightline\/view|tests\/sightline-map)/, label: '擋住人的樹與名字讓位', tests: ['./tests/sightline-map.smoke.ts'] },
  { pattern: /^(docs\/roads080\/|assets\/map\/(span080|crossings070)\/|src\/ui\/world\/(district|land\.|land-art))/, label: '新路橋涵與路口', tests: ['./assets/map/crossings070/span.smoke.ts','./assets/map/span080/drain/drain.smoke.ts','./assets/map/span080/forks/forks.smoke.ts'] },
  { pattern: /^(src\/ui\/world\/(props|ZoneScene)|assets\/map\/road051\/town-trees)/, label: '城鎮樹木載入', tests: ['./assets/map/road051/town-trees.smoke.ts'] },
  { pattern: /^(assets\/map\/(relief080|route-depth)|src\/ui\/world\/(land\.|range|ridgeline|gorge|country|KingdomScene|riverbed|tarn))/, label: '山谷投影', tests: ['./assets/map/relief080/range.smoke.ts','./assets/map/route-depth/depth.smoke.ts'] },
  { pattern: /^(src\/ui\/(nature\/|cleft-posts|realm\.)|tests\/nature-comparisons)/, label: '沿途對照', tests: ['./tests/nature-comparisons.smoke.ts'] },
  { pattern: /^(src\/(engine\/landform\/(channel|river)|ui\/world\/(land\.|land-art|district|shoals|foreshore|tides|meander|gorge|habitat-cycle|habitat-signs|fauna|guests|neighbours|country|riverbed))|assets\/map\/(fauna08[37]|relief080)|tests\/(fauna|channel))/, label: '河段與野生動物', tests: ['./tests/fauna.smoke.ts','./tests/channel.smoke.ts'] },
  { pattern: /^(assets\/(map\/roam|map\/field-motion|ref\/field-motion)\/|src\/ui\/world\/(roam-walk|herd)\.)/, label: '失名者的野外步態與圖幅', tests: ['./assets/map/roam/sheet.smoke.ts'] },
  { pattern: /^(scripts\/crag-grid|src\/(engine\/(realm\.|landform\/)|content\/maps\/kingdom-(crags|shape|terrain))|tests\/foothold)/, label: '站得住、走得回去', tests: ['./tests/foothold.smoke.ts'] },
  { pattern: /^(src\/engine\/landform\/|assets\/map\/height074\/)/, label: '定稿的山水與重要視線', tests: ['./assets/map/height074/incision.smoke.ts', './assets/map/height074/lookout.smoke.ts'] },
  { pattern: /^(src\/(engine\/landform\/school|ui\/school-posts)|assets\/map\/height074\/network)/, label: '環形谷的水溝與南哨', tests: ['./assets/map/height074/network.smoke.ts'] },
  { pattern: /^(src\/ui\/world\/land|assets\/ref\/span080\/inspect\/(plan|stories))\.ts$/, label: '故事路尾接頭', tests: ['./assets/map/banks054/bends.smoke.ts'] },
  { pattern: /^(scripts\/ecology-grid|src\/(engine\/landform\/(ecology|streams|tributaries)|ui\/world\/(land\.|hinterland|field-corner|exploration|crops|vegetation|riparian))|assets\/map\/road051|tests\/ecology)/, label: '沿路棲地', tests: ['./tests/ecology.smoke.ts','./assets/map/road051/road.smoke.ts','./assets/map/road051/mix.smoke.ts','./assets/map/road051/flora.smoke.ts'] },
  { pattern: /^(scripts\/lay-roads|src\/(engine\/(laid|realm|bridges|kingdom-walk|landform\/streams)|content\/(crossings|maps\/kingdom-laid)|ui\/(realm\.|world\/old-roads))|tests\/lay-roads)/, label: '照規劃鋪路', tests: ['./tests/lay-roads.smoke.ts'] },
  { pattern: /^(src\/(engine\/(openings|resettle|realm|creeks|ferry|foot|quest)|ui\/(realm|roaming|place-index|useWalk|useTravel|cover)\.|content\/maps\/kingdom(-(openings|moves|crossroads|stations))?\.json|save\/(actions|schema|server))|scripts\/road-gaps|tests\/(openings|resettle))/, label: '路跟著故事打開、舊存檔換位置', tests: ['./tests/openings.smoke.ts', './tests/resettle.smoke.ts'] },
  { pattern: /^(src\/(ui\/(RealmMap|map-names|Geography|AtlasProfile|PlaceFinder|place-index|ConfluenceSlip|WaterChart|RiverBook|river-names|pages|terrain-notes)|engine\/(realm|landform\/(hydrograph|network)))|assets\/(map\/atlas053|maps\/kingdom(-height)?\.webp)|tests\/(realm-chart|river-names))/, label: '王國全圖', tests: ['./tests/place-index.smoke.ts','./tests/realm-chart.smoke.ts','./tests/river-names.smoke.ts','./assets/map/atlas053/atlas.smoke.ts', './assets/map/height074/atlas/peak-names.smoke.ts'] },
  { pattern: /^(src\/(engine\/(road-interactions|realm|landform\/haul)|ui\/realm|content\/maps\/kingdom)|assets\/(maps\/ways070|map\/roads074\/haul)|tests\/road-interactions)/, label: '沿路互動', tests: ['./tests/road-interactions.smoke.ts','./assets/map/roads074/haul.smoke.ts'] },
  { pattern: /^(src\/ui\/(fetched|old-font|ForParents|Stones|truth\/doors|battle\/(Old|script))|assets\/runtime\/steady|tests\/(late|page))/, label: '晚到的畫面與古字', tests: ['./tests/late.smoke.ts'] },
  { pattern: /^(src\/(engine\/(first|chart|dragon|plots|hearts)|content\/first-fight|save\/(actions|server)|ui\/(welcome|Guide|Recap|cover|first-tips|FirstTips|walk-tip|Stick|gauge|Settings|Safe|Status|pages|content|Fights))|data\/questions\/|assets\/battle\/encounters\/|tests\/first-hour)/, label: '第一個小時', tests: ['./tests/first-hour.smoke.ts'] },
  { pattern: /^(assets\/(battle\/worn|map\/party|ref\/atelier)\/|src\/(ui\/(battle-art|world\/BattleScene)|content\/(gear|goods\/))|tests\/headwear)/, label: '頭盔穿戴', tests: ['./tests/headwear.smoke.ts'] },
  { pattern: /^(src\/(engine\/streets|content\/(maps|quests|traces)|ui\/world\/(board|backdrop|passers|ZoneScene))|assets\/map\/(streets|horizon)\/|scripts\/streets|tests\/streets)/, label: '街景的房屋與路人', tests: ['./tests/streets.smoke.ts'] },
  { pattern: /^(assets\/map\/aisles\/|scripts\/check-quests|src\/ui\/world\/ZoneScene|src\/engine\/map\.ts)/, label: '互動通道', tests: ['./assets/map/aisles/aisles.smoke.ts'] },
  { pattern: /^(src\/ui\/([Oo]pening|cover|packs|game\.)|assets\/opening\/|tests\/opening)/, label: '開場動畫', tests: ['./tests/opening.smoke.ts'] },
  { pattern: /^(src\/(engine\/(weather|quest|landform\/(snow|ecology))|content\/(story|quests|roads|maps|narration|traces|schema)|ui\/(SkyDial|usePlay|useWeather|world\/(KingdomScene|rain|tides)))|assets\/map\/(daylight\/(weather|sun)|kingdom048)|scripts\/story-weather|tests\/weather)/, label: '天氣', tests: ['./tests/weather.smoke.ts', './assets/map/kingdom048/ripples.smoke.ts'] },
  { pattern: /^(src\/(engine\/weather|content\/(story-weather|maps\/kingdom)|ui\/(audio-terrain|flow|useWeather|world\/(town-sky|rain)))|assets\/map\/daylight\/(weather|sun)|tests\/town-rain)/, label: '城鎮裡的天氣', tests: ['./tests/town-rain.smoke.ts'] },
  { pattern: /^(src\/(content\/pack|ui\/(App|Inside|Late|Title|Sheets|cover|edition|inside-door|main|main-packs|packs|part|useNotice|useWalk|world-door|world\/index))|scripts\/(build-demo|weight|list-content)|tests\/first-load)/, label: '首載與晚載的包', tests: ['./tests/first-load.smoke.ts'] },
  { pattern: /^(src\/ui\/world\/(rehearsal|index|fx\/)|tests\/rehearsal)/, label: '封面先編著色器', tests: ['./tests/rehearsal.smoke.ts'] },
  { pattern: /^(src\/(engine\/(weather|landform\/snow)|content\/story-weather|ui\/(SkyDial|aims|world\/(skies|air|town-sky|fauna|country|fx\/(fog|snow|gale|pan|motes|leaflight|weather|sea|clouds|night))))|assets\/map\/(daylight\/(weather|sun)|verge\/frost|millstone\/scenery)|tests\/sky-(draw|stage))/, label: '霧、雪、大風的畫面', tests: ['./tests/sky-draw.smoke.ts'] },
  { pattern: /^src\/engine\//, label: '引擎', tests: ['./tests/engine.smoke.ts', './tests/engine.edge.ts', './assets/items/checks/compare.smoke.ts'] },
  // 出題程式各科有自己的規則，不必連戰鬥數值表、任務與痕跡一起算
  { pattern: /^src\/engine\/(?!((math|science|social|chinese|english|lore|heard)?gen|hands|made)\b)/, label: '引擎的規則', tests: ['./tests/zone.smoke.ts', './tests/duel.smoke.ts', './tests/save.smoke.ts', './tests/quest.smoke.ts', './tests/trace.smoke.ts'] },
  { pattern: /^(src\/engine\/(mathgen|gen[.-])|tests\/(mathgen|figure-reader))/, label: '數學出題', tests: ['./tests/mathgen.smoke.ts'] },
  { pattern: /^(src\/engine\/(sciencegen|gen[.-])|tests\/(sciencegen|figure-reader))/, label: '自然出題', tests: ['./tests/sciencegen.smoke.ts'] },
  { pattern: /^(src\/engine\/(socialgen|gen[.-])|tests\/(socialgen|figure-reader))/, label: '社會出題', tests: ['./tests/socialgen.smoke.ts'] },
  { pattern: /^(src\/engine\/(chinesegen|gen[.-])|tests\/chinesegen)/, label: '國語出題', tests: ['./tests/chinesegen.smoke.ts'] },
  { pattern: /^(src\/engine\/(englishgen|gen[.-])|tests\/englishgen)/, label: '英語出題', tests: ['./tests/englishgen.smoke.ts'] },
  { pattern: /^(src\/engine\/(heardgen|mathgen-core)|src\/content\/(heard|story|quests|roads|schema)|src\/ui\/content\.ts|scripts\/list-content|tests\/heardgen)/, label: '聽過的海語', tests: ['./tests/heardgen.smoke.ts'] },
  { pattern: /^(src\/engine\/(loregen|gen[.-])|tests\/loregen|src\/content\/knowledge|data\/knowledge\/)/, label: '知識卡出題', tests: ['./tests/loregen.smoke.ts'] },
  { pattern: /^(src\/(content\/|ui\/(Parents|ForParents|Title|Report))|scripts\/(pace|plan|novel|volume)\.ts|data\/curriculum)/, label: '給家長的說明', tests: ['./tests/parents.smoke.ts'] },
  { pattern: /^((src\/(content|engine|ui)|data\/(questions|knowledge)|scripts\/fonts)\/|docs\/foe-new|tests\/font\.)/, label: '字型', tests: ['./tests/font.smoke.ts'] },
  // 封面、提示、設定和開頭那幾頁的字，小字型都要有（scripts/fonts/cover-text.ts 的 SCREENS）
  { pattern: /^(src\/(ui\/|save\/carry|engine\/growth|content\/(maps\/|story\/ch-g0-))|assets\/(gentle\/Control|map\/daylight\/SkyChoice|runtime\/(steady|media))|scripts\/(boot|weight|fonts\/)|tests\/cover-font)/, label: '封面的小字型', tests: ['./tests/cover-font.smoke.ts'] },
  // 動手題沿用各科的句型與字詞表，戰鬥抽題也要確認沒有混進來
  { pattern: /^(src\/engine\/(hands|gen\.ts|made|mathgen|chinesegen-(words|lines)|englishgen-(core|words))|src\/save\/(actions|server)|src\/ui\/(Hands|Practice|content)|data\/knowledge\/|tests\/hands)/, label: '動手題', tests: ['./tests/hands.smoke.ts'] },
  { pattern: /^(src\/engine\/(landform\/haul|roam\/)|src\/content\/haunts|src\/ui\/wild\.|src\/content\/(foes|gear|items|shops|finds|sets|hearts|plots|mends|crossings|goods\/|quests\/|story\/|roads\/|maps\/kingdom)|src\/engine\/(battle|breath|bridges|duel|foe|gear|growth|hearts|mends|reach|realm|skilltree)\.ts|src\/save\/actions|src\/ui\/(flow|battle\/team)|assets\/battle\/encounters\/road|assets\/maps\/ways070\/visits|docs\/(pace\.md|quests-g7)|scripts\/(pace|balance|novel|volume)|tests\/pace)/, label: '全書步調', tests: ['./tests/pace.smoke.ts'] },
  { pattern: /^src\/engine\/made\.ts/, label: '現出的題目', tests: ['./tests/pool.smoke.ts'] },
  { pattern: /^(src\/(engine|ui)\/sand\/|tests\/sand)/, label: '沙盤', tests: ['./tests/sand.smoke.ts'] },
  { pattern: /^src\/dragon\//, label: '養成', tests: ['./tests/engine.smoke.ts', './tests/engine.edge.ts'] },
  { pattern: /^(src\/questions|data\/questions|data\/examples)\//, label: '題庫', tests: ['./tests/content.smoke.ts'], validateJson: true },
  { pattern: /^(src\/save|dev-saves|server\/src\/db)\//, label: '存檔', tests: ['./tests/save.smoke.ts', './tests/save-safety.smoke.ts', './tests/engine.edge.ts'] },
  { pattern: /^(src\/(save\/|engine\/(retell|quest|trigger)|ui\/(Safe|Sheets|Title|Carry|Take|Record|mishaps|peek|loop-guard|held|vault|storage|useShelf|useStory))|scripts\/legacy-save|tests\/(rescue|save-safety))/, label: '存檔安全與出錯頁', tests: ['./tests/save-safety.smoke.ts', './tests/rescue.smoke.ts', './tests/storage.smoke.ts'] },
  { pattern: /^src\/ui\/world\/index/, label: '遊戲迴圈的保護', tests: ['./tests/rescue.smoke.ts'] },
  { pattern: /^(src\/(save\/|ui\/(vault|Carry|Take|storage)|content\/questions)|dev-saves\/midgame|tests\/(carry|keep))/, label: '搬存檔與保險箱', tests: ['./tests/carry.smoke.ts', './tests/keep.smoke.ts'] },
  { pattern: /^(src\/(ui\/(realm|world\/props)|engine\/trace)\.ts|src\/content\/traces\/)/, label: '後來才出現的鎮民', tests: ['./tests/faces.smoke.ts'] },
  // 逐支試過，挪動地圖上的東西、換名字或改路面就會壞的美術夾測試；全部一起不到三秒
  { pattern: /^src\/content\/maps\/(?!streets)/, label: '鎮上的人與擺設', tests: ['./tests/faces.smoke.ts', ...['after049/revisit', 'aisles/aisles', 'atlas/atlas', 'board053/board', 'craft049/workshop', 'daylight/scenery', 'folk066/travel', 'gestures/revisits', 'horizon/terrain', 'living049/light', 'memory/echoes', 'motion/shore', 'route-depth/depth', 'route-depth/dress', 'sightline/streets'].map((n) => `./assets/map/${n}.smoke.ts`)] },
  { pattern: /^src\/content\/(maps\/(?!streets)|quests\/)/, label: '任務帶來的人與預留的空地', tests: ['./assets/map/town-life/clearance.smoke.ts', './assets/map/town048/people.smoke.ts', './assets/map/town048/stream.smoke.ts'] },
  { pattern: /^(assets\/map\/(daylight|memory|motion|horizon|atlas|continuity)|assets\/items\/learning|src\/ui\/world)\//, label: '天色、回音與地景', tests: ['./assets/map/daylight/daylight.smoke.ts', './assets/map/memory/echoes.smoke.ts', './assets/map/motion/shore.smoke.ts', './assets/map/horizon/terrain.smoke.ts', './assets/map/atlas/atlas.smoke.ts', './assets/map/continuity/set.smoke.ts', './assets/items/learning/practice.smoke.ts'] },
  { pattern: /^(src\/ui\/(aims|Tasks|Journal|Practice|content|realm|Changes)|src\/engine\/(quest|steady|made)|data\/curriculum\.json|tests\/(board|practice))/, label: '任務頁與練習', tests: ['./tests/board.smoke.ts', './tests/practice.smoke.ts'] },
  { pattern: /^(src\/ui\/(aims|content|realm|Telling|world\/(ZoneScene|foe-map|props))|src\/engine\/(quest|steady|made))/, label: '世界的痕跡', tests: ['./tests/trace.smoke.ts'] },
  { pattern: /^(src\/ui\/(thumb|Stick|panels|Ribbon|Dock|Status|App|Hud|Nearby|Panels|pages|useWalk|useTravel)|tests\/walk)/, label: '走路介面', tests: ['./tests/walk.smoke.ts'] },
  { pattern: /^(src\/ui\/(motion|Journal|sand\/|useTravel|Novel|StoryPanel|world\/(ZoneScene|index|nap))|assets\/map\/daylight\/outdoors)/, label: '改設定後重畫地圖', tests: ['./tests/redraw.smoke.ts', './tests/calm.smoke.ts'] },
  { pattern: /^(src\/ui\/(useTravel|cover|crossing|useBattle|world\/(index|veil|survey|sheet|board|country|KingdomScene|ZoneScene|foe-map))|assets\/(runtime\/slices|map\/(town048\/floor|horizon\/vista)|gentle\/world)|tests\/crossing)/, label: '換地圖不卡住', tests: ['./tests/crossing.smoke.ts', './assets/runtime/slices.smoke.ts'] },
  { pattern: /^(src\/ui\/(flow|useBattle|Fights|Campfire)|src\/engine\/hearts|src\/save\/actions|tests\/battle-flow)/, label: '戰鬥收尾', tests: ['./tests/battle-flow.smoke.ts'] },
  { pattern: /^(src\/(content|engine|ui)\/([Oo]verheard|knight|field-talks)|src\/engine\/company|src\/save\/(actions|schema|server|types)|src\/content\/maps\/(everlight|millstone|silent-granary|three-lamps-harbor)|tests\/overheard)/, label: '路上聽見的話', tests: ['./tests/overheard.smoke.ts'] },
  { pattern: /^(src\/(engine\/gear|ui\/(Forge|Bag|Shop|Reward|(game|pack)\.css))|assets\/(ui\/(craft|kit)|items\/checks\/compare)|tests\/forge)/, label: '路砧與行囊說的話', tests: ['./tests/forge.smoke.ts'] },
  // 哪一張畫面都可能換上新的按鈕、多擺一張希爾薇的圖，所以整個 src/ui/ 都看
  { pattern: /^(src\/ui\/|tests\/(steady-tap|page|kit\/clock))/, label: '連點', tests: ['./tests/steady-tap.smoke.ts'] },
  { pattern: /^(src\/(ui\/|engine\/(quest|react|map)|content\/(shops|maps\/everlight|mends|plots))|tests\/met)/, label: '還沒遇見旅伴以前', tests: ['./tests/met.smoke.ts'] },
  { pattern: /^(src\/(engine\/breath|save\/actions|ui\/Nest)|tests\/breath)/, label: '五種氣息與龍巢', tests: ['./tests/breath.smoke.ts'] },
  { pattern: /^(src\/ui\/(FoeBook|StoryPanel)|src\/content\/(story|quests|roads|foes)|tests\/foebook)/, label: '證詞關與圖鑑', tests: ['./tests/foebook.smoke.ts'] },
  { pattern: /^(src\/ui\/(BattlePanel|battle\/)|src\/engine\/duel|tests\/(battle-words|duel-hand|first-tap))/, label: '戰鬥畫面', tests: ['./tests/battle-words.smoke.ts', './tests/first-tap.smoke.ts', './tests/architecture.smoke.ts', './tests/duel.smoke.ts', './tests/duel-hand.smoke.ts', './assets/battle/encounters/grade.smoke.ts'] },
  { pattern: /^(assets\/runtime\/capacity|scripts\/art-packs|src\/ui\/(Lineage|useBattle|world\/index))/, label: '圖包與戰鬥貼圖', tests: ['./assets/runtime/capacity/capacity.smoke.ts', './tests/packs.smoke.ts'] },
  { pattern: /^(scripts\/(check-actors|actor-heights|actors-pending)|assets\/map\/town048\/crowns\.ts|assets\/(portraits|avatars)|src\/ui\/(Face\.|art\.|avatars\.|world\/props)|src\/engine\/retell|src\/ui\/(Novel|Retelling|StoryPanel|Telling|sprites|useTravel)|src\/content\/(story|quests|roads|schema)|scripts\/(stretches|volume)|tests\/(retell|faces))/, label: '連讀頁與往回看', tests: ['./tests/retell.smoke.ts', './tests/faces.smoke.ts'] },
  { pattern: /^(src\/engine\/(retell|quest)|src\/content\/(schema|quests\/m7-(beds-and-boats|before-daybreak|open-granary|last-shift))|tests\/relive)/, label: '重演灰渡那一夜', tests: ['./tests/relive.smoke.ts'] },
  // 立盾平常幾顆星、紅牌子時幾顆，寫在這三個檔的句子裡；測試讀檔比對
  { pattern: /^src\/ui\/(first-tips|Campfire|Guide)/, label: '說到立盾的句子', tests: ['./tests/battle-words.smoke.ts'] },
  { pattern: /^(src\/(engine\/(chart|closing|retell)|save\/(actions|schema|server|types)|ui\/(aims|content|realm|Retelling|LookoutCall|LookoutSlip|StoryPanel|Coda|knight)|content\/(schema|story\/ch-g0-|quests\/(m3-ship-that-waits|m7-(nine-oclock|last-shift|pick-up-the-pen))))|tests\/coda)/, label: '填回名字、望海鏡與尾聲', tests: ['./tests/coda.smoke.ts'] },
  // 新對手要先登記替身；出題、插圖與戰鬥畫面變動時，也要確認安心顯示照樣能用
  { pattern: /^(assets\/(gentle\/|foes\/gentle-|scenes\/|battle\/masters\/|runtime\/capacity\/battle)|src\/content\/(foes|story\/|quests\/|roads\/)|src\/engine\/(duel\.ts|hearts|regalia)|src\/ui\/(art|avatars|battle-art|battle\/|BattlePanel|content\.ts|world\/(foe-map|ZoneScene|BattleScene)))/, label: '安心顯示', tests: ['gentle', 'review', 'trials', 'world'].map((n) => `./assets/gentle/${n}.smoke.ts`) },
  { pattern: /^(assets\/(map\/(atlas|kingdom048|route-depth|town048|folk066)|maps\/station-fit|runtime\/(paintPause|slices))|src\/ui\/world|src\/content\/maps)[/.]/, label: '分段鋪地與鎮民巡路', tests: ['./assets/runtime/slices.smoke.ts', './assets/map/atlas/fogUpload.smoke.ts', './assets/map/atlas/mist-start.smoke.ts', './assets/map/kingdom048/ripples.smoke.ts', './assets/map/kingdom048/segments.smoke.ts', './assets/map/route-depth/steps.smoke.ts', './assets/map/town048/floor.smoke.ts', './assets/maps/station-fit/frame.smoke.ts', './assets/map/folk066/patrol.smoke.ts', './assets/map/town-life/layout.smoke.ts', './assets/items/checks/exploration.smoke.ts'] },
  { pattern: /^src\/ui\//, label: '畫面', tests: ['./tests/engine.smoke.ts', './tests/leave.smoke.ts'] },
  { pattern: /^(src\/ui\/(Wayside|cleft-posts|realm|world\/(country|survey|KingdomScene))|src\/engine\/(realm|kingdom-walk|walls|bridges|creeks|ferry|landform\/(streams|tributaries))|src\/content\/(crossings|maps\/kingdom)|assets\/maps\/(wayside|ways070)\/|tests\/(wayside|kingdom-walk|walls|creeks))/, label: '王國大道', tests: ['./tests/wayside.smoke.ts', './tests/realm.smoke.ts', './tests/kingdom-walk.smoke.ts', './tests/walls.smoke.ts', './tests/creeks.smoke.ts', './assets/ref/bridge-audit070/gates.smoke.ts'] },
  { pattern: /^(src\/engine\/(roam\/|realm)|tests\/roam\.)/, label: '野外的失名者', tests: ['./tests/roam.smoke.ts'] },
  { pattern: /^(src\/(engine\/roam\/|save\/(actions|schema)|ui\/(roaming|[Dd]odge|useWild|wild|flow|useBattle|useWalk|useTravel|usePlay|Fights|Campfire|Nearby|Hud|world\/(herd|link|KingdomScene|detour)))|tests\/roaming)/, label: '野外的失名者接上大地圖', tests: ['./tests/roaming.smoke.ts'] },
  // 這兩支讀的是 foes.json 的數值：血量、力道和週期改了，打不打得贏、打贏賺多少都會變
  { pattern: /^src\/content\/foes\.json$/, label: '戰鬥數值表', tests: ['./tests/duel.smoke.ts', './assets/items/economy/economy.smoke.ts'] },
  { pattern: /^(src\/(content\/(haunts|foe-notes|foes|sites)|engine\/(roam\/|landform\/ecology)|save\/(actions|schema|server|types)|ui\/(wild|FoeOrigin|FoeBook|flow|Fights|packs))|dev-saves\/|tests\/wild)/, label: '野外的失名者：資料、存檔和獎勵', tests: ['./tests/wild.smoke.ts'] },
  { pattern: /^(src\/engine\/(spot|tries|mathgen-lost)|src\/ui\/(focus|back|Quiz|Practice|StoryPanel|Journal|Panels|content)|src\/content\/(story|quests|roads|readings)|tests\/reply)/, label: '答題以後', tests: ['./tests/reply.smoke.ts'] },
  // 哪一張畫面都可能多一顆關閉鈕、多聽一次 Esc，所以整個 src/ui/ 都看
  { pattern: /^(src\/ui\/|assets\/(map\/atlas|battle\/encounters)\/|tests\/back)/, label: '返回退一層', tests: ['./tests/back.smoke.ts'] },
  { pattern: /^(src\/ui\/world\/fx\/|assets\/map\/daylight\/sun|tests\/fx)/, label: '光影與特效', tests: ['./tests/fx.smoke.ts'] },
  { pattern: /^(src\/(content\/(truth|sites|stones|story|quests|roads|readings|schema)|engine\/truth|ui\/(truth\/|Notes|packs))|scripts\/(cited|links)|tests\/truth)/, label: '真的有這種事', tests: ['./tests/truth.smoke.ts'] },
  { pattern: /^src\/ui\/audio/, label: '聲音', tests: ['./tests/audio.smoke.ts'] },
  { pattern: /^(data\/[^/]+\.json|docs\/item-plan\.tsv)$/, label: '課綱、schema 與物品總表', tests: ['./tests/content.smoke.ts'] },
  { pattern: /^(src\/content\/(narration|story|quests|schema)|src\/ui\/(saga|Tasks|StoryPanel)|tests\/saga)/, label: '主線旁白', tests: ['./tests/saga.smoke.ts'] },
  { pattern: /^(src\/content\/(story|quests|roads|schema|remark)|src\/ui\/(Entry|Retelling)|tests\/titles)/, label: '標題與日記', tests: ['./tests/titles.smoke.ts', './tests/wording.smoke.ts'] },
  { pattern: /^(src\/(content\/(ponder|schema)|engine\/(ponder|company)|save\/(book|schema|server|types)|ui\/(Ponder|thoughts|Journal|useShelf))|tests\/ponder)/, label: '想一想', tests: ['./tests/ponder.smoke.ts'] },
  { pattern: /^(src\/(engine\/(stones|map)|content\/(stones|maps\/|quests\/|traces\/|plots)|ui\/(Stones|fonts\/moe))|tests\/stones)/, label: '名字石', tests: ['./tests/stones.smoke.ts'] },
  { pattern: /^(src\/(engine\/(paths|quest|retell|ponder)|save\/|content\/(habits|plots|schema|quests\/q)|ui\/(Paths|Tasks|StoryPanel|content))|tests\/paths)/, label: '同一件事走過的路', tests: ['./tests/paths.smoke.ts'] },
  { pattern: /^(src\/(content|ui)\/|tests\/wording)/, label: '用詞與年份', tests: ['./tests/wording.smoke.ts'] },
  { pattern: /^src\/content\//, label: '內容', tests: ['./tests/content.smoke.ts', './tests/objects.smoke.ts', './tests/zone.smoke.ts', './tests/quest.smoke.ts', './tests/trace.smoke.ts', './tests/reading.smoke.ts'], validateJson: true },
  // 圖有沒有登記。地圖、任務與痕跡的測試只引用圖的檔名，不看內容；圖刪了、改名了還有人引用，由 dangling 擋
  { pattern: /^assets\//, label: '素材', tests: ['./tests/content.smoke.ts', './tests/objects.smoke.ts', './tests/reading.smoke.ts'], validateJson: true },
  { pattern: /^assets\/.*\.tsx?$/, label: '素材的程式', tests: ['./tests/font.smoke.ts', './tests/zone.smoke.ts', './tests/quest.smoke.ts', './tests/trace.smoke.ts'] },
  { pattern: /^(src\/(engine\/map|content\/(maps\/|plots|traces\/)|ui\/(aims|Nearby|world\/ZoneScene))|assets\/(maps\/turns\/step|map\/aisles\/stance)|tests\/at-hand)/, label: '手邊的東西都按得到', tests: ['./tests/at-hand.smoke.ts'] },
  { pattern: /^(src\/(engine\/(foot|realm|creeks|roam\/)|content\/(haunts|maps\/kingdom)|ui\/(homes|FoeHome|FoeFace|FoeBook|RealmMap|wild|roaming|realm))|tests\/homes)/, label: '住下來的失名者在哪裡', tests: ['./tests/homes.smoke.ts'] },
  { pattern: /^(src\/(engine\/(quest|map)|content\/maps\/(everlight|lamp-harbor|three-lamps-harbor)|ui\/(aims|content|events|packs|RealmMap)|save\/actions)|assets\/map\/harbor070\/|tests\/ward)/, label: '城區', tests: ['./tests/ward.smoke.ts'] },
  { pattern: /^(src\/(engine\/mends|content\/(mends|maps\/|traces\/)|save\/(actions|schema|server|types)|ui\/(Mend|aims|sprites|useTravel))|scripts\/art-packs|tests\/mends)/, label: '一起蓋', tests: ['./tests/mends.smoke.ts'] },
  { pattern: /^(src\/content\/(story|quests|roads|clues|narration|novel)|scripts\/novel|src\/engine\/(novel|typeset)|src\/ui\/(clues|paras))/, label: '小說、線索與人名', tests: ['./tests/novel.smoke.ts', './tests/clues.smoke.ts', './tests/names.smoke.ts'] },
  { pattern: /./, label: '小龍的叫法', tests: ['./tests/dragon-word.smoke.ts'] },
  // 名字存在存檔裡，哪一張畫面都可能印到，所以整個 src/ui/ 都看
  { pattern: /^(src\/(save|engine|ui)\/|assets\/battle\/|scripts\/dragon-word|tests\/names)/, label: '名字與名牌', tests: ['./tests/names.smoke.ts'] },
  { pattern: /^(package\.json$|scripts\/proof|data\/(canon|proof)\/|src\/content\/(schema|truth))/, label: '文字合約', tests: ['./tests/proof.smoke.ts'] },
  { pattern: /^src\/content\/(readings\/|schema)/, label: '書庫', tests: ['./tests/reading.smoke.ts'] },
  { pattern: /^(src|assets|scripts\/modules)[/.].*tsx?$/, label: '模組界線', tests: ['./tests/architecture.smoke.ts'] },
  { pattern: /^(scripts\/(kit\/|modules\.|check-placements\.)|src\/content\/road-visits\.|tests\/developer-kit\.|package\.json|assets\/ref\/art-review070\/(motion|record)\.)/, label: '開發套件與生態見聞清冊', tests: ['./tests/developer-kit.smoke.ts'] },
  { pattern: /^daemon\//, label: 'daemon', tests: ['./tests/engine.smoke.ts'] },
  { pattern: /^tests\/(kit|page)/, label: '測試共用的工具', tests: ['./tests/kit.smoke.ts'] },
  { pattern: /^(scripts\/(passed|precommit-test|lanes|queue|typecheck|scope)|tests\/(passed|precommit))/, label: '提交檢查自己', tests: ['./tests/passed.smoke.ts', './tests/precommit.smoke.ts'] },
  { pattern: /^(src\/ui\/(Plate|figure-ink|early-ink|evidence|scene-ink|art-list)\.|assets\/(scenes\/|ref\/art-review070\/review)|tests\/scene-ink)/, label: '劇情插圖與圖上線索', tests: ['./tests/scene-ink.smoke.ts'] },
  { pattern: /^(scripts\/(doctor|assets)|src\/ui\/([Pp]eek|main|App)|assets\/(runtime\/monitor|ref\/(scene-check071|art-review070))|tests\/doctor)/, label: '健康檢查與檢查面板', tests: ['./tests/doctor.smoke.ts'] },
  { pattern: /^(scripts\/(publish-web|release|boot|build-demo|weight)|src\/ui\/(edition|Renewed|Outside|Sheets|useNotice|usePlay|packs|main-packs|Title)|src\/save\/(schema|types)|assets\/runtime\/steady|tests\/release)/, label: '開機與更新', tests: ['./tests/release.smoke.ts'] },
  // 走完整部作品要十來秒，只在改到「碰到什麼會演哪一段」的程式時跑；臺詞怎麼改都不影響
  { pattern: /^(src\/(engine\/(trigger|quest|retell|company)|ui\/aims)\.ts|tests\/trigger)/, label: '同一件事不演兩次', tests: ['./tests/trigger.smoke.ts'] },
  { pattern: /^(scripts\/check-triggers|src\/(engine\/(world-events|overheard)|content\/crossings|ui\/(useNotice|usePlay|useTravel|useStory|Inside|peek|roaming|Overheard|crossing))|tests\/world-events)/, label: '世界事件與轉場', tests: ['./tests/world-events.smoke.ts', './tests/observation-trigger.smoke.ts', './tests/crossing.smoke.ts', './tests/overheard.smoke.ts'] },
  { pattern: /^(scripts\/check-(placements|triggers)|assets\/maps\/ways070|src\/(engine\/trigger|ui\/(Inside|Nearby|Wayside|peek|realm|nature\/|world\/(hinterland|exploration)))|assets\/map\/road051|tests\/observation-trigger)/, label: '路旁觀察觸發', tests: ['./tests/observation-trigger.smoke.ts'] },
  { pattern: /^(src\/ui\/world\/(gait|walker)|assets\/map\/(party|folk066)\/|tests\/gait)/, label: '走路的步伐', tests: ['./tests/gait.smoke.ts'] },
  // 每一張受影響的地圖走一遍：小田、名字石、一起蓋的東西和任務都擺上去，擋不擋路只在這裡查
  { pattern: /^(src\/(engine\/(map|quest|trace|trail|plots|stones|mends|company|retell|reach)\.ts|content\/(maps\/(?!streets|kingdom)|quests\/|story\/|traces\/|roads\/|plots|stones|mends|schema)|save\/types)|data\/curriculum-map|scripts\/(check-quests|quest-progress)|assets\/map\/aisles\/|tests\/check-quests)/, label: '任務總檢查', tests: ['./tests/check-quests.smoke.ts'] },
  { pattern: /^(assets\/notes\/|src\/(ui\/Notes|content\/(story|quests|roads|readings)\/)|tests\/notes)/, label: '手札小註', tests: ['./tests/notes.smoke.ts'] },
  { pattern: /^(assets\/voice\/|docs\/voice-lines|scripts\/list-voice|src\/content\/(schema|story\/ch-g3-millstone-wall)|tests\/voice)/, label: '錄音', tests: ['./tests/voice.smoke.ts'] },
  { pattern: /^((src|assets)\/.*\.css$|src\/ui\/StoryPanel|tests\/layout)/, label: '版型', tests: ['./tests/layout.smoke.ts'] },
  { pattern: /^(src\/(engine\/plots|content\/(plots|maps\/))|scripts\/check-quests|tests\/plots)/, label: '種一塊地', tests: ['./tests/plots.smoke.ts'] },
  { pattern: /^(src\/(engine\/(chart|closing|retell)|save\/(actions|schema|server|types)|ui\/(aims|content|realm)|content\/(schema|story\/ch-g0-|quests\/m7-(nine-oclock|last-shift|pick-up-the-pen)))|tests\/(chart|closing))/, label: '地圖任務與闔書', tests: ['./tests/chart.smoke.ts', './tests/closing.smoke.ts'] },
  { pattern: /^(src\/(engine\/(hearts|breath|growth|reach|study|made|foe)|save\/(actions|schema|server|types)|ui\/(content|tally|useShelf|Peek|peek)|content\/(hearts|catalog|foes))|dev-saves\/midgame|tests\/(hearts|study|reach))/, label: '星星、複習與各科程度', tests: ['./tests/hearts.smoke.ts', './tests/study.smoke.ts', './tests/reach.smoke.ts'] },
  { pattern: /^(src\/(engine\/(folk|hands-core|map)|save\/(actions|types)|ui\/(aims|content)|content\/(folk\/|finds|shops|maps\/|schema))|tests\/(folk|finds))/, label: '順手幫忙與地上撿到的東西', tests: ['./tests/folk.smoke.ts', './tests/finds.smoke.ts'] },
  { pattern: /^(src\/(engine\/heavens|ui\/SkyDial)|assets\/map\/daylight\/(sun|calendar)|tests\/sky)/, label: '小天空', tests: ['./tests/sky.smoke.ts'] },
  { pattern: /^(src\/(engine\/(company|crest|closing|growth)|save\/(actions|schema|server|types)|content\/story\/ch-g0-)|tests\/(company|crest))/, label: '離隊與龍巢的紋章', tests: ['./tests/company.smoke.ts', './tests/crest.smoke.ts'] },
  { pattern: /^(src\/(engine\/react|ui\/audio|content\/(maps\/|schema))|tests\/react)/, label: '東西會回應', tests: ['./tests/react.smoke.ts'] },
  { pattern: /^(src\/ui\/world\/(ferry|walker|link)|tests\/ferry-motion)/, label: '搭船的動作', tests: ['./tests/ferry-motion.smoke.ts'] },
  { pattern: /^(src\/content\/(questions\/|banks|schema)|data\/(questions\/|curriculum|bank-seen)|scripts\/bank-doubts|tests\/(bank|curriculum))/, label: '題庫數量、課綱與答案', tests: ['./tests/bank.smoke.ts', './tests/curriculum.smoke.ts'] },
  { pattern: /^(src\/(content\/(roads\/|maps\/kingdom|schema)|ui\/(road\/|realm)|engine\/quest)|assets\/maps\/expedition\/|tests\/road)/, label: '走長路', tests: ['./tests/road.smoke.ts'] },
  // 把遊戲接起來玩一小段：搭驛馬、落敗回城、用東西回家再出城，地圖放棄，存檔寫不進去
  { pattern: /^(src\/(ui\/(use(Travel|Battle|Walk|Play|Shelf|Notice)|crossing|App|Safe|Hud|Sheets|loop-guard|storage|edition|flow|cover|inside-door|world-door|world\/(index|veil|nap|link))|save\/(book|actions|types)|engine\/kingdom-walk)|assets\/items\/checks\/consumables|tests\/play)/, label: '接起來玩一小段', tests: ['./tests/play.smoke.ts'] },
  { pattern: /^((src|assets)\/.*\.tsx?$|tests\/old-phone)/, label: '舊手機沒有的寫法', tests: ['./tests/old-phone.smoke.ts'] },
  { pattern: /^(src\/(content\/(maps|quests|traces)\/|engine\/(trace|quest)\.ts|ui\/(sprites|realm|battle-art|content|bundle|world\/(ZoneScene|foe-map|props|figures|survey))\b)|assets\/(gentle\/|map\/(details|traces|town048|ratio048|gestures|folk066|harbor070))|tests\/left-art)/, label: '留下的東西找得到圖', tests: ['./tests/left-art.smoke.ts'] },
  { pattern: /^(src\/content\/(quests|maps|story)\/|data\/quest-days|tests\/quest-days)/, label: '任務寫的第幾天', tests: ['./tests/quest-days.smoke.ts'] },
  { pattern: /^tests\/|\.(smoke|edge)\.tsx?$/, label: '測試的壞習慣', tests: ['./tests/habits.smoke.ts'] },
  // 共用型別/schema 變更：受影響模組全部（仍不跑無關模組）
  { pattern: /^(package\.json|tsconfig\.json)$/, label: '共用設定', tests: ['./tests/engine.smoke.ts', './tests/save.smoke.ts'] },
];

/** 還沒登記在哪條規則裡、只有改到測試本身才會跑的。只可以變少：登記好就從這裡拿掉。docs 查的是文件，文件不跑測試 */
const LOOSE = new Set(['docs']);
/** tests/ 裡沒有登記的測試：沒有登記，改壞了也沒有人知道 */
const listed = new Set(RULES.flatMap((r) => r.tests));
const stray = readdirSync('tests').filter((f) => /\.(smoke|edge)\.ts$/.test(f) && LOOSE.has(f.split('.')[0]!) === listed.has(`./tests/${f}`));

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

/** 太多測試都引用的共用檔（所有內容、格式、存檔的樣子）：全跑就等於全量，只照上面的規則挑 */
const HUBS = new Set(['src/ui/content.ts', 'src/ui/packs-all.ts', 'src/content/schema.ts', 'src/save/types.ts']);
let importers: Map<string, string[]> | undefined;
/** 測試自己寫著引用這個檔的，改了就跑，不必登記。美術夾的測試常常查 src/ 的規則，靠這個才不會漏 */
function direct(file: string): string[] {
  if (HUBS.has(file) || !/\.(tsx?|json)$/.test(file)) return [];
  if (!importers) {
    importers = new Map();
    for (const t of new Bun.Glob('{tests,assets,src}/**/*.{smoke,edge}.ts').scanSync('.')) if (!t.startsWith('assets/ref/'))
      for (const [, at] of readFileSync(t, 'utf-8').matchAll(/(?:from |import |import\()'(\.[^']+)'/g)) { const f = join(dirname(t), at!); importers.set(f, [...(importers.get(f) ?? []), `./${t}`]); }
  }
  return importers.get(file) ?? [];
}

function stagedFiles(): string[] {
  try {
    return execSync('git diff --cached --name-only --no-renames -z', { encoding: 'utf-8' }) // 改名要看得到舊檔名
      .split('\0')
      .filter(Boolean);
  } catch {
    return [];
  }
}

/** 讀檔、列資料夾，或引用了事先不知道的檔：看引用關係判斷不出它在查什麼 */
const READS = /node:(fs|child_process)|\bBun\b|from 'bun'|import\(\s*[^'")\s]/;
let links: ReturnType<typeof graph> | undefined;
/** 一支測試一路引用到的程式，和裡面有沒有讀檔的 */
const uses = new Map<string, { used: Set<string>; reads: boolean }>();
function usedBy(test: string): { used: Set<string>; reads: boolean } {
  let u = uses.get(test);
  if (!u) { const used = reach((links ??= graph()), [test.slice(2)]); uses.set(test, (u = { used, reads: [...used].some((f) => READS.test(readFileSync(f, 'utf-8'))) })); }
  return u;
}
/** 這支測試碰不碰得到這個程式檔。一路引用都沒有用到、也不讀檔的測試，程式怎麼改它的結果都一樣，不必跑 */
function touches(test: string, file: string): boolean {
  if (!/^(src|assets)\/.*\.tsx?$/.test(file) || file.endsWith('.d.ts') || !existsSync(file)) return true;
  const { used, reads } = usedBy(test);
  return !used.size || used.has(file) || reads;
}
/** 改了這些檔，要跑哪幾支測試 */
function pick(files: readonly string[], seen?: (rule: Rule, file: string) => void): Set<string> {
  const out = new Set<string>();
  for (const file of files.filter((f) => !f.endsWith('.md'))) {
    [...nearby(file), ...direct(file)].forEach((t) => out.add(t));
    for (const rule of RULES) if (rule.pattern.test(file)) { seen?.(rule, file); rule.tests.filter((t) => !out.has(t) && touches(t, file)).forEach((t) => out.add(t)); }
  }
  return out;
}
/** 沒有紀錄證明通過的提交，各要跑哪幾支：和每一個上層都不同的才算 */
const owing = (commits: string[][][]): Set<string> => new Set(commits.flatMap((sides) => { const [first, ...rest] = sides.map((f) => pick(f)); return [...first!].filter((t) => rest.every((r) => r.has(t))); }));
/** 健康檢查用：從某個提交到現在改到的、又沒有紀錄證明通過的測試（scripts/doctor.ts） */
function due(from: string): string[] {
  const now = unsaved(), late = owing([...unproven(from, 'HEAD'), [now]]);
  return [...pick([...new Set([...stagedAgainst(from), ...now])])].filter((t) => late.has(t)).sort();
}
// 只印出改到這些檔要跑哪幾支，不真的跑：bun run precommit --pick 檔名…
if (process.argv[2] === '--pick') { console.log([...pick(process.argv.slice(3))].sort().join('\n')); process.exit(0); }
if (process.argv[2] === '--due') { console.log(due(process.argv[3]!).join('\n')); process.exit(0); }

const began = performance.now(), seconds = (from = began): string => ((performance.now() - from) / 1000).toFixed(1);
const named = process.argv.slice(2), files = named.length > 0 ? named : stagedFiles();

// 文字合約（docs/text-contract.md）：登記過的原句還在不在、有沒有太早說破。設定集是 .md，所以要在「僅文件」之前查。
// 看的是準備提交的那一份：只加入一部分改動，或加入以後又把檔案改回來，也查得到
const proof = check(files, treeOf(named.length > 0 ? null : ''));
if (proof?.look.length) console.log(`[precommit] 文字合約，要看一下（不擋）：\n${proof.look.join('\n')}`);
if (proof?.bad.length) {
  console.error(`[precommit] 文字合約沒過：\n${proof.bad.join('\n')}`);
  process.exit(1);
}

const codeFiles = files.filter((f) => !f.endsWith('.md') && !onlyVersion(f)); // 文件不跑測試，只改版號也一樣

if (codeFiles.length === 0) {
  console.log('[precommit] 僅文件變更，跳過測試');
  process.exit(0);
}

/** 改了這個檔，型別可不可能變。只由載入清單帶進來的 JSON 一律當 unknown（scripts/typecheck.ts），內容怎麼改都不影響 */
function typed(file: string): boolean {
  if (/\.(tsx?|mts)$|^(package|tsconfig[^/]*)\.json$|^bun\.lockb?$/.test(file)) return true;
  if (!file.endsWith('.json')) return false;
  if (!existsSync(file)) return true;
  try {
    const users = execSync(`git grep -lF -e "/${basename(file)}'" -e '/${basename(file)}"' -- "*.ts" "*.tsx"`, { encoding: 'utf-8' }).split('\n').filter(Boolean);
    return users.some((f) => !LIST.test(f));
  } catch { return false; } // 沒有程式直接引用
}

/** 圖、聲音、字型刪了或改名了，程式還寫著舊檔名的地方。一次性的稽核（assets/ref）不算 */
function dangling(files: readonly string[]): string[] {
  const gone = files.filter((f) => !existsSync(f) && !/\.(tsx?|md)$/.test(f)), kinds = new Set(gone.map((f) => extname(f) || basename(f)));
  if (!gone.length) return [];
  const found = spawnSync('git', ['grep', '-FI', '--null', '-f', '-', '--', '*.ts', '*.tsx', '*.css', '*.html', ':!assets/ref'], { input: [...kinds].join('\n'), encoding: 'utf-8', maxBuffer: 1 << 28 });
  if (found.status !== 0 && found.status !== 1) throw new Error(`找不出誰還引用刪掉的檔：${found.stderr}`);
  const lost = new Set(gone), out = new Set<string>();
  for (const line of found.stdout.split('\n').filter(Boolean)) {
    const [from, text] = line.split('\0') as [string, string];
    for (const [, path] of text.matchAll(/['"`(]([^'"`()\s?#]+)(?=['"`)?#])/g)) {
      const hit = [join(dirname(from), path!), join(path!)].find((f) => lost.has(f));
      if (hit) out.add(`${from} 還在用 ${hit}`);
    }
  }
  return [...out];
}
if (stray.length && codeFiles.some((f) => /^(tests\/|scripts\/precommit-test)/.test(f))) {
  console.error(`[precommit] 沒過：這幾支測試要登記在 scripts/precommit-test.ts 的一條規則裡，改到哪些檔才會跑；已經登記的，從 LOOSE 拿掉\n  ${stray.join('\n  ')}`); process.exit(1);
}
// 合併時，我們刪掉的圖，對方可能剛剛才開始用；那要和對方比才看得到
const other = named.length ? null : otherSide(), broken = dangling([...new Set([...codeFiles, ...(other ? stagedAgainst(other) : [])])]);
if (broken.length) { console.error(`[precommit] 沒過：檔案刪掉或改名了，還有程式引用舊檔名\n  ${broken.join('\n  ')}`); process.exit(1); }

const labels = new Set<string>();
const contentJson = new Set<string>(); // 只驗題庫/劇本檔，不含課綱、schema、存檔等其他 JSON
const tests = pick(codeFiles, (rule, file) => { labels.add(rule.label); if (rule.validateJson && file.endsWith('.json') && existsSync(file)) contentJson.add(file); });
// 合併：只和我們這邊不同、和對方一模一樣的，對方提交時已經跑過（scripts/passed.ts）。兩邊都改到的、衝突解過的、對方沒有紀錄的才跑
let types = files.some((f) => /\.tsx?$/.test(f)) || codeFiles.some(typed);
// 還在等主人點頭，所以先不啟用；要試用時加環境變數 PRECOMMIT_SKIP_PROVEN=1
if (other && process.env.PRECOMMIT_SKIP_PROVEN) {
  const mine = stagedAgainst(other), debt = unproven('HEAD', other), keep = new Set([...pick(mine), ...owing(debt)]), all = tests.size;
  for (const t of [...tests]) if (!keep.has(t) && !mine.some((f) => usedBy(t).used.has(f))) tests.delete(t);
  types &&= [...mine, ...debt.flat(2)].some(typed);
  console.log(`[precommit] 合併：${all} 支裡有 ${all - tests.size} 支，對方已經跑過而且沒有再改，不重跑${debt.length ? `；對方有 ${debt.length} 筆提交沒有通過紀錄，改到的照跑` : ''}`);
}

console.log(`[precommit] 變更模組：${[...labels].join('、') || '（未對照，僅 typecheck）'}`);

// 後面開始吃電腦：同時最多兩個人，沒有位子就在這裡等（scripts/queue.ts）。前面那些很快，不必排
const lined = performance.now(), leave = await seat(join(resolve(execSync('git rev-parse --git-common-dir', { encoding: 'utf-8' }).trim()), 'precommit-line'), basename(process.cwd()), (text) => console.log(`[precommit] ${text}`)), waited = (performance.now() - lined) / 1000;
/** 還沒做完的，各在跑什麼 */
const busy = new Map<string, string>();
/** 這一次暫存的東西都放這裡，測試自己開的暫存資料夾也是；不管怎麼結束都會清掉 */
const notes = mkdtempSync(join(tmpdir(), 'precommit-'));
/** 整次的總時限，從輪到自己開始算。停掉以後直接結束，不等任何東西，位子才真的空得出來 */
const clock = curfew(() => { console.error(`[precommit] 沒過：跑了 ${LIMIT / 60_000} 分鐘還沒完，全部停掉，不讓後面的人一直等。多半是有測試轉不完，還在跑的是\n${[...busy].map(([label, what]) => `  ${label}：${what}`).join('\n')}`); process.exit(1); }, LIMIT, notes);

/** 跑一個子行程，回傳用了幾 CPU 秒；quiet 的等做完再一次印出來，才不會和另一個的輸出混在一起 */
let cpu = 0;
const failed: string[] = [], spent: string[] = [];
async function run(label: string, cmd: string[], quiet = false, env: Record<string, string | undefined> = {}): Promise<number> {
  const from = performance.now(), child = Bun.spawn(cmd, { detached: true, env: { ...process.env, TMPDIR: notes, ...env }, stdin: 'ignore', stdout: quiet ? 'pipe' : 'inherit', stderr: quiet ? 'pipe' : 'inherit' });
  clock.watch(child); busy.set(label, cmd.filter((c) => c.startsWith('./')).join(' ') || cmd.join(' '));
  const said = quiet ? await Promise.all([new Response(child.stdout as ReadableStream).text(), new Response(child.stderr as ReadableStream).text()]) : [];
  if (await child.exited) failed.push(label);
  busy.delete(label);
  if (said.join('').trim()) console.error(said.join('').trim());
  const used = Number(child.resourceUsage()?.cpuTime.total ?? 0) / 1e6;
  cpu += used; spent.push(`${label} ${seconds(from)}`);
  return used;
}

// 1) 題庫/內容 JSON schema 驗證（只驗變更檔）。格式不對，後面的測試一定也壞，先停下來
if (contentJson.size > 0) await run('格式', ['bun', 'run', 'scripts/validate-content.ts', ...contentJson]);
if (failed.length) process.exit(1);

// 2) 兩條線同時做，一條線一個行程，照上次的秒數分成差不多久（scripts/lanes.ts）：
//    增量 typecheck：上次的結果留在 precommit.tsbuildinfo（不進 git），只重查有變的檔和受牽連的檔；
//    增量 smoke + edge test：跟地區走的檢查只看受影響的地區。
const zones = zonesOf(files), some = !!zones;
if (zones?.length) console.log(`[precommit] 跟地區走的檢查只看：${zones.join('、')}`);
const kind = types ? typesOf(files) : null, [after, beside] = split([...tests], kind, some), took: Record<string, number> = {}, waits: Record<string, number> = {};
/** 每支給 120 秒：好幾個人同時用一臺電腦時，走遍全書的檢查會超過預設的 5 秒；放寬等候，檢查的內容不變 */
async function lane(label: string, list: readonly string[], quiet: boolean): Promise<void> {
  if (!list.length) return;
  const note = join(notes, `${label}.xml`), used = await run(label, ['bun', 'test', '--timeout', '120000', '--reporter=junit', `--reporter-outfile=${note}`, ...list], quiet, { PRECOMMIT_ZONES: zones?.join(',') });
  if (existsSync(note)) { const text = readFileSync(note, 'utf-8'); Object.assign(took, spentIn(text, used, some)); Object.assign(waits, waitedIn(text, some)); }
}
await Promise.all([
  (async () => { if (kind) took[kind] = await run('型別', ['bun', 'scripts/typecheck.ts'], true); await lane(kind ? '型別後面的測試' : '另一半測試', after, true); })(),
  lane('測試', beside, false),
]);
const slow = slower(waits, loadavg()[0]! / availableParallelism());
if (slow.length) console.log(`[precommit] 比上次慢很多，要看一下是不是遊戲變慢了（不擋）：\n${slow.map(([name, was, now]) => `  ${name}：上次 ${was.toFixed(1)} 秒，這次 ${now.toFixed(1)} 秒`).join('\n')}`);
// 變慢的先不當成新的標準，不然再跑一次就看不到了；真的提交過了才算
if (named.length || failed.length) for (const [name] of slow) delete took[name];
learn(took); clock.done(); leave();

const own = process.cpuUsage(), total = `${seconds(began + waited * 1000)} 秒（${waited >= 1 ? `不算排隊 ${waited.toFixed(0)} 秒；` : ''}${spent.join('、')}；CPU ${(cpu + (own.user + own.system) / 1e6).toFixed(1)} 秒）`;
if (failed.length) { console.error(`[precommit] 沒過：${failed.join('、')}。${total}`); process.exit(1); }
if (!named.length) remember(other);
console.log(`[precommit] 通過，${total}`);
