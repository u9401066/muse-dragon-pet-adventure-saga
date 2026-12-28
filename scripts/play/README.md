# 自動試玩

用模擬手機的瀏覽器真的把遊戲走一遍，只靠畫面上的文字與「帶路」。改了劇本、地圖或介面後使用；一般測試不會跑它，因為要好幾分鐘。

1. `bun run demo` 打包，再用任何靜態伺服器打開 `dist/game/`。
2. 在一個空資料夾裡執行（截圖會存在目前的資料夾）：
   - 單一任務：`GAME=http://localhost:4180/ node <repo>/scripts/play/quest.cjs <任務 id>`
   - 整趟旅程：`GAME=http://localhost:4180/ node <repo>/scripts/play/journey.cjs <年級>`
   - 長路的路邊故事（可一次給好幾則）：`GAME=http://localhost:4180/ node <repo>/scripts/play/tale.cjs <故事 id>…`
   - 五種戰鬥的進出：`GAME=http://localhost:4180/ node <repo>/scripts/play/battle.cjs [map story road curse heart hand]`，不寫種類就全部都走，約八分鐘。`hand` 是同一個地圖失名者換成五年級的存檔，每一場都有動手題。前面加 `PART=1`（先離開）、`2`（輸）、`3`（贏）就只走那一段
   - 野外的失名者：`GAME=http://localhost:4180/ node <repo>/scripts/play/roam.cjs [dodge win bye lose camp friend]`，一種走法約半分鐘。真的走在大道上：看牠抬頭、走過來，躲開一次、碰到一次，贏（第一次的住下來、之後的走掉）、輸（離城近、離城遠）、和住下來的練習
   - 搭驛馬：`GAME=http://localhost:4180/ node <repo>/scripts/play/ride.cjs`，從大道上、從城裡各叫一次，出城要站在新到的城外

`layout.cjs` 是版型檢查：字超出格子、跑到手機外面、格線切到字、捲動的字蓋到框、主要按鈕藏在底下、按鈕太小或被蓋住。單獨執行會打開封面、地圖和每個面板，換幾種手機尺寸看一遍；另外四支腳本每走一步也會查一次，出現 `跑版` 就是有問題。

`battle.cjs` 走地圖失名者、劇情戰、野外碰到的、解咒、心石試煉。每一種都試開打、先不打、切手動、繼續打、從頭再打、打到一半離開、輸到營火、重來、休息、贏，並對照畫面與存檔（餘燼、木籤、落敗紀錄、故事停在哪裡）。每一項印 `✓` 或 `✗`，最後印通過幾項、失敗幾項；有失敗時結束代碼是 1。純規則的部分在 `tests/battle-flow.smoke.ts`。

遇到動手題時由 `hands.cjs` 作答：讀出這一題，照正確或錯誤的答案真的去點，再按「寫好了」。數字、數線、點錯字、排詞語、排先後五種都會；配對題不進戰鬥，沒有做。

單一任務與路邊故事預設一句一句讀；前面加 `PACE=whole` 就改用「整段展開」走。

野外的兩支（`battle.cjs road`、`roam.cjs`）共用 `wild.cjs`，會自己在網址加上 `?debug=1&roam=soon`：不等安靜的時間、把整張圖的住處一次排完，並讀得到牠在哪裡。平常的網址完全沒有這些。野外的第一題要先點一下題目才開始，之後點選項才算作答。`roam.cjs camp` 會把營火換成橫放和最小的手機再查一次。**出版前固定跑一次 `roam.cjs`**。

需要 Playwright 與 Chromium。輸出出現 `ERR`、`✗`、`卡住`、`跑版` 就是有問題。同時跑超過兩個，畫面會慢到誤判。

腳本靠這些名稱找東西，改介面時要一起改：行動按鈕 `.act`、任務列 `.hud`、小地圖 `.mini`、旅伴 `.pals`、面板右上的「闔上」，以及「帶路」「停下」「手札」「離開」。`battle.cjs` 另外靠戰鬥畫面的「離開・重來」「先離開」「從頭再打」「劃掉一個」等按鈕文字。
