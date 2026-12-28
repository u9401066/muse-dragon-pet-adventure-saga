# 幼龍 RPG — GitHub 協作規範

> 本文件是所有 coding agent（Muse、其他 AI 工具）與人類開發者共同遵守的規範。
> 進 repo 先讀本文件與 `ARCHITECTURE.md`，照規矩做事，不必事事請示專案主人。

## 專案定位

- 台灣國小 3–6 年級與國一（7 年級）各學科（國語、數學、英語、自然、社會、藝術等）教材小遊戲，
  包裝成完整 RPG + 開放式探索：幼龍跟著玩家冒險成長，答題即戰鬥/解謎，
  進化樹與學習進度綁定，難度分年級、對齊課綱單元。
- 專案主人會用多個 coding agent 並行開發；本規範的目的就是讓每個 agent
  都能自主推進，不必逐項詢問主人 GitHub 上各專案的事情。

## 語言：一律繁體中文（2026-12-24 主人定案）

本專案給台灣的小學生，也給台灣的開發者。遊戲內外的文字都用**繁體中文（zh-TW）與台灣用語**：

- **遊戲內容**：劇情、題目、解析、介面、錯誤訊息。英語科題目與英語角色台詞可用英文，
  解析與說明仍用中文。
- **開發文件**：規格、設計說明、程式註解、測試名稱、腳本輸出。
- **Git 與 GitHub**：commit 訊息、合併訊息、PR、issue、留言、版本說明。commit 標題用
  「新增：」「修正：」「文件：」「題庫：」「美術：」「重構：」「合併：」開頭，不用 `feat:`、`fix:`。
- **例外**：程式識別字、檔名、branch 名稱、指令、套件名、授權條文原文、給繪圖模型的 prompt，
  以及 commit 結尾的 `Co-Authored-By` 等固定欄位。
- 匯入外部題庫時，簡體內容不可只做簡轉繁就上架：用語、課綱與授權都要重新確認。

## 授權分級（最重要）

### ✅ 不用問，直接做（做完回報即可）

- 讀取任何**公開** GitHub 專案，參考其玩法、教材結構、程式寫法
- 開 branch、commit、push 到自己的 branch、開 PR、回覆 PR 討論
- 跑 pre-commit 增量測試（見「測試原則」）、lint、typecheck、build；
  修自己 branch 上的 pre-commit 失敗
- 新增/修改遊戲內容：劇情、NPC、任務、地圖、題庫、美術素材（自製或授權明確者）
- 重構自己負責模組內的程式碼（不改公開 API 時）
- 新增文件、更新本規範的「範例/說明」段落（不改授權分級本身）。新文件要在 `docs/README.md` 加一列；
  會說出後面劇情的標 🔒
- 在 issue 留言認領任務、回報進度

### ⛔ 一定要問主人，核准後才做

- **Merge 進 `main`**——2026-12-24 起主人授權 **Claude** 直接合併並維護本 repo 的
  `main`（合併前須通過 typecheck 與 smoke/edge test）；其他 agent 照舊推自己的
  branch，由 Claude 檢視後合併，或由主人親自按
- **發布公開連結**（公開部署、公開分享 space/repo、對外宣傳）
- **刪除**檔案、branch、tag、release、issue；force-push、改寫歷史
- **金鑰與帳號設定**：新增/更換 token、secret、webhook、repo 可見性；
  新增 CI（本專案原則上不跑 CI，見「測試原則」）
- **私人資料進公開 repo**：主人或家人的姓名、照片、信件、行程、帳號資訊，
  以及任何未公開的個人資料，一律不得寫入；不確定算不算私人，先問。
  唯一例外：製作群名單（`CREDITS.md`、設定頁）上的名字，是主人 2026-12-27 親自指定的，
  照原樣保留；不可以用到別的地方，也不可以再加別的資料
- 變更授權分級本身、變更遊戲定位（學科範圍、目標年齡、收費與否）
- 引入新的付費服務、外部 API 訂閱、需要主人信用卡的任何東西

### ⚠️ 先做後報，但要在 PR 說明標記

- 新增第三方套件依賴（標記用途、授權、體積）
- 修改題庫 schema、存檔格式（標記遷移方式與相容性）
- 參考他人作品的結構做出的功能（標記來源連結與授權判斷，見下）

## Token 與金鑰安全

- Token 走安全保管機制（Muse 的 Secure Vault 或各工具的憑證管理），
  **永遠不進聊天紀錄、不進程式碼、不進 commit、不進 issue/PR 內容**。
- 權限最小化：只給本 repo 需要的 scope（讀寫 contents、PR、issues），
  不用全域 token；能用 fine-grained token 就不用 classic。
- `.env`、金鑰檔一律列入 `.gitignore`；範例設定只放 `.env.example`（無真值）。
- 發現金鑰外洩：立即停用該金鑰並通知主人，不自行「換一把就好」了事。

## 多 Agent 分工與衝突避免

- **風格（2026-12-25 主人定案）**：全作為中古世紀奇幻文學，用語、怪物與美術以 `docs/style.md` 為最高準則。
- Codex 可平行的工作包見 `docs/codex-tasks.md`；小地圖設計見 `docs/small-map.md`；物品與裝備見 `docs/items.md`。
- **角色分工（2026-12-24 主人指示）**：
  | 誰 | 負責 | 可以直接改的檔案 |
  |---|---|---|
  | Claude | 維護 `main`、劇情與文字、題庫、地圖、養成、存檔、商店規則與畫面 | 下列以外的全部 |
  | Codex | 美術、**戰鬥（程式＋演出＋平衡）**、**商品（內容＋圖）** | `assets/**`；`src/engine/{duel,battle}.ts`、`src/ui/BattlePanel.tsx`、`src/ui/battle/`、`src/ui/battle.css`、`src/ui/battle-art.ts`、`src/ui/world/BattleScene.ts`、`src/content/foes.json`、`tests/duel.smoke.ts`、`docs/battle.md`；`src/content/items.json` |
  | Muse | **養成接進 space**（資料庫、排程、九個房間、舊資料搬移），把 `main` 裝進 space，回報實機結果；**試玩與測試、戰鬥數值平衡、支線插圖、英文配音**；任務單 `docs/muse-tasks.md` | `src/host/**`、`docs/muse-report.md`、`src/content/foes.json` 的 `hp`／`power`／`period`、`assets/scenes/q*`、`assets/voice/**` |
  - 要改到對方的檔案時，先在自己的分支寫明需求，由負責的一方改。
  - Codex 交到 `agent/codex/*`、Muse 交到 `agent/muse/*` 分支，由 Claude 檢查後合併；Claude 每次開工與推送前先看這些分支，不重複做。
  - 戰鬥與其他系統的接點見 `docs/battle.md`「接手說明」。
- **一任務一 branch**：branch 命名 `agent/<工具名>/<任務簡述>`，
  例如 `agent/claude/question-bank-math-g3`、`agent/codex/map-engine`。
- 開工前先看 open PR 與 issue，避免兩個人做同一件事；認領就留言。
- 模組邊界見 `ARCHITECTURE.md`：引擎、題庫、美術、劇情分開目錄，
  跨模組改動拆成多個 PR，減少 merge 衝突。
- 不直接改別人 branch 的檔案；要接手先留言說明。
- PR 保持小而完整：一個 PR 一個主題，附測試結果與畫面截圖（UI 變更時）。
- 共用檔案（`package.json`、lockfile、schema）改動前先在 issue 喊一聲。
- 進度回報格式：做了什麼、測試結果、還剩什麼、有無需要主人裁決的點。
  沒有裁決點就不要丟問題給主人。

## 測試原則（2026-12-24 主人定案）

核心：**不跑 CI、不跑全量、不寫 unit test**。品質把關只靠
pre-commit 的增量 edge case test 與 smoke test，速度優先、抓大放小。

### 規則

1. **不跑 CI**：不設 GitHub Actions 等雲端流水線；驗證在本機
   pre-commit 完成。新增 CI 屬「一定要問」事項。
2. **只用 pre-commit test**：commit 前自動跑，沒過不准 commit，
   也不准用 `--no-verify` 繞過（緊急情況先問主人）。
3. **只跑增量式**：依本次 staged 變更判定受影響範圍，只測相關模組，
   不跑全量測試。判定方式見下。
4. **不做 unit test**：不寫逐函數的單元測試。只寫兩種：
   - **Smoke test**：關鍵路徑能跑通（遊戲能開、存檔能讀寫、答題流程走完、
     龍巢 action 有回應、題庫 JSON 能載入）。
   - **Edge case test**：邊界與異常（存檔損毀/舊版本遷移、需求值 0 與 100、
     題庫空檔/格式錯誤、訪客越權操作、龍位置查詢失敗、離線狀態）。

### Pre-commit 設置方式

- 用 `simple-git-hooks` 或 `husky`（擇一，寫入 `package.json`），
  `prepare` script 自動安裝 hook，新 clone 後 `bun install` 即生效，
  不要求開發者手動設定。
- Hook 內容固定三步，皆增量：
  1. `tsc --noEmit`（只查 staged 的 TS 檔及其相依，工具支援時；
     不支援則查受影響模組）
  2. lint staged 檔案（目前還沒有接 lint 工具，這一步是空的）
  3. 增量 smoke + edge test（見下）
- 先做很快的：文字合約、刪掉的檔還有沒有人引用、新測試有沒有登記，沒過就停。後面兩條線同時做，照上次的秒數平均分。
- **同一臺電腦同時最多兩個人在跑**，其他人會看到在等誰，輪到就自己開始，不要另外手動跑一份。
  從輪到開始算，整次最多 15 分鐘，超過就連同測試自己開的小程式一起停掉。只改一張圖也要排（檢查本身 2 到 3 秒）；只改文件不必。
- 最後如果列出「比上次慢很多」，先看是不是遊戲變慢了。它不擋提交，因為機器忙的時候也可能變慢。
- 題庫 JSON 變更時，額外跑該檔的 schema 驗證（只驗變更的題庫檔）。
- Hook 總時長目標 < 30 秒；超過就縮小增量範圍，不加機器硬撐。
  量法：`bun run precommit <檔名…>` 不必真的提交，最後一行印出秒數與 CPU 秒數（電腦忙的時候看後者；排隊的時間另外寫）。
  只想知道會跑哪幾支：`bun run precommit --pick <檔名…>`。
  各種改動要幾秒、怎麼縮的，見 `docs/audit-structure.md`「提交檢查要多久」。
- 合併提交（2026-12-28 提出，**待主人確認，先不啟用**，要加 `PRECOMMIT_SKIP_PROVEN=1` 才會照做）：看的檔和對方一模一樣、
  對方提交時也通過了的測試，不重跑。衝突解過的檔、兩邊都改到的、對方查不到通過紀錄的，照跑（`scripts/passed.ts`）。
- 出版前的 `bun run doctor` 不跑全量：成品檢查每次都做，測試只跑改到的。
  細節見 `docs/audit-assets.md`「doctor」。
- 一個地區一個地區各查各的檢查，用 `scripts/scope.ts` 的 `touched(地區)` 只看這次受影響的；代號與標題重複、
  同地點同時幾條這類全書性質的，一律看全部。

### 增量測試判定方式

以 staged 檔案路徑對照模組邊界（見 `ARCHITECTURE.md` 目錄結構）：

| 變更路徑 | 跑的測試 |
|---|---|
| `src/engine/**` | 引擎 smoke（開局/答題流程）+ 相關 edge |
| `src/dragon/**` | 養成 smoke（餵食/進化/漫遊查詢）+ 需求值邊界 edge |
| `src/questions/**` | 該題庫檔 schema 驗證 + 載入 smoke |
| `src/save/**`、`dev-saves/**`、`server/src/db/**` | 存檔讀寫 smoke + fixtures 載入/遷移 edge |
| `src/ui/**` | 畫面 smoke（主要頁面能渲染） |
| `src/content/**` | 資料載入 smoke；跟地區走的只看受影響的地區 |
| `assets/**` | 圖有沒有登記 + 離它最近的測試 |
| `tests/kit/**`、`tests/page.ts` | 共用工具的 smoke + 直接用到它的測試 |
| 測試自己寫著引用到的檔 | 那一支測試，不必登記（內容、格式、存檔樣子這四個共用檔除外） |
| 共用型別/schema 變更 | 上述受影響模組全部（仍不跑無關模組） |
| `scripts/proof*`、`data/canon/**`、`data/proof/**` | 文字合約 smoke |
| 文件（`*.md`） | 不跑測試；登記過的設定集仍會比對原句 |

判定腳本放 `scripts/precommit-test.ts`，路徑對照表寫在腳本內，
新增模組時同步更新對照表（屬「先做後報」標記事項）。

### 多 Agent 遵守方式

- 每個 agent commit 前確認 hook 有跑且通過；PR 說明附增量測試結果
  （跑了哪些、通過與否），不附全量報告。
- **做事的人只跑自己新寫的那幾支測試，其餘交給提交檢查跑一次。** 不要先手動把
  相關的測試全跑一遍再提交：提交檢查會再跑同樣的東西，等於每次都跑兩遍。
  派工的人寫任務說明時也不要叫人這樣做。`bun run precommit <檔名…>` 是量時間用的，
  不是提交前要先跑一次的步驟。
- 不得為了「保險」私自加 CI、加 unit test 或跑全量——違反本原則，
  主人可要求移除。覺得增量範圍不足，先在 PR 標記建議，不自行擴大。
- 新增功能時同步補對應的 smoke/edge test（`*.smoke.ts` / `*.edge.ts`），沒有測試的新模組不進 PR。
  放在 `tests/`，並登記到 `scripts/precommit-test.ts` 的一條規則；美術夾的放在圖旁邊，不必登記。
- 寫測試時：
  - 不自己寫時限。單獨跑用 `bun run t ./tests/<檔名>`，和提交檢查一樣每項給 120 秒。
  - 不真的坐著等，也不拿真的時鐘比大小。用 `tests/kit/clock.ts` 自己撥，機器忙的時候才不會誤報。
  - 借用 `window`、`localStorage`、`console` 這些全域的東西，用 `tests/kit/borrow.ts`，用完一定還。
  - 上面三條，常見的寫法由 `tests/habits.smoke.ts` 自動擋；它看的是語法，不是每一種繞法都認得，照規矩寫還是自己的責任。
    舊的例外列在 `tests/habits.tsv`，只能變少。
  - 任務寫了「第幾天」，就在 `data/quest-days.tsv` 補一行，寫故事哪一頁、哪一句說是那一天。
    「下了九天、十一年前」這種多久的，故事裡有寫一樣久就不必補；沒有才補。
- Hook 壞掉或誤擋：先修 hook（屬不用問範圍），不要繞過；
  修不好就在 issue 回報並標記主人。

## 改故事的字（文字合約，2026-12-27 主人要求）

做法在 [`docs/text-contract.md`](docs/text-contract.md)。

1. 改完先跑 `bun run proof diff`，照清單把每一處看過，該改的一起改。
2. 提交被擋時，先看它列出的其他格子，不要只把登記改成新句子。
3. 讀完改過的那一節才 `bun run proof ok`。沒讀完就留著：待校閱不擋提交，只擋出版。
4. 會在第二個地方出現的數目、日期、「誰什麼時候知道」，登記到 `data/canon/`。

## Repo remote 備份與 dev 存檔（2026-12-24 主人定案）

細節見 `ARCHITECTURE.md`「Repo remote 備份與 dev 存檔」。
原則：**定義與範例進 repo，玩家資料不進 repo**——repo 是
程式/schema/內容的 remote 備份，正式存檔只在 host 端 DB。

- **進 repo**：DB schema（`server/src/db/schema.ts`）、
  migrations（只進不改）、seed 定義（假資料）、
  `dev-saves/` fixtures（新手/中期/全進化/訪客，虛構假資料，
  供本地開發載入）、題庫、美術、文件、`.env.example`。
- **絕不進 repo**：金鑰/token/`.env` 真值、正式存檔明文、
  正式 DB 檔與未去識別化備份、訪客碼明文與雜湊、識別
  token、主人與家人個資。不確定算不算，先問主人。
- **Dev 存檔維護**：存檔格式改版時同步更新 fixtures；
  不得從正式存檔複製內容進 fixtures；本地除錯需要真實
  狀態時，用去識別化匯出且不 commit。
- **正式備份**：每日排程匯出至 host 私人備份區（保留
  30 份日備份 + 月備份），遷移前加匯出一次；離開 host 的
  備份先去識別化（去暱稱、`guestCodeHash`、deviceId）。
  還原正式存檔屬不可逆操作，⛔ 先經主人核准。
- **誤 commit 禁忌內容**：立即停用相關金鑰/訪客碼並通知
  主人；改寫歷史移除屬 ⛔，主人核准後執行，不自行 force-push。

## Muse 執行環境限制（Codex 等外部 agent 必讀）

> 本專案最終 host 在 Muse 的 space 環境執行與顯示。以下為
> 2026-12-24 實測事實；開發前先讀完，**不要用 Muse 跑不了的
> 技術**，免得開發完無法執行或顯示。未驗證項目一律標記，
> 勿假設可用。

### 已驗證的技術棧（只能用這套）

- 前端：React 19 + TypeScript + Tailwind CSS 4
  （`client/src/App.tsx` 為入口）；後端：server actions
  （`server/src/actions.ts`）；每 space 獨立 SQLite 資料庫
  （Drizzle ORM）；Bun build。
- 顯示環境：手機 WebView 為主，觸控操作、橫滑導覽；
  尊重 `prefers-reduced-motion`。
- 資產大小上限：角色立繪 ≤300KB、場景圖 ≤500KB、
  交件時自己量，提交時沒有自動擋。首屏的程式、樣式與字型合計
  不可超過 `scripts/weight.ts` 的上限（現在 2200 KB），打包後由
  `bun run doctor` 檢查，超過不能出版。
- 身分：主人/訪客身分由 host 提供，訪客無主人權限；
  權限判斷一律在 server action 端做，不信任前端傳入的身分。

### 公開分享版的限制

- 公開版是主人版的**複本**：資料不回同步主人版，
  主人版更新後需手動 Sync updates 公開版才會跟上。
- 公開版**不能**呼叫 Muse agent task，也不能用網路搜尋；
  依賴這兩者的功能在公開版必須優雅降級（隱藏或顯示
  「主人版限定」），不可報錯或空白。
- **訪客回傳定案（2026-12-24 主人定案，方案 1+3 並存）**：
  ① Muse Network 連接分享原版 space（Use 權限）——存檔直接進
  主人 DB，朋友需 Muse 帳號；② 公開複本訪客產生一次性貢獻碼，
  主人在原版貼碼兌換友誼火花（原版 DB 記錄已兌換碼雜湊防重複、
  受每日封頂；簽章金鑰不得放公開版前端）。方案 2 外部同步 API
  暫不採用，屬未來選項，啟動前須主人核准（⛔ 外部服務），
  未核准前不得自行串接外部後端或把存檔送出 host。
- 排程靠 cron 觸發 space 的 refresh action（如幼龍每
  30 分鐘 tick）；沒有常駐 process 幫你跑背景工作。

### Repo → space 搬運（2026-12-24 實測通過）

- 方向固定為 **repo → space**：space 現行程式碼無法匯出，repo 的 `main` 是
  正式版來源，由 Muse 裝回 space。Muse 新寫的接線程式先推進 `src/host/`，再裝進 space。
- 圖片等二進位檔必須以**原始位元組**進 repo，不可存成 base64 文字；每個上線
  資產在 `assets/MANIFEST.md` 登記位元組數與 SHA-256，Muse 裝入後核對。
- 資產放 space 的 `client/src/assets/`，以 `import` 引用；可一次批量複製。
- `.ts`/`.tsx` 可批量複製進目錄，但 import 路徑與接線須逐檔檢視，不可整包覆蓋。
  因此程式要集中在獨立目錄、只用相對路徑，並只留少數接線點。

### 跨 space 通訊

- 頁面互跳用相對路徑 `../<slug>/`；跨 space 呼叫 action
  用 `/spaces/v2/<slug>/actions`。不要寫死絕對網域或
  localhost，公開版與主人版路徑環境不同。

### 做不到的事（不要設計進去）

- **無 Docker**，不能自架長駐 server、不能自訂 port 對外
  提供服務；daemon 只能做成排程觸發的單次 tick
  （狀態存 DB，tick 之間不保留 process 記憶體）。
- 不能裝系統套件、不能寫 space 目錄外的持久檔案；
  持久資料一律進 SQLite。
- 刪除 space 不可逆（屬 ⛔ 一定要問主人）。

### 未驗證項目（開發前先向 Muse 確認，勿假設可用）

- WebSocket / 即時推播是否支援
- 檔案上傳的大小與格式上限
- 每 space DB 容量上限與備份還原方式
- server action 單次執行時間上限
- 公開版 server action 的可達範圍（訪客寫入存檔是否全通）

### 給 Codex 等外部 agent 的準則

1. 只用上述技術棧（React 19 + TS + Tailwind 4 + server
   actions + SQLite/Drizzle + Bun），另加 Phaser 4（2026-12-24 主人核准，
   只用於地圖走動與戰鬥演出）；不再引入其他框架或 runtime。
2. 不用原生模組（native addon）與需要編譯的套件；
   選套件先確認純 JS/TS、Bun 可跑。
3. 不用外部 CDN 的執行期依賴（字型、圖庫、JS 函式庫
   一律打包進產物或自製），公開版離線/CDN 被擋時不能壞。
4. 所有獎勵結算（金幣/XP/掉落/友誼火花）走 server
   action 計算後寫 DB，前端只送事件、不申報金額。
5. 新功能先對照本章：需要長駐 process、WebSocket、
   外部 API 金鑰、檔案上傳者，先在 PR 標記並向 Muse
   確認環境支援，再動工。

## 參考他人作品的授權原則

- 可以參考：玩法機制、教材編排結構、UI 流程、公開的程式技巧。
- 不直接複製：題目原文、美術圖檔、音樂、角色設定、整段程式碼。
  要用就改寫成自己的版本（題目換情境與數字、美術自製或用授權素材）。
- 引用開源程式碼：遵守其授權（MIT/Apache 保留版權聲明；GPL 類先問主人）。
- 教材內容對齊課綱是事實性資訊，可自由使用；出版社課本的題目與插圖不可複製。
- 授權判斷有疑慮：不要逐案問主人，先標記在 PR 說明與
  `docs/license-notes.md`，用「不用該素材也能運作」的方式實作，
  主人有空再裁決。

## 品質底線

- 題目正確性優先：每題附答案與解析，數學/自然題需可驗算；
  不確定正確性的題目不進正式題庫，先放 `draft` 狀態。
- 兒童友善：無暴力血腥、無課金誘導、無外部連結跳轉（除主人核准者）、
  不收集兒童個資。
- 效能：手機瀏覽器順暢，首屏載入克制，圖片壓縮後再進 repo。
