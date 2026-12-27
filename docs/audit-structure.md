# 模組化與疊床架屋檢查

2026-12-27，以 0.6.15（417c7622）量測。想看最新狀況請跑 `bun run modules`；想知道某個檔被誰用到，跑 `bun run modules <檔案路徑>`。

## 先說結論

- **地基是好的。** 規則、存檔、內容、畫面分得很乾淨，`src/` 裡沒有越層，也沒有循環引用。
- **疊床架屋是真的，集中在一個地方。** 美術資料夾 `assets/` 裡有 213 個遊戲會執行的程式檔（約 1.58 萬行），散在 75 個資料夾，很多夾名帶著交件編號。每收一包就多一層，舊的那層通常還在。它們多半有用，問題是同一件事散在好幾層，改一個人的身高要先找出是哪一張表說了算。
- **真正可以丟的不多，也不影響玩家。** 沒有人引用的約 4,500 行、已套用的補丁 125 份。玩家不會下載到這些，丟掉只會讓找東西快一點，不會讓遊戲變快。
- **最有害的是檢查沒有接上。** `assets/` 有 112 份測試，其中 88 份提交時從來不會自動跑，所以有 5 個錯誤亮著紅燈卻沒有人知道。這次已經接上。
- **不要大搬家。** 一次只搬一個功能，而且先擋住新的一層再搬。

| 馬上做 | 0.7.0 做 | 以後做 | 不要做 |
|---|---|---|---|
| 收下這次的三項整理（下一節） | 收掉海港、城區後，拆開山景與布景的循環引用 | 執行期程式一次一個功能搬進 `src/ui/world/` | 一次把 `assets/` 的程式全部搬走 |
| 把下面的交件規則貼進給 Codex 的分工單 | 人物的圖、身高、別名併成一張表 | 王國移動限制的三層併進規則層 | 為了整齊合併亂數、漸層這類小函式 |
| 兩個小站的尺寸表更新（之字坡、青竹渡） | `ZoneScene` 改成「裝飾清單」 | 刪掉已停用的長路畫面與試走版 | 改圖檔名、物件代號、圖包名稱 |
| 收 ferry071 時把 `lettering.ts` 搬到 `src/ui/world/` | 補四個缺字，並讓字型檢查看得到 `assets/` | 寫在程式裡的長文字搬到內容 JSON | 引入新框架或外部依賴分析工具 |
| | 驗收工具從 `assets/ref/` 併進 `scripts/` | 清掉已套用的補丁 | |

## 這次已經做掉的三項

1. **界線有人守了。** 新增 `scripts/modules.ts`（計算誰引用誰）與三條檢查，放在 `tests/architecture.smoke.ts`：
   - 遊戲會用到的程式只能放在現有的 75 個資料夾（另預留海港正在用的 `harbor070`）；新資料夾只能放圖和 `sheet.ts`。
   - 遊戲不能引用 `assets/ref/`。
   - 除了已知的那一組，不能有新的循環引用。
   - 驗證：故意加一個新程式夾會被擋；改名成 `sheet.ts` 就放行。拿 ferry071 分支來跑也全部通過。
2. **改到哪裡就自動測哪裡。** `scripts/precommit-test.ts` 現在會找離變更檔最近的 `assets/` 測試來跑，不必再逐夾手寫對照。型別檢查也改成只重查有變的部分：這臺機器忙碌時，全部重查要 48 秒處理器時間，沒變時 10 秒，改一個檔 20 秒。第一次提交仍要全部查一次。後來又縮了一次，見下面「提交檢查要多久」。
3. **長明城出城的兩張圖固定放在同一包。** 原本照檔名順序輪流分到兩包，前面多一張圖就會被擠開，出城可能得多抓一包。這就是五個紅燈之一，現在轉綠。圖包名稱與數量不變。

結果：型別檢查通過；`assets/` 裡 609 項測試全過（不含 `assets/ref/`）；提交檢查全程通過，忙碌時 40 秒。

剩下四個紅燈都在 `assets/ref/` 的一次性稽核裡（`roomqa069` 一個、`station-audit` 兩個、`forgotten-layers` 一個）。前三個是內容改過而稽核還寫著舊數字，最後一個載入舊草稿時格式不合。遊戲本身沒有壞。

> `tests/trace.smoke.ts` 有一項會在機器忙碌時超過 5 秒而失敗，這次跑完四次裡有兩次。沒有改到它，建議放寬時限或拆開。

## 提交檢查要多久

目標是電腦不忙時 30 秒內（`AGENTS.md`「測試原則」）。2026-12-27 在四核心的機器上量，當時還有別人在跑，所以每一列都寫出那時的系統負載。每種都真的改檔，並帶著平常會一起提交的檔。

| 改了什麼 | 以前（負載約 10）：實際／CPU | 現在：實際／CPU | 負載 | 現在最花時間的 |
|---|---|---|---|---|
| 一條支線的英文臺詞，加 `docs/voice-lines.tsv` | 86／66 秒 | 21／29 秒 | 4–5 | 全書步調、世界的痕跡、用詞 |
| 上一列再加鎮民擺設（`town-life/layout.ts`）與 `art.ts` | 沒量 | 33／56 秒 | 8 | 測試 31 秒、型別 17 秒 |
| 一章主線的英文臺詞，加 `docs/voice-lines.tsv` | 48／28 秒，另加型別 CPU 約 26 | 19／26 秒 | 6–7 | 全書步調、安心抽題 |
| 一張地圖 | 76／57 秒，另加型別 CPU 約 36 | 12／21 秒 | 7 | 用詞、一個地方最多四條支線、名字石 |
| `src/ui` 一個元件 | 28／20 秒，另加型別 CPU 約 7 | 12／18 秒 | 7 | 型別 |
| `src/engine` 一個檔，多匯出一個名稱 | 48／43 秒 | 25／51 秒 | 8 | 型別、戰鬥數值表 |
| 一張圖和 `MANIFEST.md` | 27／28 秒 | 2／3 秒 | 8 | 內容 |

- 「以前」是只傳檔名量的：第一列只有支線、沒有錄音清單；「另加型別」是真的改了檔才有的時間，要再加上去。元件與圖兩列的「以前」在負載 5 到 8 時量。
- **超過 30 秒的情況：** 劇本和程式一起改（第二列），要同時查型別和測試，負載 8 時 33 秒。引擎檔最接近上限，負載 18 時要 76 秒。`src/engine/map.ts` 或共用資料（`plots.json`、`stones.json`、`schema.ts`、`package.json`）改了，每個地區都要重走一遍，也會更久。
- 最近 300 筆提交裡，改到劇本、地圖或痕跡的有 67 筆。照一起改到的檔來算，現在約 50 筆能只查受影響的地區。
- 單一行程最多用到 1.9 GB 記憶體。

**怎麼量：** `bun run precommit <檔名…>`，不必真的提交。最後一行是總秒數、每一步的秒數與 CPU 秒數。每一項測試的時間印在它後面的方括號裡；在 AI 代理的環境裡 `bun test` 會藏起通過的項目，前面加 `env -u CLAUDECODE -u AI_AGENT`。

**怎麼縮的：**

1. 名字石與街景逐區走一遍，占掉大半時間。`scripts/scope.ts` 從改到的檔算出受影響的地區，這兩項只查那些；結局、代號或先決條件變了，連提到它的地區一起查。文件、字型、圖，以及這兩項測試一路引用都碰不到的程式，和擺設無關，一起提交也不會變成全部查。改到擺設用的程式、共用資料或刪了檔，照樣全部查。單獨跑測試檔也是全部查。
2. 擺設完全相同的場面只走一次（`scripts/check-quests.ts`），走地圖時先記好擋路的格子，任務的先後關係只算一次。
3. 只由載入清單帶進來的 JSON 不推型別（`scripts/typecheck.ts`）；完整的檢查仍是 `bun run typecheck`。
4. 程式檔照引用關係挑測試：測試一路引用都碰不到、也不讀檔的，就不跑。圖檔不再跑地圖、任務與痕跡的測試；它們原本會順便發現圖不見了，現在改由下一點來擋。
5. 刪掉或改名的圖、聲音、字型，直接找還有哪個程式寫著舊檔名，找到就擋，並印出是哪一個檔。不到 0.2 秒。

**每一支測試都要登記。** `tests/` 裡的測試要寫進 `scripts/precommit-test.ts` 的一條規則，改到相關的檔才會跑；新增測試忘了登記，提交時會擋下並列出來。還沒登記的二十八支記在同一檔的 `LOOSE`，只可以變少。

**怎麼確認沒有變弱：** 故意弄壞 28 種（斷掉的 next、重複代號、超過字數、用詞、字型缺字、擋門、年份、漏登記插圖、跨層引用、存檔欄位沒有預設值、答案不對、日記重複、同地點放行五條、型別錯誤……），改前改後都擋下，失敗的項目也一樣。另外弄亂 9 種跨地區的情況，「只看受影響的」和「全部查」說出的問題完全相同。

這份清單第一次漏了一種：刪掉或改名一張還在用的圖（`assets/maps/ways070/01.webp`），曾經會放行。補上第 5 點以後，刪圖、圖改名、刪字型都會擋下。程式引用的 6,726 個圖檔與字型檔逐一核對過，每一個被刪都認得出來。只有用變數拼出來的檔名認不出來：遊戲程式目前沒有這種寫法，少數工具和測試有。和擺設有關的弄壞方式，也都帶著錄音清單、字表與鎮民程式重跑一次，照樣擋下。

## 一、模組地圖

箭頭方向是「被用 ← 使用」：`content` ← `engine` ← `save` ← `ui` ← `host`。

| 位置 | 檔數 | 行數 | 說明 |
|---|---|---|---|
| `src/content` | 21 | 3,821 | 內容與格式，不含 JSON |
| `src/engine` | 111 | 13,628 | 規則、出題 |
| `src/save` | 6 | 1,228 | 存檔 |
| `src/ui` | 180 | 27,055 | 畫面，其中 11,531 行是自動產生的圖片登記 |
| `src/host` | 6 | 136 | 接進 Muse space |
| `assets` 遊戲會用 | 213 | 15,760 | 另有 8 份樣式 |
| `scripts`／`tests` | 22／89 | 2,789／10,627 | |

**越層與循環**

- `src/` 內：沒有。
- `assets/` 與 `src/ui` 互相引用：`src/ui/world` 用 `assets/map` 99 處，反過來 `assets` 也用 `src/ui`（道具 17、地圖 17、戰鬥 13、執行期 7）。所以 `assets/` 的程式其實就是畫面層的一部分，只是放錯抽屜。
- 執行期循環只有一組：`horizon/foothills` → `horizon/terrain` → `millstone/scenery` → `horizon/vista` → `horizon/foothills`。原因是 `scenery` 只想借 `vista` 裡的一張資料表。把 `vistas` 表抽成純資料檔即可，約動 3 檔。海港與城區兩條分支正在改這兩個檔，所以這次沒動。

**最大的檔**（不算產生檔）：`content/schema.ts` 1,066、`world/ZoneScene.ts` 892、`world/BattleScene.ts` 782、`gentle/reviewed.ts` 706、`scripts/pace.ts` 569、`save/actions.ts` 540、`battle-art.ts` 473。

**引用最多東西的檔**：`ZoneScene.ts` 引用 57 個，其中 39 個在 `assets/`；`world/country.ts` 32 個，其中 24 個在 `assets/`。

**改一次要動最多檔的事**（最近 1,100 次提交）

| 做什麼 | 通常要一起改 |
|---|---|
| 加一張插圖 | 圖、`art-list.ts`（自動）、`gentle/reviewed.ts`（手寫，最近改了 70 次，全專案最多） |
| 加一個人 | `art.ts`、`avatars.ts`、`town048/people.ts`、`town-life/layout.ts`、文件 |
| 加一種動作 | `save/actions.ts` 與 `App.tsx`（九成一起改） |
| 加一種存檔欄位 | `save/schema.ts` 與 `save/types.ts`（每次都一起） |

已經做好的：`App.tsx` 和 `BattlePanel` 都拆過，存檔規則只有一份，下載、音效、圖包快取也各只有一份。樣式很健康，510 個類別裡沒有確定無用的。

## 二、`assets/` 程式分類

| 類別 | 檔數 | 行數 |
|---|---|---|
| 遊戲執行會用 | 221 | 16,838 |
| 打包與檢查腳本會用 | 4 | 187 |
| 測試 | 112 | 5,856 |
| 只有測試在用 | 22 | 2,497 |
| 沒有人引用（含手動工具） | 56 | 4,693 |

含樣式檔，以整理前計算。`bun run modules` 的後兩類會因怎麼認定測試檔而差一兩份。

**遊戲會用，依功能分組**（數字為執行期行數）

| 功能 | 現在散在 |
|---|---|
| 城鎮地面與鋪面 | terrain048 381、paths049 195、verge 310、sightline 90、rooms069 441、streets 210 |
| 城鎮布景與添置 | millstone 550、town-life 167、after049 176、craft049 81、errands 78、old-city 50、props055 25、roomart069 28、continuity 55 |
| 人物與走路 | town048 228、folk066 426、party 464、gestures 284、ratio048 85 |
| 天光與影子 | daylight 536、living049 201、route-depth 404、motion 358 |
| 山景與遠景 | horizon 487、atlas 500、atlas053 124、watch050 96 |
| 王國的路與岸 | banks054 366、crossings070 82、footpaths 204、road051 149、kingdom048 238、turns 243、route-land 224、grounding 90 |
| 小站與聚落 | station-fit 415、station-life 404、stations 39、boroughs 52、ways070 264、depth 71、expedition 112 |
| 戰鬥 | battle 及其下各夾 約 1,800 |
| 安心顯示 | gentle 1,453 |
| 介面零件 | ui 1,274、items 約 660、opening 22、voice 101、runtime 437 |

### 同一件事有好幾份，該留哪一份

| 事情 | 現在 | 建議留 | 害處 |
|---|---|---|---|
| 哪張圖給哪個人 | `ui/art.ts`、`ui/avatars.ts`、`town048/people.ts`、`world/props.ts` 的例外、`world/figures.ts`、`gentle/world.ts` | `people.ts` 併成唯一的人物表，其他由它推算 | **真的有害。** 120 筆登記裡約 29 筆已經不生效，看不出來 |
| 人的身高 | `station-heights`、`scale` 舊表、`people` 的 `metres` 與 `pixels`、`verge/sizing` 的 `heights`、對手的 `height` | 併進同一張人物表 | **真的有害。** `ZoneScene.ts:399` 要試四層；`verge/sizing` 的 23 筆現在一筆都沒生效 |
| 圖的原始尺寸 | `station-fit/sizes.ts` 手抄、`streets/*/sheet.ts` 手寫 | 改由 `bun run content` 量好寫進登記檔 | **真的有害。** 手抄 65 張裡有 2 張已過期：之字坡 507 應為 512、青竹渡 491 應為 529。屋子位置不受影響，只差取景高度 |
| 哪張圖給哪個建築或物件 | `details.ts`（190 筆手寫）、errands、old-city、props055、after049、roomart069、rooms069、millstone、ratio048、streets | 照 `streets/catalog` 的做法：每夾一份 `sheet.ts`，由登記程式收齊 | 有害，新增一張要找對表 |
| 王國裡哪裡不能走 | `footpaths/paths`、`crossings070/bridges`、`banks054/channel` | 併進 `src/engine/`，比照 ferry 的做法 | 有害，這是規則，卻放在美術夾 |
| 長度與比例尺 | `map/scale`、`expedition/scale`、`station-fit/measure`、`stations/prop-widths` | 比例只留 `map/scale`，其餘是資料 | 看起來亂，還沒有算錯 |
| 光與影 | 六處各管一段 | 分工合理，都留；改成同一種接法 | 害處在 `ZoneScene` 要逐一接 |
| 走路 | `gait`、`walker`、`party`、`folk066`、`gestures` | 都留，搬家時放同一夾 | 看起來亂 |
| 亂數、漸層 | 亂數約 9 份、漸層約 8 份 | 不動，順手再併 | 看起來亂 |
| 找路與擺位檢查 | `check-quests`、`scene-objects`、`aisles`、`roomqa069`、`station-audit`、`scene-check071`、`city-harbor070` | `check-quests` 管走得到，`scene-check071` 管看起來對；其餘用完封存 | 有害，舊的已經過期亮紅燈 |

### 三個大場景

- **`ZoneScene`（892 行）最需要整理。** 建立場景時依序呼叫十二種以上的裝飾，更新時再逐一呼叫一次，離開時再逐一收拾。每加一層就要改三個地方，漏掉收拾就會殘留。還有 5 處寫死人物或建築代號（希爾薇、磨坊、老狗兩處、三個有火漆印的地方），應該寫進地圖資料。
- **`BattleScene`（782 行）可以先不動。** 裡面七處認得特定對手，都是各自的專屬招式，合理。
- **`KingdomScene`（約 250 行）健康。** ferry071 還會讓它更短。

執行期程式裡寫死地區或物件代號的地方約 99 處，最多的是 `daylight/scenery` 13、`millstone/streets` 10、`terrain048/wood` 6。

**建議的「裝飾清單」**：每一種裝飾交出同樣的四個動作（擺上、每幀更新、任務完成後換樣子、收掉），`ZoneScene` 只走一遍清單。動 1 個大檔加約 12 個小檔，風險中等，可以一次換一種。驗證方法是同一存檔前後截圖比對，並連續進出 20 次看物件數有沒有增加。

## 三、死碼與死檔（只列，沒有刪）

**把握高：沒有任何遊戲入口走得到**

| 東西 | 行數 | 說明 |
|---|---|---|
| `src/ui/road/LongRoad.tsx`、`paint.ts` | 223 | 舊的長路畫面。`walk.ts`、`art.ts` 還在用，不能一起刪 |
| `maps/expedition/` 的 `terrain`、`main`、`street`、`town`、`town-build`、`build`、`lessons`、`eco/air`、`eco/water` | 約 1,550 | 舊的試走版，仍有測試牽著 |
| `map/daylight/road.ts` | 38 | 只給舊長路用 |
| `map/sheets.ts` | 33 | 已由 `details.ts` 取代 |
| `maps/depth/Landmarks.ts`、`current.ts`、`layout.ts` | 197 | 已被取代 |
| `items/pack/` 的 `build`、`model`、`screen`、`pack.css` 與其測試 | 508 | 舊的負重試玩 |
| `map/travel-talk/` | 395 | 已改接進 `src/` |

**把握中：可能還有人手動用**：`map/atlas053` 的製圖四檔（435）、`battle/encounters/frequency.ts`、`battle/trials/paired.ts` 與 `partner-035.fixture.ts`、`castle-turn/check.ts`、`map/wild/sheet.ts`；兩行轉址 `castle-turn/avenue.ts` 與 `battle/worn/regalia.ts`。

**不是死碼，請留著**：`src/host/`（給 Muse 用）、`artbook/build`、`map/measure`、`runtime/capacity/audit`、`voice/register`、`voice/pending`、`assets/ref/atelier`。

**沒人用的匯出**：完全沒人用 32 個，只有測試用 33 個，約 152 個只在自己檔內用、不必匯出。例如 `items/pack/Dressing.tsx` 的 `Dressing` 與 `matchesSlot`、`route-land/fields` 的 `embankment`、`turns/shoulder` 的 `bank`、`engine/battle` 的 `CRIT_MULTIPLIER`、`engine/map` 的 `travel`、`ui/content` 的 `storyOf`。把握中，刪之前逐個再查。

**樣式**：約 8 個疑似沒用的類別是程式組出來的名字，不能刪。

**補丁 127 份（13,821 行）**：24 份可確定已套用，101 份套用後又改寫過，2 份從沒套用（`maps/depth/bake.patch` 是製圖工具；`ref/traces060/north-store.patch` 已決定不用）。沒有任何一份是等著要接的功能。可在某次出版前整批刪除，歷史仍在 Git。

**順手發現的缺字與用詞**

- `assets/` 程式裡有約 2.2 萬個中文字，除了路邊見聞，都不受用詞與字型檢查。
- 四處的字不在字型檔裡，會變成系統字：`map/atlas/index.ts:34`「鸚」、`map/memory/echoes.ts` 的「捎」與「盅」、`map/wheel055/Picture.tsx:26`「漣漪」。
- `gentle/reading-shore.ts` 用了「趕緊」，照專案用詞應為「趕快」。

## 四、目標結構與步驟

```
src/engine/     規則，包含「哪裡能走、要不要搭船」
src/ui/world/   場景與畫法，依功能分夾：figures 人物、ground 地面、light 天光、
                town 城鎮、kingdom 王國、decor 布景
src/content/    給玩家看的字、人物與地點的資料
assets/         圖、聲音，以及每夾一份 sheet.ts
scripts/        會重複用的檢查與製圖工具
assets/ref/     參考圖與一次性紀錄，遊戲不能引用
```

原則：**資料夾用「這是什麼」命名，不用「第幾次交件」命名。** 圖檔留在原地，檔名、代號、圖包名稱都不改。

| 步驟 | 做法 | 動幾檔 | 風險 | 怎麼驗證 | 值得嗎 |
|---|---|---|---|---|---|
| 1 擋住新的一層 | 這次已做 | 5 | 低 | 架構檢查 | 很值得 |
| 2 解開循環 | 抽出 `vistas` 資料表，清空檢查裡的例外 | 約 3 | 低 | 架構檢查、遠景測試 | 值得，等海港與城區收完 |
| 3 尺寸自動量 | 登記時一併寫入寬高，刪掉手抄表 | 約 4 | 低 | 小站取景測試 | 值得 |
| 4 人物一張表 | 圖、別名、身高合併，刪失效的筆數 | 約 8 | 中 | 639 個地圖人物，前後各印一份「圖＋高度」逐筆比對，必須完全相同 | 很值得，加人從四處變一處 |
| 5 裝飾清單 | 見上 | 約 13 | 中 | 截圖比對、反覆進出 | 值得，也是往後加特效的前提 |
| 6 移動規則回到規則層 | 三層限制併成一個純函式 | 約 6 | 中 | 王國走路與尋路測試 | 值得 |
| 7 逐夾搬家 | 每次一個功能，順序：人物、天光、地面、布景、王國 | 每次 10–25 | 低但繁瑣 | 型別檢查、架構檢查、同夾測試 | 改到那個功能時才搬 |
| 8 清理 | 補丁、舊長路、試走版 | 多，但都是刪 | 低 | 打包後大小與圖包數不變 | 只為好找，最後做 |

每一步都能單獨出版，也能單獨退回。

## 五、三包新交件的檢查

看的是 `agent/codex/ferry071` 分支，以及正在收件的 `scene-check071`、`streets/landmark`。檢查時還沒有收完，這裡只看放法，沒有實際玩過。

| 交件 | 放法 | 判斷 |
|---|---|---|
| **搭船** | 規則在 `src/engine/ferry.ts`，不碰畫面；船的畫法在 `src/ui/world/ferry.ts`；碼頭地面放進原有的 `banks054`，並刪掉被取代的 `wharf()`；測試在 `tests/`；沒有附補丁 | **正例。** `KingdomScene` 原本的畫船段落也一起移走了。小缺點：三燈灣寫成第 4 號地區，建議改用地區代號找 |
| **地標** `streets/landmark` | 只有圖和一份 `sheet.ts`，沿用既有的 `streets` 夾 | **正例。** 小缺點：圖的尺寸是手寫的，等步驟 3 改成自動 |
| **字型** `map/lettering.ts` | 全部地圖文字共用一份，等字型到齊再重畫 | **方向對，位置錯。** 它是程式，不是美術。用它的 8 個檔有 6 個在 `src/ui/`。應放 `src/ui/world/lettering.ts`。備用字型名稱又和 `game.css` 各寫一份，兩邊要一起改，應加一項比對 |
| **驗收工具** `ref/scene-check071` | 找路和比例沿用遊戲的程式，沒有另寫一套；玩家不會下載 | **內容對，位置錯。** 這是會長期重跑的工具，卻依賴另一個編號夾 `art-review070`，正是「下一層疊在上一層」。應合成 `scripts/scenes/`，測試放 `tests/`。另外 `contract.ts` 自己抄了一份擺放位置的算式（房子 +2、物件 -3），`ZoneScene` 一改它就會驗錯，應共用同一個函式 |

搬 `scene-check071` 時要注意：它把一串檔案路徑寫進簽核版本，往後搬 `scale.ts`、`facades.ts` 等檔，舊簽核會全部失效，要一起更新。

## 六、給 Codex 的交件規則（草案）

> **一、圖交到 `assets/`，畫法改在原來的程式。**
> 新資料夾只放圖和一份 `sheet.ts`（代號、檔案、占格、腳點、窗光）。夾名寫這是什麼，不加編號。
> 正例：`assets/map/streets/landmark/`。反例：為了一種新鋪面再開一個帶編號的程式夾。
>
> **二、程式照性質放。**
> 能不能走、會發生什麼：`src/engine/`，不碰 Phaser 和瀏覽器。怎麼畫、怎麼動：`src/ui/world/`。給玩家讀的字：`src/content/`。
> 正例：搭船，規則在 `engine/ferry.ts`，船在 `ui/world/ferry.ts`。
> 反例：全遊戲共用的字型程式曾經放在 `assets/map/`，已搬到 `src/ui/world/lettering.ts`。
>
> **三、先找有沒有同樣的東西，用取代，不用疊加。**
> 先跑 `bun run modules <檔案>` 看誰在用。新做法接上時，同一次交件就刪掉舊做法。
> 正例：新碼頭取代 `wharf()`。反例：身高表四份並存。
>
> **四、不要在程式裡寫死某個人或某間房子的代號。** 寫進地圖或任務資料。地區用代號找，不用第幾個。
>
> **五、數字不要手抄。** 圖的寬高、比例、擺放算式都從共用的那一份取得。
>
> **六、直接改在分支上，不附 `.patch`。** 會撞到別人的檔案時，在開工單說明，由 Claude 接。
>
> **七、會重跑的工具放 `scripts/`，只跑一次的放 `assets/ref/`。**
> `assets/ref/` 裡的東西不互相依賴，遊戲也不引用。工具要沿用遊戲的規則，不另寫一套。
> 反例：`scene-check071` 依賴 `art-review070`。
>
> **八、測試放在同一夾，檔名 `*.smoke.ts`，提交時會自動跑。** 不要測會隨內容增加的總數。`assets/ref/` 的測試不會自動跑。
>
> **九、每夾說明一段就好：** 這是什麼、誰在用、怎麼重做。
>
> **交件前跑：** `bun run content`、`bun test ./tests/architecture.smoke.ts`、`bun run precommit`。

架構檢查會自動擋下第一條與「遊戲引用 `assets/ref/`」。其餘靠收件時看。

## 量測方法與限制

- 引用關係用兩種方式各算一次（TypeScript 語法樹、Bun 內建掃描），遊戲會用的檔數與行數完全一致。
- 「遊戲會用」是從 `main-packs.ts`、`main-single.ts`、`host/server.ts` 三個入口一路追出去。
- 補丁狀態用正向與反向試套，再比對新增行是否還在。
- 速度是在好幾個人共用、負載 12 到 17 的 4 核機器上量的，只能比大小。
- 沒有量：畫面流暢度、記憶體、下載時間。
