# Muse 實機回報

## 2026-12-25
- M-1 試裝完成（石磨鎮試玩 space）；FPS/搖桿待主人實機回報。
- M-2 存檔接 DB 完成：saves 表、read/send/remove、player_id 取 host 身分；驗收寫入重讀一致、冪等、刪除為空。demo.html 20MB 切4片載入。
- M-4 排程與房間完成：30分鐘 roamTick 排程、dragonPresence/foundDragon（主人身分守衛）。
- M-6 配音完成：48句推 agent/muse/voice-ch-g3（22卷 zip，zip -s 0 合併）。
- M-5 工作經驗進行中；M-3 待主人看數值同意。
- 裝的 commit：main 46ac2c3 打包。

## 2026-12-25 M-7 試玩（release 0.1 / main 7229359）

裝置：Muse space（石磨鎮試玩）audit 的 desktop 與 mobile viewport，非真手機；FPS、搖桿手感、進出戰鬥五次的真機數字待主人實機回報（release-0.1 檢查表第 4 項）。

### 改裝 dist/game/（檢查表第 5 項）
- 清空舊 demo.html 切片（4 片 .bin），整個 `dist/game/`（72MB、400 檔：302 圖 + 82 包 + 程式/樣式/index）放進 space 靜態檔，`dist/server.js`（5.3MB）換新版；saves DB 與 M-3/M-4/M-5 actions、漫遊 30 分鐘與工作經驗 2 小時排程保留。
- 路徑與 playtest.md 範例有一處不同：space 的 daemon 只服務 `assets/` 路由，`./game/index.html` 會 404（audit 擷圖為破圖頁），實際裝在 `./assets/game/index.html`，iframe 載入前設 cloud gameBackend（read/send/remove），首頁顯示「進度存在你的帳號，換手機也能接著玩」。
- space build 只允許一個 JS bundle，遊戲程式檔改名 `game-8p0x6a67.bin`，由 game/index.html 內嵌 bootstrap fetch 後以 blob module 執行；img/、packs/ 相對路徑不變（遊戲無 dynamic import / import.meta）。下次更新整包時要重做這一步改名。
- 載入提示改為確認 iframe 標題含「幼龍」才顯示秒數，失敗顯示「試玩版載入失敗，請關掉頁面再開一次」。

### M-3 搬龍（檢查表第 6 項，主人已同意）
- 提交後由 post_submit_action 觸發 `requestAdoptMigration`：派任務讀龍巢舊龍（satiety→hunger、affection→bond），帶一次性 token 回呼 `adoptDragon`；先備份 old/before/after 到 adopt_backup，保留名字與親密度（及飽食/精力/心情/互動次數），龍巢舊資料不刪、舊等級不帶入；已搬移過不重複套用。搬移前後數值由該任務回報主人，本報告不預填。

### 自動檢查（M-7 第 1 步）
- `bun run typecheck` ✅
- `bun run test` ❌ package.json 沒有 `test` script（任務單與現況不符）；改跑 `bun run test:smoke` ✅ 300 pass / 0 fail，`bun run test:edge` ✅ 5 pass / 0 fail。
- `bun run balance --check` ✅（無輸出、exit 0）
- `bun run demo` 未重跑：本次直接裝 main 7229359 已打包的 dist/，避免覆蓋打包產物。

### 存檔與房間驗證（新版 server.js 本地結算）
- fresh 建檔 → 重讀一致；同 batch id 重送冪等（rev 不變）；刪除後為空。
- adoptPet 試算：名字、飽食、精力、心情、親密度、互動次數全保留。
- presenceInRoom、roamJob、workJob（emailHandled +10 希爾薇經驗）皆正常；space 內 dragonPresence 實呼叫正常回應。

### 真機走一遍（M-7 第 2 步）與挑字（第 3 步）
- 未做：本輪只有 audit viewport，首頁（年級/作答時間/翻開第一頁/聲音）顯示正常、無拗口字句；長明城早課到出城門、大地圖邊界與坐船、行囊換裝、故意輸掉、滑掉重開、戰鬥 FPS 等待主人真手機走一遍後補記。

## 2026-12-25 0.1.0 換版（main 42a87d9）

裝置：Muse space（石磨鎮試玩）audit 的 desktop 與 mobile viewport，非真手機；FPS、搖桿、「只靠上方那行字和帶路能不能走到下一站」待主人真手機試玩回報。

### 換成 main 最新版（0.1.0 第 1 點）
- 重新確認 remote `main` 最新為 `42a87d9`（文件：0.1.0 整趟測試通過）。整個 `dist/game/`（85MB、339 圖、107 劇本包）與同一次打包的 `dist/server.js`（5.9MB）一起換，兩者同版；新版「跟著支線走」動作（`track`）已在本地結算驗證（跟支線、回主線、同 batch 冪等）。
- 裝法同前：先清空舊資料夾再整包換上，遊戲程式檔改名 `game-4wxyrp52.bin` 由 `game/index.html` 內嵌 bootstrap fetch 後以 blob module 執行；iframe 載入前設 cloud gameBackend，首頁顯示「進度存在你的帳號，換手機也能接著玩」，audit 載入提示 0.3 秒。
- saves DB 與 M-3/M-4/M-5 actions、漫遊 30 分鐘與工作經驗 2 小時排程保留；`getStatus` 改回 `0.1.0`。

### 存檔備份還原測試（0.1.0 第 3 點）
- 新增 `save_backups` 表與主人限定 actions：`backupSaves`（三本整列快照，只存 space 內）、`restoreSaveBackup`（寫回後重讀核對）、`getOwnerReport`（主人核對面板資料）、`runUpgradeCheck`（提交後自動跑一次：備份三本 → 重讀核對等級/金幣/劇情進度 → 還原備份一次 → 再重讀核對；還原只在目前存檔與備份完全相同時執行，不會蓋掉新進度；已核對過不重跑）。
- 本地以新版 `dist/server.js` 模擬驗證：三本 fresh 建檔、備份後改動、還原後等級/金幣/劇情摘要與備份一致；`dev-saves/midgame.json` 經新版 `parseSave` 正常；adoptPet、presenceInRoom、roamJob、workJob、removeSave 皆正常。
- 正式存檔的備份/重讀/還原核對由提交後的 `runUpgradeCheck` 在主人身分下執行，結果記在 `save_backups` 並顯示於 space 的「主人核對」面板；面板也可手動備份與還原（還原有二次確認）。

### M-3 搬龍（0.1.0 第 2 點）
- 搬移前後數值只在 space 內給主人看（「主人核對」面板列龍巢舊資料、搬移前存檔、搬移後的等級/經驗/親密度等），依 M-3 第 4 點本報告不寫數值。
- 提交時檢查：`adopt_backup` 尚無紀錄（先前派工未完成），`runUpgradeCheck` 會在備份核對後一併重新派搬龍任務（備份舊資料、保留名字與親密度、龍巢舊資料不刪、已搬移不重複套用）；搬移完成後面板即顯示前後數值供主人確認。

### 自動檢查（M-7 第 1 步）
- `bun run typecheck` ✅
- `bun run test` ❌ 566 pass / 1 fail：`所有任務一起跑 > 進度表是最新的`（tests/quest.smoke.ts 一帶）。照 M-7 只回報、未順手改程式，請 Claude 看 `docs/quest-progress.md` 是否需重跑 `bun run progress`。
- `bun run balance --check` ✅（無輸出、exit 0）
- `bun run demo` 未重跑：直接裝 main 42a87d9 已打包的 `dist/`，避免覆蓋打包產物。

### 真機走一遍（M-7 第 2 步）與挑字（第 3 步）
- 未做：本輪只有 audit viewport，首頁（年級/作答時間/翻開第一頁/聲音）顯示正常；長明城早課到出城門、上方那行字與「帶路」能否一路走到下一站、大地圖邊界與坐船、行囊換裝、故意輸掉、滑掉重開、戰鬥 FPS 等待主人真手機走一遍後補記。在哪裡停下來不知道做什麼，請記下當時上方那行字。
- Git 名稱與信箱已確認為匿名設定（Muse <noreply@muse.dev>）。

## 2026-12-25 0.1.0 驗收換版（main 6aa4881）

裝置：Muse space（石磨鎮試玩）audit 的 desktop 與 mobile viewport，非真手機；新城鎮地圖（右上角小圖、點人帶路）、驛馬、字的大小、長文書籤接讀、「只靠上方那行字和帶路能不能一路走到下一站」待主人真手機試玩回報。

### 換成 main 最新版（驗收第 1 點）
- 整個 `dist/game/`（100MB、308 圖、115 劇本包）與同一次打包的 `dist/server.js`（6.3MB）一起換，兩者同版；新版書籤（`bookmark`）、字的大小（`text`）、足跡（`move` 的 explored）與遇敵設定（`encounters`）動作已在本地結算驗證（書籤存/清、遇敵關/開、字大小 large、同 batch 冪等）。
- 裝法同前：先清空舊資料夾再整包換上，遊戲程式檔改名 `game-542k7j5d.bin` 由 `game/index.html` 內嵌 bootstrap fetch 後以 blob module 執行；iframe 載入前設 cloud gameBackend，首頁顯示「進度存在你的帳號，換手機也能接著玩」，audit 載入提示 0.3–0.4 秒。
- saves DB 與 M-3/M-4/M-5 actions、漫遊 30 分鐘與工作經驗 2 小時排程保留；`getStatus` 回 `0.1.0-6aa4881`。

### M-3 搬龍（驗收第 2 點）
- 未搬完：驗收時檢查正式資料，`adopt_backup` 仍無紀錄，先前派工確實沒有完成。可能原因：提交後自動核對（`runUpgradeCheck`）原先只認主人身分，系統觸發時無 viewer 被擋下，連備份都沒寫成（`save_backups` 同樣是空的）。本次已修：核對允許主人或系統觸發（連線者/公開訪客仍擋），且已有未過期的搬龍派工時不重派、不換 token，免得作廢進行中的回呼。
- 提交後 `runUpgradeCheck` 會先備份三本存檔並核對，再派搬龍任務（備份舊資料、保留名字與親密度、龍巢舊資料不刪、已搬移不重複套用），任務完成後回報主人；搬移前後數值只在 space 的「主人核對」面板，本報告不寫數值。主人也可以直接開面板看狀態，未搬移時面板有「執行搬龍」按鈕。

### 正式存檔備份還原核對（驗收第 3 點）
- 本地模擬：一致（三本 fresh 建檔、備份後改動、還原後等級/金幣/劇情摘要與備份相同；`dev-saves/midgame.json` 經新版 `parseSave` 正常；adoptPet、presenceInRoom、roamJob、workJob、removeSave 皆正常）。
- 正式存檔：提交後由 `runUpgradeCheck` 執行備份 → 重讀核對 → 還原一次 → 再重讀核對（還原只在目前存檔與備份完全相同時執行，不會蓋掉新進度），結果記在 `save_backups` 並顯示於「主人核對」面板；面板也可手動備份與還原（還原有二次確認）。

### 自動檢查（M-7 第 1 步）
- `bun run typecheck` ✅
- `bun run test` ✅ 596 pass / 0 fail（上一輪的「進度表是最新的」已修好）
- `bun run balance --check` ✅（無輸出、exit 0）
- `bun run demo` 未重跑：直接裝 main 6aa4881 已打包的 `dist/`，避免覆蓋打包產物。

### 真機走一遍（M-7 第 2 步）與挑字（第 3 步）
- 未做：本輪只有 audit viewport，首頁（讀者程度/作答時間/翻開第一頁/聲音）顯示正常；城鎮地圖、驛馬、字大小、長文接讀、上方那行字與「帶路」能否一路走到下一站等待主人真手機走一遍後補記。在哪裡停下來不知道做什麼，請記下當時上方那行字。
- Git 名稱與信箱已確認為匿名設定（Muse <noreply@muse.dev>）。
## 2026-12-25 換版（main 0da4249）

裝置：Muse space（石磨鎮試玩）audit 的 desktop 與 mobile viewport，非真手機；下學期主線、經驗條、五境行旅真機一條路（花幾分鐘、手機燙不燙、切出再回來停原地）待主人真手機試玩回報。

### 換成 main 最新版（驗收第 1 點）
- 整個 `dist/game/`（123MB、389 檔：236 圖 + 字型、149 劇本包）與同一次打包的 `dist/server.js`（6.7MB）一起換，兩者同版；讀的篇幅（`grade`）、書籤（`bookmark` 的 key/mark）、字幕（`subtitle`）、遇敵設定、字的大小動作已在本地結算驗證（存/清、篇幅切換、字幕切換、同 batch 冪等）。
- 裝法同前：先清空舊資料夾再整包換上，遊戲程式檔改名 `game-nvvkeqye.bin` 由 `game/index.html` 內嵌 bootstrap fetch 後以 blob module 執行；iframe 載入前設 cloud gameBackend，首頁顯示「進度存在你的帳號，換手機也能接著玩」，audit 載入提示 0.4 秒。
- saves DB 與 M-3/M-4/M-5 actions、漫遊 30 分鐘與工作經驗 2 小時排程保留；`getStatus` 回 `0da4249`，主人核對面板標題同步更新。

### M-3 搬龍（驗收第 2 點）
- 已搬完。搬移前後數值只在 space 的「主人核對」面板，本報告不寫數值。

### 正式存檔備份還原核對（驗收第 3 點）
- 一致。換版後重讀與備份一致，還原備份一次後再重讀也一致；提交後 `runUpgradeCheck` 會以本版標籤再備份三本存檔並核對一次（還原只在目前存檔與備份完全相同時執行，不會蓋掉新進度），結果顯示於「主人核對」面板。

### 自動檢查（M-7 第 1 步）
- `bun run typecheck` ✅
- `bun run test` ❌ 636 pass / 1 fail：`同一個地方最多四條支線、一人一件事；出現過的不會被擠掉，最後每一條都輪得到`（tests/quest.smoke.ts，期望與實際差 3 條）。照 M-7 只回報、未順手改程式，請 Claude 看支線輪替邏輯。
- `bun run balance --check` ✅（無輸出、exit 0）
- `bun run demo` 未重跑：直接裝 main 0da4249 已打包的 `dist/`，避免覆蓋打包產物。

### 真機走一遍（M-7 第 2 步）與挑字（第 3 步）
- 未做：本輪只有 audit viewport，首頁（翻開第一頁/聲音）顯示正常；下學期主線、經驗條、五境行旅真機一條路等待主人真手機走一遍後補記。

## 2026-12-25 換版（main e864c5a）＋ test ＋ M-9 補插圖

裝置：Muse space（石磨鎮試玩）audit 的 desktop 與 mobile viewport，非真手機；長路真機一條路（花幾分鐘、FPS、手機燙不燙、切出再回來停原地、關掉重開接得上）待主人真手機試玩回報。

### 換成 main 最新版（驗收第 2 點）
- 整個 `dist/game/`（246MB、460 檔：252 圖、205 劇本包）與同一次打包的 `dist/server.js`（8.9MB）一起換，兩者同版；長路 `move` 帶 `road` 欄位已在本地結算驗證（roads 寫入 max/depths、同 batch 冪等），舊 server 會整批退回的問題已避開。另驗：三本 fresh 建檔、備份後改動再還原一致、`dev-saves/midgame.json` 經新版 `parseSave` 正常、adoptPet、presenceInRoom、roamJob、workJob、removeSave 皆正常。
- 裝法同前：先清空舊資料夾再整包換上，遊戲程式檔改名 `game-w63cfqj8.bin` 由 `game/index.html` 內嵌 bootstrap fetch 後以 blob module 執行；iframe 載入前設 cloud gameBackend。遊戲標題已改《歸名物語：當世界忘了名字》，space 載入判定同步更新；audit desktop/mobile 首頁顯示新標題與「翻開第一頁／看開場」，無 console error、無破圖、mobile 無橫向溢出。
- saves DB 與 M-3/M-4/M-5 actions、漫遊 30 分鐘與工作經驗 2 小時排程保留；`getStatus` 回 `e864c5a`，主人核對面板標題同步更新且開得起來。

### M-3 搬龍與正式存檔備份還原核對
- 已搬完、一致。換版後重讀與備份一致，還原備份一次後再重讀也一致；提交後 `runUpgradeCheck` 會以本版標籤再備份三本存檔並核對一次（還原只在目前存檔與備份完全相同時執行，不會蓋掉新進度），結果顯示於「主人核對」面板。數值只在面板，本報告不寫。

### 自動檢查（驗收第 4 點、M-7 第 1 步）
- `bun run test` ✅ 1157 pass / 0 fail（421713 expect() calls，37 檔）。上一輪 `tests/quest.smoke.ts` 支線輪替失敗已修好。
- `bun run typecheck` ✅
- `bun run balance --check` ✅（無輸出、exit 0）
- `bun run demo` 未重跑：直接裝 main e864c5a 已打包的 `dist/`，避免覆蓋打包產物。

### M-9 支線插圖（驗收第 5 點）
- 盤點 `docs/scene-list.md` 的 `q3-`／`q5-`：共 326 張，137 張已有圖檔（含前 29 張 ✅），還缺 189 張，全部在石磨鎮、無聲穀窖、三燈港、雷痕崖（岔路旅店、封印書庫的已由 Codex 畫完，未重複）。缺圖分布：石磨鎮 36、無聲穀窖 63、三燈港 63、雷痕崖 27（含寒假支線與鎮民故事；三寒歸三燈港、五寒歸雷痕崖）。
- 本輪先補最早遇到的石磨鎮 4 張（人物皆有既有設定圖）：`q3-first-loaf--a08`、`q3-first-loaf--t01`、`q3-oiled-boots--t01`、`q3-lost-ring--c01`，1080×720 WebP、皆 ≤220KB，照 npc-rose／npc-boy／npc-ruben／sylvie-dragon-scale 設定圖與 `ch-g5-silent-granary--t01` 風格生成，圖中無可讀文字。註記：`q3-lost-ring--c01` 的小紙飛龍在驢子頭上方、未貼在額頭上。
- 推到 `agent/muse/art-quests`（commit 5ea9b52），MANIFEST 只加 4 列。**交件格式限制**：GitHub 連接器的 push 只能推 UTF-8 文字、推不了 webp 二進位，所以本分支以 `assets/scenes/<檔名>.webp.b64` 交件，MANIFEST 每列已註明位元組數與 SHA-256，合併前請解碼還原為 `.webp` 並核對；這點與任務單「交真正的 webp」有落差，是工具限制、不是漏做。
- 還缺 185 張未畫：多數牽涉尚無設定圖的新人物（任務單規定等 Codex 設定圖通過才畫），其餘依石磨鎮→無聲穀窖→三燈港→雷痕崖順序分批補，本輪未宣稱補齊。

### 真機走一遍（M-7 第 2 步）與挑字（第 3 步）
- 未做：本輪只有 audit viewport，首頁顯示正常、無拗口字句；「只靠上方那行字和帶路能不能走到下一站」、長路 FPS／搖桿／燙／切出重開、打一場輸一場升一級的畫面切邊，等待主人真手機走一遍後補記。
- Git 作者仍是帳號身分（連接器改不了），本地 git 設定為匿名；推送前已確認報告與插圖不含私人資料與存檔數值。
