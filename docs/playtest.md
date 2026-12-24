# 試玩版

從大地圖走到石磨鎮，讀一封羊皮信，替石牛魔像喚名，讓墨線長回來。約 15 分鐘。

## 自己執行

```bash
bun install
bun run demo      # 產生 dist/demo.html，單一檔案，用手機或電腦瀏覽器打開即可
```

## 裝進 Muse space

space 內建的套件版本和遊戲不同（Phaser 的 eventemitter3、Zod 4、`.ts` 匯入），所以**不複製原始碼，只裝打包好的兩個檔案**，所有相依都包在裡面：

```bash
bun install && bun run demo   # 產生 dist/demo.html（畫面）與 dist/server.js（結算）
```

1. 畫面：把 `dist/demo.html` 放成 space 的靜態檔，用同源的 iframe 顯示，寬高填滿。
2. 只試玩：到這裡就好，進度存在瀏覽器。
3. 接資料庫（M-2）：伺服器從 `dist/server.js` 匯入 `makeActions`、`roamJob`、`workJob` 等；網頁在 iframe 載入前設定存檔位置：

```tsx
const backend = { where: 'cloud', read: readSave, send: sendSave, remove: removeSave, write: async () => { throw new Error('請用 send'); } };
<iframe ref={(el) => { if (el && !el.src) { (el as any).gameBackend = backend; el.src = '/demo.html'; } }} />
```

4. 每次更新 `main` 後重新打包並換掉兩個檔案即可。先前複製進 space 的原始碼可以不用。

請用真的手機回報：

- 大地圖與鎮上，畫面下方的 FPS 各是多少？低於 40 請附手機型號。
- 搖桿是否順手？走動時頁面會不會跟著捲動？
- 進出戰鬥三次後，會不會變慢或閃退？
- 首次打開到能按「翻開第一頁」要幾秒？

## 目前的範圍

- 有：大地圖走動與測繪題、石磨鎮、4 題閱讀、等身限時戰鬥（預告、星星技能、真名血條）、「太難」對手、旅人手札、三本存檔、餵龍與升級、進化成少年龍、和復名的夥伴練習。
- 有：商店、裝備、行囊、箱子，五年級的第二個地點。
- 還沒有：聲音、其他城鎮、青年龍以上的分支。
- 地圖上的小人與房子是程式畫的暫用圖，等 `docs/art-tasks.md` 的「下一批」交件後替換（登記在 `src/ui/art.ts`）。
- 新增劇本後要重跑 `scripts/fonts/subset.py`，否則新的字會變成系統字型。
