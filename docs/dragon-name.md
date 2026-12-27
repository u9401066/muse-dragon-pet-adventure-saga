# 小龍的叫法

> 🔒 內部文件，含後面章節的內容，不給孩子看。
> 2026-12-27 主人定案。規則寫進正典 `canon-v5.md`，登記在 `data/canon/dragon-name.json`。

## 1. 四種場合

| 場合 | 畫面上寫 | 怎麼做 |
|---|---|---|
| 牠說話的名牌：故事、重讀、電子小說、前情提要、路上聽見、想一想、聽寫 | 孩子取的名字 | `plateOf`（`src/ui/content.ts`） |
| 牠自己躺在鎮上的時候（〈五百個名字寫到天亮〉）：點牠的按鈕、名牌、城鎮地圖、路上認識的人 | 孩子取的名字 | `folkName`（`src/ui/content.ts`）；地圖檔照舊寫「小龍」 |
| 戰鬥、旅伴、行囊、技能樹、存檔頁、結尾頁 | 孩子取的名字 | `callOf`（`src/engine/names.ts`） |
| 認識牠的人當面叫牠、主角開口叫牠 | 孩子取的名字 | 句子裡寫 `{dragon}` |
| 旁白、陌生人、名單、登記簿、紙條、題目、選項、委託人 | 小龍 | 直接寫「小龍」 |

- 還沒取名、存檔裡沒有名字，都叫「小龍」。序章 b11e 可以按「先叫小龍」，以後在旅伴頁再取。
- 走到〈九點以前〉（`m7-nine-oclock`）還沒取名的，翻開故事以前由介面問一次「要不要替牠取個名字？」（`askName`，`src/engine/crest.ts`；畫面是 `Coda.tsx` 的 `AskName`）。按「先不要」就記下旗標 `tip-name`，不再問；卡片剛出現的 0.4 秒內按不算，免得連點兩下就跳過。按手機的返回或 Esc 是先走開：回到地圖，不記旗標，下次再問。取過名字的、那一幕已經翻開過的、從手札再走一次的，都不問。
- 重讀序章，或在電子小說翻到序章時，取名以前那幾格（b04、b08）仍然寫「小龍」。
- 沒有存檔的電子小說，孩子叫「小騎士」，牠叫「小龍」。
- 取過沒有，看存檔的 `dragon.named`。還沒取的時候 `dragon.name` 放 `小傢伙`（`UNNAMED.dragon`），這三個字不會印出來；孩子真的取名「小傢伙」，`named` 是 true，就照樣印。沒有這一格的舊存檔由 `parseSave` 補：名字不是「小傢伙」的一律算取過，存檔版本不變。畫面要名字，一律用 `petName` 或 `callOf`，不直接讀 `dragon.name`。龍巢那一隻是另一條龍，照舊寫「小傢伙」（`dragon-lineage.md` 第 8 節）。
- 〈三個空格裡的名字〉（`m7-pick-up-the-pen`）的名牌是「龍」，不是名字，也不是「小龍」。cast 寫好了，不要拿掉。
- 名字最長 12 個字，什麼字都可能。寫 `{dragon}` 的句子，前後用標點隔開，不接「的」「們」，不拿名字的字數或意思做文章。
- `{dragon}` 只能放在旁白和台詞的 `text`。地圖上的對話、長文、題目、選項不會換字，schema 會擋。
- 英文不念名字。`en` 照舊寫 little dragon 或不叫，配音照舊能播。`en` 裡寫了 `{dragon}` 才不配音，全書只有兩格：序章 b11f、國一 `m7-nine-oclock` n16。

## 2. 換成名字的句子

一共 17 格，全部查過：沒有題目、排順序、想一想或線索引用到這些句子。

| 哪一格 | 誰叫的 | 為什麼算熟人 |
|---|---|---|
| `ch-g4-grass-boat` b11、b11b | 希爾薇 | 旅伴 |
| `ch-g4-unseen-river` c08、c09 | 希爾薇 | 旅伴 |
| `q5-water-looks-back` a04 | 希爾薇 | 旅伴 |
| `q5-water-looks-back` b02 | 海菈 | 港口的熟人，整件事都陪在牠旁邊 |
| `q3-afraid-of-dark` c11 | 佩拉 | 旅店的熟人，睡前問牠 |
| `m4-thirty-sacks` d02 | 米菈 | 一起玩的朋友 |
| `ch-g7-wind-from-east` a21 | 媽媽 | 家裡點名 |
| `q6-one-old-plank` a06 | 歐文 | 船塢的熟人，請牠拿燈 |
| `q6-pot-in-the-air` b02 | 數海鷗的女孩 | 一起做過好幾件事 |
| `q6-soup-round` a12 | 中桶 | 請牠坐過去 |
| `m6-first-fire` d03 | 賣熱栗子的女孩 | 一起等，請牠抓栗子 |
| `q4-night-chess` a11x | 伙房的大嬸 | 叫牠把舌頭收回去 |
| `q4-dragon-sheep` b02 | 主角 | 開口叫牠 |
| `q4-sheep-says-no` c06 | 主角 | 開口叫牠 |
| `m7-last-shift` d17 | 主角 | 把筆交給牠 |

原本就用名字的兩格照舊：序章 b11f（第一次叫牠）、`m7-nine-oclock` n16（牠自己說要寫哪個名字）。

## 3. 不換的句子

| 哪裡 | 為什麼 |
|---|---|
| `q6-snow-stall`、`q6-hey-afu`、`q7-not-the-dragon`、`q7-afraid-of-dark`、`q7-kober-sleeps` | 故事就在講「小龍」這個叫法，換了就說不通 |
| `m7-nine-oclock` n05 | 牠說路上的人都喊牠小龍，後面要拿來和真名比 |
| `m7-pick-up-the-pen` a44 | 尾聲，叫法不能提早說破 |
| `q3-forty-baskets` b05a、f01，`q4-dragon-receipt` a12、c01、c05，`m7-ask-everything` a12f，`m6-name-by-name` d06，`ch-g4-eighth-well` b19，`q4-dragon-map` d06，`m5-fifty-five-days` e02，`q3-black-grain` e03a，`m7-last-shift` d27 | 寫在簿子、收條、地圖、紙條上，或照著上面念 |
| `q4-one-step-more` z03k、z03r，`q4-wool-tree` e13c | 歌詞 |
| `q6-jumping-chestnuts` c03 | 牠替餅取的名字「小龍餅」 |
| `q6-pot-in-the-air` e01 | 牠替吊法取的名字「小龍一號」 |
| `q4-quiet-shepherd` b08、`s5-the-nose-that-quit` c2 | 選項 |
| `q5-hiccup-thunder` a12，`q4-who-wastes-more` a09 | 第一次見面，或不是對牠說 |
| 希爾薇、佩拉、蒂莉、諾拉、露露、哈洛等人說到牠：`m3-linnie-letter` d08、`m3-singing-road` b08、`m3-ten-steps` c05a、`m4-sunny-tomorrow` a13、`m5-count-together` s08 和 b23c、`m5-not-one-wrong` b02、`m6-one-ninety-one` b01、`m6-no-answer` az4、`q4-fourteen-seats` c03、`q5-cork-and-brag` c05、`q5-endless-list` w03、`q5-sylvie-day-off` b03、`q5-twice-copied` a04、`q6-half-burnt` b06a、`q6-sand-road-bell` a03、`q6-soup-every-ten-days` a08c、`q6-ten-steps-a-day` a02、`q7-barrel-hoop` a09、`q7-pia-chair` b00a、`ch-g4-eighth-well` s02、`ch-g6-window-room` ch14、`ch-g7-wind-from-east` a08、`q3-not-flour` g02a 和 g02b、`q3-taste-of-fish` a07 | 是在說牠，不是當面叫牠 |
| `m3-banked-fire` t01、`m7-fog-bell-silent` t01、`q6-what-stones-did` t01、`q3-fourth-leg` p01、`q4-same-rope` 做完後的對話、鎮上人的招呼 | 長文和地圖上的話不會換字 |

## 4. 「幼龍」和「小龍」

「幼龍」只當成長階段的名稱：蛋、幼龍、少年龍、青年龍、成年龍、古龍（`STAGE_NAME`）。其他地方都寫「小龍」。

- `bun run dragon-word`：列出還寫著「幼龍」的地方。
- `bun run dragon-word --fix`：全部換掉。合併別的分支以後再跑一次，跑幾次結果都一樣。
- 例外寫在 `scripts/dragon-word.ts`：`SKIP` 是整份不看的檔案，`STAGE` 是說成長階段的句子。
- 提交前 `tests/dragon-word.smoke.ts` 會擋住新的混用。
- 換完看它最後列的句子。原本兩種都寫的，換完會出現兩個「小龍」。這次遇到 `q5-water-looks-back` 木頭刻的那一隻：第一次出現寫「木頭小龍」，之後兩格和回頭礁上的痕跡都寫「木頭龍」。長明城南門市集賣的玩具是另一件東西，照舊叫「木頭小龍」。
- 故事換過字以後照文字合約補一筆：`bun run proof swap 幼龍=小龍 --by 誰`。
