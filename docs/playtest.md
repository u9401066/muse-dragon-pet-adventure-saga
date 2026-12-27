# 試玩版

三、五年級，從長明城的序章玩到寒假結束。

## 自己執行

```bash
bun install
bun run demo      # 產生 dist/game/，用任何靜態伺服器打開
```

## 裝進 Muse space

space 內建的套件版本和遊戲不同（Phaser 的 eventemitter3、Zod 4、`.ts` 匯入），所以**不複製原始碼，只裝打包好的兩個檔案**，所有相依都包在裡面：

```bash
bun install && bun run demo   # 產生 dist/game/（分包版）與 dist/server.js（結算）
```

1. 畫面：把**整個 `dist/game/` 資料夾**放成 space 的靜態檔，用同源的 iframe 顯示 `game/index.html`，寬高填滿。原本的 `demo.html` 已超過 20 MB，請改用這個；說明見 [`packs.md`](packs.md)。
2. 只試玩：到這裡就好，進度存在瀏覽器。
3. 接資料庫（M-2）：伺服器從 `dist/server.js` 匯入 `makeActions`、`roamJob`、`workJob` 等；網頁在 iframe 載入前設定存檔位置：

```tsx
const backend = { where: 'cloud', read: readSave, send: sendSave, remove: removeSave, write: async () => { throw new Error('請用 send'); } };
<iframe ref={(el) => { if (el && !el.src) { (el as any).gameBackend = backend; el.src = '/game/index.html'; } }} />
```

   Muse 實裝時發現兩處不同（2026-12-25）：space 只服務 `assets/` 路徑，所以要裝在 `./assets/game/index.html`；space 的打包只允許一個 JS 檔，`game-*.js` 要改名成 `.bin`，由 `index.html` 讀進來執行。每次換版都要重做這一步。

4. 每次更新 `main` 後重新打包，**先清空再換上整個資料夾**（檔名帶有版本碼，舊檔不會自己消失）。

請用真的手機回報：

- 大地圖與鎮上，任務列下面的 FPS 各是多少？平常不顯示：在「系統 → 設定」最下面連點版號五下，或網址加 `?debug=1` 就會出現。「複製回報」一定帶著 FPS。低於 40 請附手機型號。
- 按住地圖拖動走路是否順手？靠近螢幕邊緣按下去呢？走動時頁面會不會跟著捲動？
- 一隻手指推著走，另一隻手指按「手札」或行動按鈕，有沒有反應？
- 進出戰鬥三次後，會不會變慢或閃退？
- 首次打開到能按「翻開第一頁」要幾秒？

## 目前的範圍

範圍與檢查表見 [`release-0.1.md`](release-0.1.md)；寫好的章節見 [`quest-progress.md`](quest-progress.md)；還缺的圖見 [`scene-objects.md`](scene-objects.md) 與 [`scene-list.md`](scene-list.md)。

新增劇本後要重跑 `scripts/fonts/subset.py`，否則新的字會變成系統字型；有新的標題或真名，再跑 `scripts/fonts/faces.py`。
