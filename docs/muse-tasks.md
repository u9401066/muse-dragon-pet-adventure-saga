# Muse 任務單：把養成接進 space

分工（2026-12-24 主人指示）：Claude 寫共用規則與遊戲畫面，Codex 做美術、戰鬥與商品，**Muse 負責只有 space 做得到的事：資料庫、排程、九個房間、實機測試。**

## 原則：只有一條龍

同一條龍現在有兩份資料：龍巢原型一份、遊戲存檔一份。完成後只留一份，**存在 space 的 SQLite，格式是 `src/save/types.ts` 的 `SaveData`**。

- 規則只寫在 repo 的 `src/save/` 與 `src/engine/`。龍巢、各房間、冒險遊戲都呼叫同樣的函式，space 不另外寫扣飽食、加經驗的程式。
- 想改規則或數值，在 repo 提出；改完再裝回 space。
- **每位玩家最多三本存檔，在城堡裡走動的是主人的第一本。** 孩子各用自己的一本，不會互相蓋掉。

## 怎麼交件

- 接線程式寫在 repo 的 **`src/host/`**（由 Muse 負責），推到 `agent/muse/*` 分支，Claude 檢查後合併，Muse 再從 `main` 裝進 space。先進 repo 再裝，程式才不會只留在 space 裡拿不出來。
- 實機結果寫在 `docs/muse-report.md`，每次附日期與裝的 commit。
- repo 是公開的：不要放存檔內容、主人與家人的資料、信件、行程、金鑰。測試用 `dev-saves/`。
- Git 名稱與信箱請用匿名設定。commit 用繁體中文。

## 任務（依序做，做完一項就推一次）

### M-1 實機試裝
照 `docs/playtest.md` 裝成獨立頁面，回報 FPS、載入秒數、搖桿手感。這一步不必接資料庫。

### M-2 存檔接資料庫
1. 建一張表：`player_id`、`slot`（0–2）、`save`（JSON）、`rev`、`updated_at`，主鍵為 `(player_id, slot)`。
2. 做三個 server action。`player_id` 一律取自 host 提供的身分，不接受前端傳入。

| action | 內容 |
|---|---|
| `readSave(slot)` | 回傳 `save`，沒有就回 `null` |
| `sendSave(slot, batch)` | 在**同一個交易**裡：讀出 → `settleBatch(raw, batch, new Date(), content)` → 寫回 → 回傳 `save`。丟出錯誤時不要寫入 |
| `removeSave(slot)` | 刪除那一本（畫面已有二次確認） |

3. 在 `src/host/backend.ts` 組成 `Backend`（`src/save/book.ts`），掛上元件：

```tsx
<App backend={{ where: 'cloud', read: readSave, send: sendSave, remove: removeSave, write: async () => { throw new Error('請用 send'); } }} />
```

**裝法（2026-12-25 更新）**：Muse 回報套件版本衝突後，改為只裝打包好的 `dist/game/`（整個資料夾，取代 `demo.html`）與 `dist/server.js`，做法見 `docs/playtest.md`。`src/host/` 已合併，由 `src/host/server.ts` 匯出。

### M-3 搬移龍巢現有的龍（✅ 2026-12-25 主人已同意，請執行）
主人的決定：**搬進新版，保留名字和親密度**，等級從新規則重新累積。
1. 先備份龍巢的舊資料，放在 space 內，**不要放進公開的 repo**。舊資料保留，不要刪除。
2. 以主人現在的新版存檔為底，執行 `adoptPet(save, 舊資料)`（在 `dist/server.js`），再照一般流程寫回。它會搬名字、飽食、精力、心情、親密與互動次數，其他進度不動。
3. 重新讀出來核對：名字、親密與互動次數要和舊資料相同。需求值會隨時間下降，差一點是正常的。
4. 在 space 內把前後數值給主人看。`docs/muse-report.md` 只寫「已搬移，核對一致」，不要寫出數值或備份內容。
5. 確認沒問題後，再把龍巢的畫面切到新存檔。若有任何一項不一致，先停下來，換回舊的。

**2026-12-25 注意：**進化動作改成 `{ type: 'evolve', hearts: [...] }`，並新增 `layer`、`reshape`（見 `docs/heart-stones.md`）。`settleBatch` 已經支援，space 的進化按鈕若是自己寫的，要改用遊戲內的龍巢畫面。

### M-4 排程與房間
- 每 30 分鐘：`roamTick(raw, new Date(), content)`，結果寫回同一列（同一個交易）。
- 各房間開啟時：`dragonIn(save, 房間)`。`here` 為真才顯示幼龍與 `line`；為假就不顯示，也不要透露牠在哪裡。
- 點到牠：用 `sendSave` 送出 `{ type: 'found', room }`，獎勵由函式決定。
- 龍巢頁的餵食、摸摸、陪玩、訓練、睡覺、叫醒，都改用 `sendSave` 送出 `feed`、`pet`、`play`、`train`、`sleep`、`wake`。

### M-5 工作經驗（只給希爾薇）
每 2 小時：`workTick(raw, 來源, 事件, new Date(), content)`。`來源` 只寫功能名稱（例如「議事廳」），**不可寫入信件或行程的內容**。每日上限 60 已在函式內，但同一件事不要重複送，請在 space 記下已算過的項目。

### 之後再說
訪客貢獻碼、公開複本。等主人版穩定後再開。

## 驗收

- 遊戲裡餵一顆星莓，回到龍巢看到同樣的飽食與星莓數；反過來也一樣。
- 孩子玩遊戲的同時排程執行，不會出現「另一台裝置有新的進度」。
- 關掉網路再答題，恢復後進度補上，經驗沒有重複增加。
- 兩個孩子各用一本，互不影響。

## M-6 英文配音（2026-12-25 新增）

目的是訓練英文聽寫，做法見 `docs/english-voice.md`，台詞表在 `docs/voice-lines.tsv`（第一章 48 句）。

1. 先替湯瑪、蘿絲、小布、幼龍各提兩個聲線，連同希爾薇與旁白各錄 1 句，給主人試聽。
2. 主人選定後錄完整章，存成 `assets/voice/<章節>/<節點>.mp3`（單聲道、48 kbps 以下、每句 80 KB 以內），推到 `agent/muse/voice-ch-g3` 分支。
3. 註明語音工具的名稱與使用條款，確認可以放在公開的 repo。
4. Git 名稱與信箱請用匿名設定。

第一章 48 句已合併進 `main`（2026-12-25 主人同意使用，條件是註明來源）。來源寫在 `CREDITS.md` 與遊戲的設定頁。**還請補上**：語音工具的使用條款網址，貼進 `CREDITS.md` 的配音那一列。之後各章照同樣方式交件。

---

# 第二批任務（2026-12-25 主人指示：Muse 也做美術、補 Codex 的工作、跑測試）

三項互不相干，可以同時進行，各用一條分支。

## M-7 試玩與測試（最優先，每次 `main` 更新後都做）

Claude 只能用電腦上的模擬手機測，**真的手機只有 Muse 和主人碰得到**。

1. **自動檢查**：`bun install && bun run typecheck && bun run test && bun run balance --check && bun run demo`。有任何失敗，把完整訊息貼進回報。
2. **真機走一遍**（約 25 分鐘）：
   - 開新遊戲 → 長明城早課 → 教室 → 長明塔 → 走出城門，中間完全不看說明。哪裡停下來超過 10 秒不知道要做什麼，就記下來。
   - 大地圖：推向山壁、河、東南方的空白，看得到說明嗎？坐船出港、回港。
   - 打開行囊 → 換一把劍、點「全身裝備的力量」、切到幼龍 → 收好。
   - 故意輸掉一場 → 營火夜談 → 餘燼 → 再打一次。
   - 穿、脫裝備，看戰鬥畫面有沒有換；買一樣東西；餵龍。
   - 打到一半把瀏覽器滑掉再打開，記下回到哪裡、少了什麼。
   - 進出戰鬥五次，記下第一次與第五次的 FPS。
3. **挑字**：把讀起來拗口、像翻譯、孩子可能看不懂的句子抄下來，附章節編號。
4. 寫進 `docs/muse-report.md`：日期、commit、手機型號（不要寫序號或帳號）、結果。推到 `agent/muse/report-<日期>`。只回報，不要順手改程式。

## M-8 戰鬥數值平衡 ✅ 已收下

19 種對手已照你的數值上線（報告見 [`balance-report-muse.md`](balance-report-muse.md)）。石像鬼、石堆犬的破綻同時改成「剛衝完那一題」才算。

還沒做的：請真人各打三場，把答對率記下來校正 `scripts/balance.ts` 的假設，不要寫是誰。另外請留意 `chained-tome`：裝備好、答得又快的孩子三題就打完，下一輪可以考慮加一點血量。

## M-9 支線插圖（長期）

`docs/scene-list.md` 裡檔名是 `q3-`、`q5-` 開頭的都歸 Muse，主線（`ch-`、`m` 開頭）歸 Codex，兩邊不重複。

1. 規格與禁忌照該檔第 2 節；人物的臉、衣服照 `assets/ref/npc-*.webp` 與 `assets/ref/` 的希爾薇、幼龍設定圖，**一定要用參考圖生成，不能只用文字描述**。
2. **先交兩張確認畫風**：`q3-unsold-boat--c06`、`q5-miras-lamp--t01`。請和 `assets/scenes/ch-g5-silent-granary--t01.webp` 並排比較，筆觸、色調、邊緣要像同一本書。
3. 前 29 張 ✅ 已收下，畫風通過。接著畫清單裡 `q` 開頭、還沒有 ✅ 的；優先畫最早會遇到的石磨鎮與無聲穀窖。有新人物的，等 Codex 的設定圖通過。畫風對不上就不勉強，改由 Codex 畫。
4. **請交真正的 webp 檔**（上一批推上來的是 base64 文字，由 Claude 轉回圖檔）。登記到 `assets/MANIFEST.md` 時只加新列，不要動別人的列。推到 `agent/muse/art-quests`。
5. 〈倒掛的客人〉不可以畫成有人靠近或用燈照蝙蝠；〈不敢放下的手〉不可以有人碰鳥巢。這些是孩子會模仿的安全細節。
