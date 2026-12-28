# 美術交叉審查與領件

從專案根目錄執行。只在開發時使用，不增加玩家要下載的檔案。先同步主線與工作分支。開工前看 [交班串 #33](https://github.com/u9401066/muse-dragon-pet-adventure-saga/issues/33) 及 [畫單](../../../docs/codex-tasks.md)。

```sh
bash assets/ref/art-review070/open.sh /tmp/qa --board changes
rg 'timber-shoulder-vest|q7-stranger-sheep' /tmp/qa/{all,claimed}.jsonl
bash assets/ref/art-review070/open.sh /tmp/qa --board pages/q7- --page 1
bun test ./assets/ref/art-review070/review.smoke.ts
```

## 開工前與交件時

1. 先用角色代號、物品代號、篇名加節點、區域加房型查 all 和 claimed。有圖先對照。有人已開 PR 就在原 PR 補評語。同檔多個 PR 的 collision 會標 true，先協調誰交。不在清冊的新構圖先在 #33 登記負責人、節點範圍與分支，再出圖。尚未公開的本機草稿不會被偵測到。
2. [美術準則](../../ART-DIRECTION.md)、[世界風格](../../../docs/style.md)、[比例尺](../../map/scale.md) 共同作準。人物組看同一人的臉、身高、左右側與衣色，複審街景的門高、光向、接地、道路與遮擋。街景組複審器物與插圖的數量、用途、時令和劇情動作。器物組複審人物。原作者修圖，原審查者再看。臺灣的山勢、植物與材料須符合地點，建築及服裝維持中古奇幻。
3. 先看 board-1.html，每頁最多 32 張。選 changes、spec 或群組前綴，例如 cast/、goods/、streets/ridge、pages/q7-。點圖可取原檔。開圖板只在自己的電腦產生資料，別把報表和複製的圖片推進遊戲。文字線索、手指、數量、裝備掛點看大圖。比例、遮擋再用實際場景確認。
4. 各 PR 合併後重建清單，實際測試仍按各 PR 的指令進行。對應節點用不到、場景尚未配置或未測實機，都要另行交代。pass 只表示這批圖已經交叉看過，沒有保證遊戲已載入或通過實機測試。

## 增量紀錄

open.sh 讀取同一儲存庫內對 main 開啟的 Codex 和 Muse PR，更新遠端追蹤分支，把尚未合併的圖讀到記憶體，不切換分支。不覆寫工作目錄的更動。對照用設定、劇本及審圖記錄都取自本機，請先更新。沒開 PR 的分支也可用下列指令。

```sh
bun assets/ref/art-review070/review.ts --out /tmp/qa --include-open --branch=origin/agent/codex/streets-070
```

- all 列路徑、圖檔 SHA-256、群組、設定雜湊、狀態與來源。檔案不變且設定相符才沿用通過紀錄。整體風格規範有改會要求重看。人物組含同一人的裝扮與表情，裝備組含同代號的小圖和穿戴圖，這兩組改一張要全組看。劇情圖比對該節點與畫單，前後文、同章其他節點或跨篇改動仍須人工判讀。
- queue 包含尚無紀錄的 new，不能把它當成缺圖。changes 只列出已審後換圖、設定改動與待修的檔案。missing 是有紀錄卻沒找到圖。duplicates 是位元完全相同的組別，不能據此刪圖，例如〈八戶人家〉t01 和 t02 指定共用。不同壓縮、換構圖或僅畫風相近需要人眼判讀。
- spec 先檢查 WebP 檔頭、一般插圖及物品的尺寸和容量。舊版結局圖、收成圖可能另有規格。這些提醒和安心顯示的逐圖審查分開處理。
- 審圖時在有原圖的工作樹執行下列指令。從 queue 挑本批物件組成 JSON 陣列，逐張保留 file、sha、context，填入 status（pass 或 review）和 note。第二次執行會核對目前圖檔與設定，拒收過期或重複的意見。確認 verified.jsonl 後，用同一條指令加上 --apply，原紀錄會留在原分冊，新圖按目錄分冊。同一路徑只留一列，舊版由 Git 保存。

```sh
bun assets/ref/art-review070/review.ts --out /tmp/qa
bun assets/ref/art-review070/review.ts --out /tmp/qa --decisions /tmp/marks.json --reviewer reviewer-name
```

## 首批核對

| 來源 | 檔案 | 通過 | 待複查 |
|---|---:|---:|---:|
| #194 街景 | 52 | 50 | 2 |
| #195 物品、穿戴 | 232 | 232 | 0 |
| #196 國一人物，含 8 張參考 | 330 | 330 | 0 |
| #200 國一插圖與補圖 | 140 | 140 | 0 |
| 合計 | 754 | 752 | 2 |

兩處均為石磨鎮試擺。2026-12-28 已照正式配置在手機畫面逐間看過，門口都沒有樹，兩條紀錄改為通過，不必重畫房子。以後只改配置時，也要再看一次並手動更新。

## 核對網頁交件

審查過的圖是否出現在某次建置，請用同一份程式與素材先執行 `bun run web`，再從根目錄執行以下指令。

```sh
bun assets/ref/art-review070/review.ts --out /tmp/qa --web dist/web
```

coverage.csv 會將已審紀錄、舊紀錄缺原圖、目前的審查狀態與建置內的實際檔案放在同一列。依 SHA-256 比對，所以可以認出檔名被打包器改過的圖。壓縮過、轉檔或嵌進程式的圖可能找不到。相同圖檔入包只代表該內容能下載，仍需檢查遊戲中的掛點。參考圖也可能和上線圖共用內容，請先對照用途再決定是否移除。

## 第二輪交班

與 #192、#193、#194、#203 等分支合看。未收進目前分支的素材，請先檢查交件分支，避免重畫。

| 範圍 | 逐圖檢查 | 通過 | 待複查 |
|---|---:|---:|---:|
| 大地圖 | 343 | 343 | 0 |
| 城鎮與室內 | 452 | 415 | 37 |
| 戰鬥 | 266 | 265 | 1 |
| 南門與三燈港地標樣板 | 6 | 6 | 0 |
| 本輪合計 | 1,067 | 1,029 | 38 |

- 實際替換鐵匠鋪、石斗復原圖，以及穀倉的木梯、麻袋、方斗、矮桌。路邊兩圖修正隨 #192 交付。城鎮其餘 37 張先看紀錄中的原因及遊戲掛點，舊圖或備用圖不必一律重繪。六件地標僅驗樣板，仍需複查正式街區。
- 請 Claude 確認 scale-sentinel-restored。圖和 monster-list 是兩隻麻雀分停兩盤，foes.json 寫一隻鳥與落地的秤。建議改成「兩隻麻雀飛下來，一邊的秤盤停一隻。衛士連手指都沒動。」定稿後再核對圖文。
- 雁歸驛已有 stele-turtle、lost-goose、ink-carp、paper-kite、gate-lion 各三姿，共 15 張。請更新 production-list 和 east-letters 的待畫標記，先用現圖對照石碑、屋脊、五格空框、孩子與收信房，再接戰鬥與安心模式。六張 assets/battle/gear 原型先保留，避免刪到開發用途。

## 0.8.0 接續審圖

先跑一次全圖掃描。開啟輸出目錄中的 index.html，可按處理階段、目錄、角色、圖名或審查人查詢。畫風、動作和遊戲內的擺位各自簽核。報表只留在開發機。

```sh
bun assets/ref/scene-check071/scan.ts /tmp/qa
bun assets/ref/art-review070/review.ts --out /tmp/qa --board screen --motion-board
bun assets/ref/art-review070/review.ts --out /tmp/qa --decisions /tmp/marks.json --reviewer reviewer-name --apply
bun assets/ref/art-review070/review.ts --out /tmp/qa --motion-decisions /tmp/motion-marks.json --reviewer reviewer-name --apply
bun assets/ref/scene-check071/scan.ts /tmp/qa
```

- 本批由一位整合者逐批回填。每人從同一版領不同的完整角色、章節或器物組。原圖或對照設定已變，整批會被擋下，先核對再交。若要重開已通過的紀錄，另加 `--reopen`，交代改判原因。不要同時寫同一棵工作樹。報表反映執行前的狀態，回填後再掃一次。
- `screen-queue.jsonl`、`--board screen` 只找未看及已變更的圖。縮圖只判明顯畫風落差，填 `screened`。進入 `queue.jsonl`、`--board pending` 續查比例、身分、材質、數量和當幕台詞，核定才填 `pass`。有疑點填 `review`，在 `changes.jsonl` 追蹤。勿把縮圖初篩當通過，或把新人領件清單當全部待修。
- `motion.html` 逐組看行走圖的三面、縮小剪影及腳線，可暫停、逐格、變速及匯出。只看接觸表填 `screened`。播放通過的意見需逐項說明「落腳」「轉向」「循環」。腳線比對支撐腳，尾巴和長杖可能越過腳線。動作由各方向圖與播放器相關檔案共同識別，任一方向有改便重驗該組。播放程式或共同步態改動會要求相關組別重驗。這批涵蓋 party/frames、folk066，尚不含戰鬥合成、過場和程式特效。
- `scenes.csv` 與 `placements.csv` 追蹤實景。依 [場景驗收](../scene-check071/README.md) 留截圖、核對前後狀態和角色比例。路徑可達不能替代畫面驗收。未合併分支只用來交叉比對，不在合併預覽上簽核。
- 統一基準為中古奇幻寫實比例、自然光、可辨的石木布革與符合海拔的臺灣物種。立繪跨表情核對肩帶、髮飾、工具慣用手。插圖與前後頁並看衣色、季節及紙本筆觸。小圖在 40 像素仍要讀得出動作。手札墨線、地圖符號與安心版有各自用途，按同用途比對。換稿優先處理誤導解題、人物換臉、物證缺漏，再處理筆觸和色溫。
