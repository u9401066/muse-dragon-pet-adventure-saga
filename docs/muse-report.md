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
