# 試玩版（石磨鎮〈牆上的數字〉）

從大地圖走到石磨鎮，讀一封信，與石牛校銘，讓墨線長回來。約 15 分鐘。

## 自己執行

```bash
bun install
bun run demo      # 產生 dist/demo.html，單一檔案，用手機或電腦瀏覽器打開即可
```

## 裝進 Muse space

1. 安裝套件：`bun add phaser zod`（Phaser 4.3.0，MIT）。若不能新增套件，請回報，改用單檔方式。
2. 依原路徑複製 `src/ui/`、`src/content/`、`src/engine/`、`src/save/`、`data/questions/`、`assets/`（不含 `assets/ref/`）。相對路徑不要改。
3. 掛上元件：`import { App } from './ui/App.tsx'; import './ui/game.css'; import './ui/battle.css';`，放在一個獨立頁面，先不要取代龍巢首頁。
4. 圖片與字型以 `import` 引用，由建置工具打包，不外連 GitHub。

5. 存檔預設存在瀏覽器（`src/ui/storage.ts`）。要存進 space 的 SQLite，請依 `src/save/book.ts` 的 `Backend` 介面實作 `read`、`write`、`remove` 三個 server action，並在 `openBackend()` 回傳它。寫入前先用 `parseSave()` 驗證。

請用真的手機回報：

- 大地圖與鎮上，畫面下方的 FPS 各是多少？低於 40 請附手機型號。
- 搖桿是否順手？走動時頁面會不會跟著捲動？
- 進出戰鬥三次後，會不會變慢或閃退？
- 首次打開到能按「翻開第一頁」要幾秒？

## 目前的範圍

- 有：大地圖走動與測繪題、石磨鎮、4 題閱讀、等身限時戰鬥（預告、星星技能、銘文血條）、「太難」對手、正誤錄、三本存檔、餵龍與升級、進化成少年龍、和復原的夥伴練習。
- 還沒有：聲音、商店、其他城鎮、青年龍以上的分支。
- 地圖上的小人與房子是程式畫的暫用圖，等 `docs/art-tasks.md` 的「下一批」交件後替換（登記在 `src/ui/art.ts`）。
- 新增劇本後要重跑 `scripts/fonts/subset.py`，否則新的字會變成系統字型。
