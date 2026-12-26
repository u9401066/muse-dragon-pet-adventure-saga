# 自動試玩

用模擬手機的瀏覽器真的把遊戲走一遍，只靠畫面上的文字與「帶路」。改了劇本、地圖或介面後使用；一般測試不會跑它，因為要好幾分鐘。

1. `bun run demo` 打包，再用任何靜態伺服器打開 `dist/game/`。
2. 在一個空資料夾裡執行（截圖會存在目前的資料夾）：
   - 單一任務：`GAME=http://localhost:4180/ node <repo>/scripts/play/quest.cjs <任務 id>`
   - 整趟旅程：`GAME=http://localhost:4180/ node <repo>/scripts/play/journey.cjs <年級>`
   - 長路的路邊故事（可一次給好幾則）：`GAME=http://localhost:4180/ node <repo>/scripts/play/tale.cjs <故事 id>…`

單一任務與路邊故事預設一句一句讀；前面加 `PACE=whole` 就改用「整段展開」走。

需要 Playwright 與 Chromium。輸出出現 `ERR`、`✗`、`卡住` 就是有問題。同時跑超過兩個，畫面會慢到誤判。

腳本靠這些名稱找東西，改介面時要一起改：行動按鈕 `.act`、任務列 `.hud`、小地圖 `.mini`、旅伴 `.pals`、面板右上的「闔上」，以及「帶路」「停下」「手札」「離開」。
