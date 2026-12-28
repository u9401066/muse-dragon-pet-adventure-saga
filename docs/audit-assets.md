# 素材管理與快速找錯

2026-12-27 檢查。素材清點與容量量在 0.6.15（417c7622）；加入 Codex 的清冊工具後，工具與面板在 4d7cdae0 重跑一次，兩邊數字不同時會寫明。同一天在 7565e342 上做完「登記與接線」，做了什麼、剩下什麼寫在[第五節](#五登記與接線2026-12-27)；下面的數字已換成做完以後的。

## 先說結論

- **素材有統一管理，沒有單一總表，也不需要再做一張。** 大部分的圖照檔名放進資料夾，執行 `bun run content` 就會接上。圖片消失的主因不是管理散亂，是「圖交來了，但人名或代號沒對上」。
- **找到一種孩子真的會看到的錯，共十句：** 七篇四年級、五年級與國一的任務裡，說話的人顯示成英文代號，例如 `mori`、`linnie`。還沒有修，清單在下面。
- **以後有兩個工具。** 出版前執行 `bun run doctor`，用白話列出哪裡壞、哪個檔、怎麼修。玩的時候在網址後面加 `?debug=1`，按一下就能複製回報。
- **容量夠用到 0.7.0，但會碰到 800 MB 的提醒。** 現在 704 MB，全部收完約 775–805 MB。真正裝不下的是全程配音，單獨就要約 945 MB。

## 給主人：看到怪的地方，三步回報

1. 在平常的遊戲網址最後面加上 `?debug=1`，重新打開。進度不受影響。畫面左邊會出現「檢查」；抓到問題時會變成「檢查！」。
2. 走到怪的地方，按「檢查」，再按「複製回報」。
3. 貼給 Claude，在最後一行「哪裡怪：」寫一句話，例如「門打不開」。不能複製就直接截圖。

回報裡有版本、地圖與格子、任務代號、缺了哪張圖、最近的錯誤。孩子和小龍的名字會先換成「＿」，不會自動送出，也不會存起來。看完把 `?debug=1` 拿掉就恢復原狀。這個面板要等下一次出版才會在網站上。

## 要做的事

| 馬上做 | 0.7.0 做 | 以後做 | 不要做 |
|---|---|---|---|
| 補十句的人名（下面有清單） | `publish-web.sh` 先跑 `bun run doctor`，有一定要修的就停 | 主線完結後，再決定閒置表情圖要不要留 | 不要把所有素材資訊併成一張大表 |
| 收下 doctor 與檢查面板 | ✅ 沒有代號的人補進 `PEOPLE`（第五節） | `capacity/audit.ts` 的 480 檔預算退役 | 不要自動刪「沒用到」的圖 |
| 出版前手動跑一次 doctor | ✅ MANIFEST 補 41 列來源 | 超過 800 MB 時，把閒置圖移出網站 | 不要為了容量壓低圖片品質 |
| | 主人決定配音範圍 | | 不要把五個檢查工具寫成一個 |

各項的代價：

| 項目 | 現在的壞處 | 動幾個檔 | 風險 | 怎麼驗證 | 值不值得 |
|---|---|---|---|---|---|
| 補人名 | 孩子看到英文代號 | 7 個任務檔，各加一行 `cast` | 很低，不動節點代號 | `bun run doctor` 變成 ✓ | 很值得 |
| 出版前擋 | 錯會在出版後才看到 | 1 | 低；電腦忙時多等一分鐘 | 故意放一張壞圖，出版要停 | 值得 |
| 補 `PEOPLE` | 圖交來了，畫面仍是一個字 | 2（`art.ts`、`docs/npc-list.md`） | 中；同一人兩種稱呼要對到同一個代號 | doctor 第 11 項歸零 | 值得，和下一批立繪一起做 |
| 退役 480 檔預算 | 那是舊試玩頁的上限，數字已沒有意義，九份說明還在引用 | 約 9 | 低 | 圖稿缺口照樣列得出來 | 有空再做 |

### 十句沒有中文名字的臺詞

在該檔的 `cast` 加上對應的一項即可。

| 檔案 | 節點 | 要補 |
|---|---|---|
| `m4-easy-sums.json` | c14 | `"evan": "艾文"` |
| `m5-why-not-grab.json` | d06c | `"mori": "莫里"` |
| `m7-before-daybreak.json` | b04、c03 | `"tilly": "蒂莉"`、`"ada": "艾妲"` |
| `m7-late-ferry.json` | d10 | `"tilly": "蒂莉"` |
| `q7-hammo-stairs.json` | a07 | `"linnie": "林妮"` |
| `q7-lords-dishes.json` | d02 | `"linnie": "林妮"` |
| `q7-warm-tea.json` | a09、a11、a15 | `"hagen": "哈根"` |

原因：`nameOf` 找不到名字時直接回傳代號（`src/ui/content.ts:253`），原本沒有檢查會看這件事。

## 一、從交件到畫面

| 素材 | 怎麼進遊戲 | 要不要手動登記 |
|---|---|---|
| 插圖、立繪、頭像、物品、痕跡、小站、手稿、圖示等 18 類 | 照檔名放進資料夾 → `bun run content` → `src/ui/art-list.ts`（規則在 `scripts/list-content.ts:63`） | 不用 |
| 地圖上的房子與擺設 | `src/ui/world/props.ts:100` 的 `SHEETS`：圖、比例、落腳點、窗光 | 要，因為落腳點要用眼睛量 |
| 對手與戰鬥動作 | `src/ui/battle-art.ts`，`FOE_FRAMES` 在 229 行 | 要，同上 |
| 人名對到臉 | `src/ui/art.ts:7` 的 `PEOPLE` | 要，最容易漏 |
| 字型 | `scripts/fonts/subset.py` 與 `faces.py` 只留用到的字 | 有新字要重跑 |
| 配音 | `assets/voice/register.ts` → `clips.ts`；沒有錄音就用裝置語音 | 要 |

之後 `scripts/art-packs.ts` 自動分包。單檔與分包版透過 `src/ui/bundle.ts` 和 `assets/runtime/media.ts` 讀圖；網站版直接用原檔。重抓與逾時由 `assets/runtime/steady.ts` 處理。

同一張圖的資訊有六處：檔名（代號）、`SHEETS`／`FOE_FRAMES`（落腳點）、檔頭（尺寸）、`MANIFEST.md`（來源與指紋）、`art-review070/records`（審查）、`art-packs.ts`（圖包，現算）。後兩者和尺寸都能用程式比對，看起來多，實際上不會互相矛盾而沒人知道。真正會漏的只有手寫的 `PEOPLE` 與 `MANIFEST.md`，兩處都已納入 doctor。

### 找不到圖時，畫面會怎樣

| 地方 | 結果 | 孩子看得出來嗎 |
|---|---|---|
| 對話人像 | 立繪 → 小頭像 → 姓名第一個字；不會借別人的臉（`Face.tsx`） | 看得出來 |
| 劇情插圖 | 整張不出現，文字照讀（`Plate.tsx`） | **看不出來，最容易溜過去** |
| 地圖人物與物件 | 有墨線圖就用墨線；沒有就是小黑塊（已實測） | 看得出來 |
| 物品 | 同類的墨線圖示 | 不明顯 |
| 獎勵 | 只剩名稱 | 不明顯 |
| 開場 | 每 6 秒重試（`Opening.tsx:53`） | 會停住 |
| 長路 | 必要的圖會停下來請人重試，裝飾留白 | 必要的看得出來 |
| 對手 | 墨線圖 | 看得出來 |
| 配音 | 改用裝置語音 | 聽得出來 |

## 二、清點

以下都只列、不刪。完整名單執行 `bun run doctor --list`。

| 項目 | 數量 | 說明 |
|---|---|---|
| 程式引用卻沒有檔案 | 0 | |
| MANIFEST 有登記、沒有檔案 | 0 | 6,785 列（417c7622） |
| 指紋不符 | 0 | |
| 插圖對到不存在的劇情 | 0 | 3,139 張全部對得上 |
| 在用、MANIFEST 沒有登記 | 0 | 417c7622 時是 89，2026-12-27 補完最後 41 列 |
| 有立牌、不在地圖上的人 | 56 人 | 多半只在對話出現，不算錯 |
| 沒有臺詞用到的表情 | 79 張 | 逐張的建議在第五節 |
| 沒有地區用到的圖 | 1 | `prop-gravestone`，原因在第五節 |
| 放在 assets、沒有接進遊戲 | 81 | 逐類的原因在第五節 |
| 內容相同 | 1 組 | `q3-eight-homes--t01`、`t02`，194 KB，故意共用 |
| 尺寸或容量不合規格 | 29 | 23 張插圖、6 張收成物品，看起來清楚就不必重畫 |
| 沒有代號的說話者 | 0 | 2026-12-27 補完 |
| 有代號、還在等圖 | 283 人 | 等交件，清單在 [`scene-objects.md`](scene-objects.md) 的「要畫的人物」 |

「沒用到」是照登記與劇本推算，動態組出來的名稱可能誤列。刪除前要逐張查，所以 doctor 只放在「要看一下」。

### 容量

網站版實際打包 704 MB（4d7cdae0，6,757 個檔），其中圖 662.5、劇本與題庫 24.7、程式 6.2、字型 8.9、配音 1.8 MB。

| 類別（417c7622） | 檔數 | MB |
|---|---|---|
| 劇情插圖 | 3,139 | 480 |
| 立繪 | 616 | 72 |
| 對手 | 141 | 14.9 |
| 地圖立牌與物件 | 1,046 | 14.8 |
| 物品 | 446 | 10 |
| 戰鬥背景 | 30 | 9.2 |
| 大地圖聚落 | 56 | 8.7 |

最大的單檔是教育部隸書字型（`moe-li`）5.0 MB。圖的前二十名（KB）：

| | 圖 | KB | | 圖 | KB |
|---|---|---|---|---|---|
| 1 | map/atlas 三燈港 | 713 | 11 | maps/depth 燭匠街 | 419 |
| 2 | map/atlas 石磨鎮 | 661 | 12 | maps/depth 雲上牧場 | 414 |
| 3 | map/atlas 雷痕崖 | 641 | 13 | map/atlas 無聲穀窖 | 411 |
| 4 | maps/kingdom | 487 | 14 | 港口路緣 | 404 |
| 5 | maps/depth 石磨鎮 | 481 | 15 | maps/depth 玻璃匠村 | 396 |
| 6 | maps/depth 七井礦場 | 435 | 16 | maps/depth 東境哨站 | 395 |
| 7 | maps/depth 無聲穀窖 | 433 | 17 | maps/depth 老渡口 | 392 |
| 8 | maps/depth 騎士校場 | 424 | 18 | maps/depth 三燈港 | 391 |
| 9 | maps/depth 學徒庭 | 424 | 19 | maps/depth 風鈴哨塔 | 377 |
| 10 | maps/depth 城堡 | 419 | 20 | battle 石磨鎮清晨 | 372 |

二十張合計約 9 MB，壓它們沒有意義；容量由插圖張數決定，平均每張 157 KB。

圖與配音的成長：0.1.0 189 MB → 0.4.0 267 → 0.5.7 324 → 0.6.0 384 → 0.6.1 610 → 0.6.12 625 → 0.6.15 661.5。最大的一次是 0.6.1 補插圖，之後每一版只增加幾 MB。

0.7.0 還要收的（照各清單缺的張數乘以現在的平均大小估算）：插圖約 270 張 41 MB、立繪約 300 張 10–35 MB、立牌 11 MB、街景 4 MB、地標 2–4 MB、物品 2.4 MB，合計 70–100 MB。所以整站約 **775–805 MB**，會看到 800 MB 的提醒，不到 900 MB。

配音清單有 24,810 句。照現有每句 39 KB 算，全錄約 945 MB，不能和遊戲放在同一個網站。

## 三、哪些錯會溜過去

167 筆「修正：」提交用標題關鍵字分類，是大略數字：

| 種類 | 筆數 | 現在有沒有自動檢查 |
|---|---|---|
| 劇情前後不合、年份、稱呼 | 38 | 只有用詞與年份的一部分 |
| 走不過去、站位、帶路 | 26 | 有，`check-quests` |
| 檢查工具自己的錯 | 24 | — |
| 版面蓋住、切到字 | 18 | 樣式有；畫面要跑 `scripts/play/layout.cjs` |
| 立繪、立牌用錯或缺 | 14 | 有，`faces`；看不出「畫錯人」 |
| 戰鬥、裝備結算 | 13 | 有 |
| 圖沒出現、圖包、下載 | 12 | 有 |
| 其他、題目、效能、存檔 | 22 | 部分 |

**最常溜過去的是劇情前後不合。** 這類沒有程式能判斷，只能靠連讀。程式的錯裡最多的是走不過去，從 0.6.8 起已經有檢查。

| 發生過的錯 | 現在抓得到嗎 |
|---|---|
| 圖片消失 | 檔案沒接上、壞掉、打包後少檔：doctor 抓得到。網路中斷：檢查面板抓得到 |
| 文字缺字 | 抓得到 |
| 立繪用錯人 | 沒有對到、兩個名字共用一張臉：抓得到。圖本身畫成別人：抓不到，要靠審圖 |
| 出版後才看到走不過去 | 抓得到。走動的路人、被畫面擋住看不見：抓不到 |
| 尾聲大龍寫成小龍 | 抓不到，要靠連讀 |

## 四、工具怎麼分工

| 工具 | 只管什麼 | 什麼時候用 |
|---|---|---|
| `scripts/validate-content.ts` | 單一檔案的格式；提交時只驗改到的檔 | 自動 |
| `scripts/check-quests.ts` | 每個任務時間點走不走得到、站不站得到，7,563 種場面，並建議搬到哪 | 改地圖或任務 |
| `assets/ref/art-review070/review.ts` | 原圖：指紋、尺寸、重複、誰審過 | 審圖 |
| `assets/ref/scene-check071/scan.ts` | 先跑 `review.ts`，再加上每張圖擺在哪些場景、錨點與實景簽核 | 領圖、審場景 |
| `assets/runtime/capacity/audit.ts` | 清單裡還缺哪些圖；舊試玩頁的 480 檔預算 | 查缺圖 |
| `bun run doctor` | 不自己重算：跑上面的工具，加上次出版到現在改到的測試，翻成白話；只補「有沒有接上」 | 出版前、看到怪事時 |

重疊與合併：

- **已經合併的：** doctor 原本有自己的圖片清冊，改用 `scan.ts` 的 `images.csv`、`all.jsonl`、`duplicates.jsonl` 與 `missing.jsonl`，自己那份已刪。
- **重疊但不重報的：** `scan.ts` 也驗門口與站位，但只看任務前後 202 種場面；doctor 以 `check-quests` 為準。`placements.csv`、`variants.csv` 是給人查的表，doctor 不讀。
- **可以合併的：** `audit.ts` 的 480 檔預算可以刪，「還缺哪些圖」留著。這個檔有九份說明在引用，所以沒有直接動。
- **不要合併的：** `validate-content` 要快，`check-quests` 要全，審圖要留下人的簽名，目的不同。

### doctor

- 只讀不改。有一定要修的，結束代碼是 1；沒有問題就一行。
- 不跑全量（`AGENTS.md`「測試原則」）。每次都做的是成品檢查：壞檔、缺圖、容量、清單、文字合約、每一條任務走不走得到、打包後少不少檔，以及直接查成品的七支測試：缺字、缺臉、分包、開場、錄音、小註、版型（`scripts/doctor.ts` 的 `ALWAYS`，七支一起 CPU 不到 5 秒）。這七支不看改了什麼，提交檢查的規則表漏了一條，還有這裡擋著。其他測試只跑上次出版（`gh-pages` 標題裡「來自」的那個提交）到現在改到、提交時又沒有留下通過紀錄的；資料夾裡還沒提交的改動也算。`--all` 才跑每一支，主人開口才用。
- 找不到上次出版的提交，平常自己跑只列在「要看一下」。從 `bun run publish-web` 出版時就擋下：出版過，標題卻讀不出「來自」，或那個提交不在電腦上，都不能出版。查出是哪個提交以後，執行 `PUBLISHED=<提交> bun run publish-web`。只有真的第一次出版才放行。
- 全部通過就記下現在的提交，下一次不重跑。資料夾裡還有沒提交的檔時不記。
- 時間（2026-12-28，四核心，負載 4–6）：沒有要補跑的測試時 11–14 秒、CPU 約 22 秒；要補跑 20 支時 37 秒、CPU 49 秒。以前固定跑一百多支，23 秒、CPU 40 秒。所以提交時有留紀錄會變快；很多提交沒有紀錄（別臺電腦做的、自動合併的、跳過檢查的）時反而比以前久，因為街景、出題這些以前不跑的，改到了也會跑。
- **確認還擋得住：** 在練習用的副本裡弄壞 30 種，一種一次，再還原，全部會停下來：缺字、壞檔、缺圖、圖沒登記、清單過期、分包目錄過期、英文代號說話、前置互相等待、東西擋門、門通到不存在的地方、對話接到不存在的格子、題庫與書庫格式錯、東西沒有圖、人沒有臉、手稿標示、開場時間、錄音對不上、樣式切到字、街景擋路、鎮上擺設、打開要下載太多、打包少檔、整站太大、改了故事沒校閱、說破太早、清冊與測試跑不起來、熟練度超過一百，還有跳過檢查就提交的壞規則。
- 其中六種（缺圖、對話斷掉、題庫格式、書庫格式、門通錯、程式寫壞）會讓檢查自己先停下，只印英文的錯誤，沒有翻成白話。照樣不能出版。
- 任務的前置代號打錯，以前也會這樣停下。現在印成一條「一定要修」，寫出是哪一條任務，其他項目照樣列出來。
- 電腦太忙而超時的項目會寫「沒有檢查完」，不會當成遊戲壞掉。
- 如果 `dist/web` 存在，也會對照打包後的檔案有沒有少。它看的是上一次打包的結果。

### 檢查面板

程式在 `src/ui/peek.ts` 與 `src/ui/Peek.tsx`。在瀏覽器實測（390×844，網站版）：

- 平常的網址沒有按鈕，也沒有下載面板的檔案。加了 `?debug=1` 才多下載。
- 故意擋掉立牌，面板列出 `檔案 map/npc-thomas.webp（404）` 與 `地圖 npc-thomas（黑框）`，和畫面上的黑塊一致。
- 存檔裡的孩子與小龍名字沒有出現在複製的文字裡。
- 限制：它不是密碼鎖，知道網址寫法的人都能打開。沒有在真的 iPhone 上試過。插圖故意不放和忘了放，它分不出來。

## 五、登記與接線（2026-12-27）

### 說話的人都有代號了

`src/ui/art.ts` 的 `PEOPLE` 補了 111 個名字，地圖上的稱呼也一起登記。代號照 `docs/npc-list.md`。11 個已經有圖，現在會直接顯示：班諾（就是旅店的老客人）、沒有人的腳印、碎皮縫的羊、紙摺的飛龍、藤壺騎士（含坐在渡船邊的）、石橋巨人、塞壬像，以及三種稱呼的獅鷲。其餘 100 個等 Codex 交圖，圖放進資料夾就會出現，不必再改程式。

- **撞名改掉的三個代號**（只改給 Codex 的清單，劇本代號沒動）：衡塔的丹娜改 `lorren-dana`，不和三燈港的黛娜 `dana` 共用；鏟雪的哥登改 `snow-gordon`，不和長明城的戈登 `gordon` 共用；紡羊毛的阿嬤改 `wool-granny`，不再借 `elder`。
- **撞名改掉的一個人**：雷痕崖數雷聲的男孩原本也叫羅倫，會用到衡塔那位爸爸的臉和身高，改名柯迪 `cody`（物件代號 `tr-counting-boy` 沒動）。`tests/faces.smoke.ts` 會擋下孩子和大人同名。
- **同一個人，兩種稱呼**：來玩的牧場孩子＝趕車家的女孩；提燈的人＝奧斯卡；披著毛線披肩的太太＝毛線披肩太太。
- **故意分開的**：門後的女人（瑪芮）、補靴子的老兵（羅德）、練字的老先生（賽勒斯）、路過的女人（伊蓮）各用自己的代號。不然一開口就看得出是誰。
- 還沒喚回名字時說的話，改用戰鬥前的圖：`m4-scraped-sheep` 三句、`m4-empty-racks` 一句、`ch-g6-eight-ships` 一句。
- 潮塔的採買、喬安、諾頓、趕驢的人原本借到性別不對的立牌，換成合適的鄰居立牌（`assets/map/town048/people.ts`）。

### 這次接上的圖

| 圖 | 接到哪裡 |
|---|---|
| `foes/scraped-sheep-blank`、`-restored` | 紙坊地圖上那隻背對你的羊，原本是一隻普通的灰羊 |
| `foes/scale-sentinel-restored` | 衡塔底層的天平衛士，原本是一塊石頭。圖上兩個秤盤都垂著、各有一隻麻雀，地圖短句已改成一樣；戰鬥結束那句（`foes.json`）還沒改 |
| `map/prop-mill-door` | 〈字書少了一本〉的水車小屋。門邊有一塊小木片，和文字一樣；原本是指路牌 |
| `map/in-door` | 〈想砸塔的人來修樓梯〉樓梯底下的小門，縮成 1.4 公尺；原本是木箱 |
| `foes/` 的藤壺騎士、石巨人、獅鷲、沒有人的腳印 | 對話人像 |

接圖時在瀏覽器裡看到一個舊問題，一起修了（`assets/gentle/world.ts`）：站在地圖上的失名者，例如老樹人、信使馬、酒杯小妖，正式圖載好以後會被上下拉長或壓扁；玩家走近、牠轉過來時，又會換回墨線圖。現在換圖時大小跟著重算，轉身也留住正式圖。

### 交了但沒有接的，和原因

| 圖 | 為什麼不接 |
|---|---|
| `map/prop-gravestone` | 石頭上刻麥穗。塔門旁的碑要刻「我在，門就在」五個字，而且跟人一樣高，不是這塊 |
| `map/wild/` 六張（九孔橋、田壟、石階、牆腳的果樹、井、寬石板路） | 圖很好，是給大地圖用的。山脈和地形還沒定稿，現在放會再搬一次。地形合併後照 `wild-traces-list.md` 放 |
| `foes/` 的 `gate-lion`、`ink-carp`、`lost-goose`、`paper-kite`、`stele-turtle` 各三張 | 早期的東方風對手，美術定為中世紀奇幻後換成現在的對手 |
| `battle/gear/` 六張 | 舊的疊圖做法，已由現在的裝備圖取代 |
| `items/pack/art/bound`、`knight` | 行囊封面的試作 |
| `map/bush`、`map/tree-oak`、`map/millstone/candles`、`herbs` | 已有同一種東西的新圖 |
| `maps/kingdom/` 十六張、`maps/depth/walk/` 十六張、`maps/depth/` 的 `arch-bridge`、`plank-bridge`、`summit` | 舊大地圖的底圖和地標，已換成現在的地形 |
| `phone.jpg`、`preview.webp`、`compare.webp`、`revisits.webp`、`exit.jpg` 等 11 張 | 交件時的實機截圖，不是遊戲用圖 |
| `items/src/item-star-berry.svg` | 測試用的原始檔 |

### 沒用到的表情：建議用在哪一句

一張都不刪。在那一句加上 `"expr"` 就會出現。改之前請連前後兩三句一起讀，語氣對才加。

`worried`、`angry` 不在 `src/content/schema.ts` 的表情清單裡，現在寫了會擋下來。要用這五張，先把這兩個字加進清單，並在 `art.ts` 的 `NEAR` 給沒有這張圖的人退路（`worried` 退 `sad`、`angry` 退 `determined`）。

| 人 | 閒置的圖 | 建議 |
|---|---|---|
| 愛琳 | sad、surprised | `w5-before-the-bell` d01「今天不開船。對不起。」用 sad；b10「海在吼」用 surprised |
| 阿爾多 | determined、smile | `w3-dots-on-the-window` a04 被丟帳單用 determined；x3 教人照顧鳥用 smile |
| 安瑟 | sad、smile | `m5-thirty-seventh` b09「我一直不敢說」用 sad，e14「我想起來了」用 smile |
| 巴提 | surprised | `q3-lost-ring` d5「一千三百六十公斤？」 |
| 包曼 | smile | 沒有合適的句子。x5 答應寫同一頁時勉強可用，現在是 surprised |
| 碧翠 | determined、gentle | `w3-walking-pinecone` a02「站住！那是我的松果！」用 determined；x5「要出門吃飯的媽媽」用 gentle |
| 柏塔 | gentle | `w5-no-name-on-the-stone` g02「好名字」，現在是 smile，換哪一張都可以 |
| 布洛 | excited、smile | `q3-tall-tales` d06a 問爪子用 smile。excited 最適合 c04 吹牛，但那是對證畫面，沒有 `expr` 欄位 |
| 柯琳 | gentle、worried | `m5-airing-day` d03e 找到退咳的藥方用 worried；`q5-cloth-edge` a02「剪吧」用 gentle |
| 賽勒斯 | exposed | 停下來想起一件事的樣子。`q7-lords-dishes` b08（現在是 weary）、`m6-thirty-nine` a04（現在是 sad） |
| 多格 | determined、surprised | `w5-the-sea-moved-out` a03「笑了四十年」用 determined；surprised 沒有合適的句子 |
| 狄倫 | smile | `w3-fish-that-keeps-its-word` a04 |
| 埃米爾 | gentle | `w3-umbrella-older-than-kings` b03「它沒有在看我」 |
| 法比安 | sad、surprised | `w3-two-honest-bells` b11 想買舊鈴用 sad；b01 被說說謊用 surprised |
| 芙洛阿嬤 | gentle | `q7-flo-candy` b05、`q7-robbie-age` e09 |
| 芙莉 | sad、surprised | `m5-thirty-seventh` f03「你也從來沒有問過我」用 sad；`q5-florys-needle` c02 發現夾了東西用 surprised |
| 蓋柏 | smile | `w3-uphill-water` a07「不過看完要稱讚我」 |
| 嘉黛 | gentle | `w3-names-under-bridge` a07「那裡是牠的家」 |
| 甘特 | smile、surprised | `q3-imp-keeper` b07c 悄悄送一雙用 smile；a04 用 surprised |
| 葛蘭 | exposed | `m5-average-sixteen` h03「你說的是下層窖？」、`m6-forty-sacks` a08「我要怎麼記？」，現在都是 sad |
| 漢娜 | surprised | `m5-airing-day` b11b「做大水了！」 |
| 赫伯 | surprised、weary | `q5-worm-hiccups` b08「原來是一根直管子」用 surprised；b03 兩隻手都在忙用 weary |
| 荷塔 | gentle、sad、smile | `w3-roots-at-the-door` b05 想起爸爸用 gentle；b06「我騙他說，拔了」用 sad；smile 沒有合適的句子 |
| 希達 | surprised | `m5-give-back-my-words` d02 只錯一個字 |
| 霍斯 | determined、smile、surprised | `w5-whose-fault-was-the-bridge` a01「我要告橋！」用 determined；e05 幫母雞說話用 smile；e02「我改告河」用 surprised |
| 裘莎 | determined | `w3-extra-bowl` a08「不准丟！」 |
| 露卡 | smile、worried | `m3-sign-gone` d18 關心哈洛的腰用 smile；c12「我不想說」用 worried |
| 盧登 | worried | `m3-sign-gone` d21「忽然忘記自己是誰」、`m3-what-to-write` d04b |
| 瑪芮 | exposed | `m6-twelve-years` d04「我敲不下去」、`m6-first-hello` c03d，現在都是 sad |
| 馬汀 | surprised | `m5-give-back-my-words` c03「話不能這樣說」。最適合的 c05 是對證畫面，沒有 `expr` 欄位 |
| 馬提 | surprised | `m3-sign-gone` e03「二十六個？」 |
| 梅寶 | surprised | `q3-roof-whistle` a03 有人在屋頂吹哨子 |
| 蒙提 | smile | `w3-house-to-let` b06 |
| 摩頓 | gentle | `w3-river-that-carries` e03「會。」 |
| 麥隆 | excited、surprised | `w3-sir-log` b06 小聲說牠是鳥用 surprised；excited 沒有合適的句子 |
| 娜雅 | gentle、sad、surprised | `w5-numbered-villages` d02 等果子變甜用 gentle；b04「只剩一棵了」用 sad；b07「什麼門？」用 surprised |
| 諾曼 | smile、surprised | `q5-worm-hiccups` c04 講給自己聽用 smile；c14「原來就是他！」用 surprised |
| 奧拉 | determined、sad、smile | 只有一句：`w5-after-the-big-wind` a04「誰也不准下去」用 determined。另兩張等她有新的句子 |
| 珮娜 | smile | `q3-downstream-window` b06「被子是乾的！」 |
| 菲力 | determined、excited、sad | `w3-last-on-the-ferry` a03「我排第一個！」用 determined；b05 小聲說用 sad；b06「快上去！」用 excited |
| 菲比 | smile、worried | `q5-tome-goes-out` b06 自己縫的用 smile；b04「他的眉毛好兇」用 worried |
| 雷蒙 | smile | 只有一句「我沒有寫錯」，配笑臉不太合，先留著 |
| 雷米 | smile、surprised | `w3-hired-the-wind` b07「原來」用 surprised；a01 用 smile |
| 蘿達 | angry、exposed | `q5-two-pots` b02 說自己那一鍋用 angry；b04「算我說錯」用 exposed |
| 羅德 | exposed | 拿著紙、皺眉想不起來。`ch-g7-our-side-latch` e31c「手上也有圖」，現在是 sad |
| 露比 | smile | `w5-counting-in-the-fog` b02「我叫露比！」 |
| 桑德 | gentle | `w5-measuring-the-queen` e04「有一大球毛線」 |
| 瑟拉 | gentle | `w5-a-word-to-stop-the-wind` a05 |
| 瑟琳 | gentle、smile | `w3-paper-from-bark` a04 說起弟弟用 gentle；b05「字要寫大一點」用 smile |
| 雅妮 | surprised | `w3-red-rope-in-fog` e02「尾巴這麼長啊！」，現在是 gentle |
| 尤娜 | determined | `w3-broken-tiles-white-salt` a08「補好了，才能倒」 |
