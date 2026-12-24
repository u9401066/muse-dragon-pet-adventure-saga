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

### M-3 搬移龍巢現有的龍
先備份龍巢資料，再用 `adoptPet(save, 舊資料)` 建立主人的第一本存檔。會保留名字、飽食、精力、心情、親密與互動次數；**等級從新規則重新累積**，因為舊的經驗算法不同。執行前先把搬移前後的數值列給主人看，主人同意後才切換；舊資料保留，不要刪除。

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
