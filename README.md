<div align="center">

# 歸名物語

**當世界忘了名字**

給臺灣國小三年級到國一孩子的中古奇幻閱讀冒險 RPG

[**開始玩**](https://u9401066.github.io/muse-dragon-pet-adventure-saga/?openExternalBrowser=1)　·　[版本紀錄](CHANGELOG.md)　·　[文件總覽](docs/README.md)　·　[製作群](CREDITS.md)

用手機直拿，打開網頁就能玩。不必安裝，也不用註冊。

</div>

<p align="center">
  <img src="docs/images/title.webp" width="260" alt="封面：主角、小龍與騎士希爾薇望著遠方的長明城">
  <img src="docs/images/reading.webp" width="260" alt="故事畫面：藏在糧倉牆縫裡的一封信">
  <img src="docs/images/battle.webp" width="260" alt="戰鬥畫面：答題喊出石牛魔像的真名">
</p>

## 這是什麼樣的故事

在洛恩王國，每樣東西都有自己的名字。名字被忘記，東西就會走樣：路標褪成空白，石牛停不下來，守倉的老人天天描著牆上的字，卻想不起那些字是什麼意思。

你是長明城學徒庭的孩子，全班只有你還讀得見那些正在消失的字。騎士希爾薇和一隻剛孵化的小龍陪著你上路，讀信、查帳、問人、對證詞，把不見的名字一個一個找回來。

主線一共五卷，從三年級讀到國一，像一套長篇小說。路上選過的事，後來會有人記得。

## 怎麼玩

| | |
|---|---|
| **讀** | 任務本身就是長篇閱讀：信件、帳本、日記、告示、證詞。讀懂了，才知道下一步去哪裡。 |
| **想** | 排出事情的先後、找出誰的話對不上、把撕破的紙拼回去。答錯會告訴你線索在哪一段。 |
| **走** | 在王國大地圖和城鎮裡自由走動。路上有路邊故事、小站，還有只在某個時刻看得到的東西。 |
| **戰** | 限時的回合戰鬥。答對題目，補回對手遺失的真名；名字補滿一半，就能把整個名字喊出來。 |
| **養** | 小龍會長大。牠練熟哪一種氣息，就會長成不同的樣子。 |
| **記** | 手札收著線索、做過的選擇、認識的字，還有真實世界的小註：故事裡的事，在臺灣哪裡看得到。 |

<p align="center">
  <img src="docs/images/kingdom.webp" width="260" alt="王國全圖：可以放大，看得到城鎮、河流與道路">
  <img src="docs/images/quests.webp" width="260" alt="任務頁：現在要做什麼、為什麼要去、主線走到哪裡">
</p>

## 給家長和老師

- **對象**：國小三年級到國一。一開始從三年級讀起，題目難度會看孩子各科的表現慢慢調整。
- **學科放在哪裡**：國語、數學、英語、自然、社會的題目在戰鬥和故事裡出現。平常冒險時，畫面不會寫學科名稱。想專心練某一科，手札裡有「練習」。
- **對應課綱**：劇本寫了對應的十二年國教學習重點，對照表在 [docs/curriculum-map.md](docs/curriculum-map.md)（會提到後面的劇情）。
- **題目的品質**：題目由 AI 編寫與整理，再由另一位 AI 不看答案做過一遍。**還沒有請老師全面審過**，答完題可以按「這題怪怪的」，題號會記在家長頁；看到有問題的題目，歡迎開 issue 告訴我們。
- **輸了不會怎樣**：不扣進度，也不算輸過幾次。每一場戰鬥、每一題都可以先離開，回來再接著做。
- **幾天沒玩也不扣東西**：小龍不會餓死，沒有每日簽到，也沒有付費內容。
- **英文配音**：大部分是裝置內建的電腦語音，一部分是 AI 生成的錄音，都不是真人聲音。
- **進度存在哪裡**：存在這臺裝置的瀏覽器裡，沒有傳到別的地方。清除網站資料會一起清掉，很久沒打開也可能不見。放長假或換裝置前，請先在首頁的「選單」按「搬存檔與備份」，存成檔案。
- **電子小說**：讀完全部的故事，首頁會多一本《歸名物語》全書，支線收在外傳。想先看的大人，可以從設定最下面打開。

## 現在有多少內容

<!-- 統計開始 -->
| 內容 | 數量 |
|---|---:|
| 主線 | 201 份劇本 |
| 支線 | 428 個 |
| 路邊與小站故事 | 81 則 |
| 中文文本 | 3,622,574 字 |
| 故事裡的閱讀題 | 4,241 題 |
| 戰鬥題庫 | 6,103 題，另有現場出題 |
| 可以走進去的地方 | 32 處 |

0.8.0 版的數字，由 `bun run stats` 更新。完整統計見 [docs/stats.md](docs/stats.md)。
<!-- 統計結束 -->

**已經完成**：三年級到國一的五卷主線，和五個年級的支線。

**還在做**：地形和道路的修訂（預計 0.8.0）、劇情插圖與鎮民頭像、手札小註的手稿圖。**還沒做**：請孩子拿真的手機玩一次。

每一版改了什麼，看 [CHANGELOG.md](CHANGELOG.md)。

## 自己執行

需要 [Bun](https://bun.sh)。

```bash
git clone https://github.com/u9401066/muse-dragon-pet-adventure-saga.git
cd muse-dragon-pet-adventure-saga
bun install        # 安裝依賴，也會掛上提交前的檢查
bun run demo       # 打包到 dist/game/，用任何靜態伺服器打開就能玩
```

| 指令 | 做什麼 |
|---|---|
| `bun run typecheck` | 型別檢查 |
| `bun run t ./tests/<檔名>` | 單獨跑一支測試 |
| `bun run test` | 全部測試。平常不用跑，提交時會自動跑改到的那幾支（`AGENTS.md`「測試原則」） |
| `bun run web` | 打包網站版到 `dist/web/` |
| `bun run content` | 新增劇本、地圖或短文後，重新產生內容清單 |
| `bun run quests` | 檢查任務會不會互相擋住 |
| `bun run lines` | 檢查臺詞長度與寫法 |
| `bun run stats` | 更新統計和上面那張表 |
| `bun run balance` | 重算戰鬥數值表 |

想讓電腦替你把遊戲走一遍，看 [scripts/play/README.md](scripts/play/README.md)。

## 專案怎麼組成

React 19 做介面，Phaser 4 畫地圖與戰鬥，規則全部是 TypeScript 純函式，內容用 Zod 檢查。

```
src/content/   劇本、支線、地圖、物品、對手（JSON）與格式檢查
src/engine/    規則：戰鬥、任務、地圖、成長、出題。不碰畫面
src/save/      存檔與動作結算
src/ui/        介面；ui/world/ 是地圖與戰鬥場景
src/host/      接進 Muse space 的部分
assets/        美術、配音與介面零件
data/          題庫、課綱對照、來源與授權
docs/          設計文件
scripts/       打包、檢查、統計、自動試玩
tests/         規則與內容測試
```

右邊可以用左邊，左邊不可以用右邊：`content` ← `engine` ← `save` ← `ui` ← `host`。細節在 [ARCHITECTURE.md](ARCHITECTURE.md)。

## 想一起做

1. 先讀 [AGENTS.md](AGENTS.md)：分工、哪些事可以直接做、哪些要先問，以及不可以放進 repo 的東西。
2. 寫劇本前讀 [風格準則](docs/style.md)、[臺灣用語](docs/tw-usage.md) 和 [劇本格式](docs/story-format.md)。
3. 出題前讀 [書庫準則](docs/reading.md) 和 [題庫格式](data/question-schema.json)。不可以照抄試卷或課本。
4. 畫圖前讀 [美術方向](assets/ART-DIRECTION.md) 和 [工作清單](docs/codex-tasks.md)。
5. 提交時會自動跑和這次修改有關的檢查，沒過就不能提交。這個專案不用線上 CI。

全部文件的目錄在 [docs/README.md](docs/README.md)。有些文件寫著全劇的祕密，目錄裡標了 🔒，還想自己玩的人請先不要打開。

## 來源與授權

- 程式碼採用 [Apache License 2.0](LICENSE)。
- 題庫大部分自編，少數取自 MIT 授權的題庫。**另外約 1,400 題來自兩份網路上公開、但原作者沒有標示授權的題庫**（classroom-hub、taiwan-exam-bank）。我們重新解過、改寫過一部分，出處都有寫；原作者若有意見，會整份撤下。逐份來源在 [data/SOURCES.md](data/SOURCES.md)，說明與授權全文在 [data/licenses](data/licenses)。
- 配音、字型、音樂與美術的來源，在 [CREDITS.md](CREDITS.md) 和 [assets/MANIFEST.md](assets/MANIFEST.md)。
- 劇本和閱讀題是本專案原創；引用的古典詩文是公版，出處寫在各檔裡。

專案名稱沿用最初的 *Muse Dragon Pet Adventure Saga*，作品名稱是《歸名物語》。
