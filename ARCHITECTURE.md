# 小龍 RPG — 技術架構

## 總覽

**全棧 TypeScript**（2026-12-24 主人定案）：前端、後端、daemon、
腳本、測試全部 TS，不用 Python。與城堡 space 群同一技術棧
（React 19 + TypeScript + Tailwind CSS，Bun runtime），
可獨立部署成公開連結給朋友玩，也可嵌入龍巢 space。
**存檔以 host 端資料庫為準**（2026-12-24 主人定案）：遊戲由
Muse space server host，主人與訪客的存檔都存 server 端
SQLite（Drizzle ORM），同步 API 以 DB 為唯一真相。
瀏覽器 localStorage 只作離線快取與訪客識別 token 存放，
不是存檔本體。
**目前還不是這樣**（2026-12-27 查證）：主要版本是 GitHub Pages 的網站版，
沒有伺服器，進度只存在玩家瀏覽器的 localStorage；清掉網站資料，進度
會一起不見。補救是自己存成檔案，見 `docs/save-vault.md`。訪客存檔碼還沒做。
前後端共用 Zod schema 與型別，DB schema 見「遊戲架構 DB」。

## 目錄結構與模組（2026-12-25 依現況更新）

```
src/
├── engine/     # 規則：戰鬥、限時、裝備、氣息、成長、任務、地圖、出題。純函式，不碰畫面與瀏覽器
├── content/    # 內容 JSON（劇本、支線、地圖、物品、對手、書庫）與 Zod schema
├── save/       # 存檔型別、升級、動作結算（actions）、寫入與衝突（book）、伺服器驗證（server）
├── ui/         # React 介面；content.ts 把內容接給畫面，packs.ts 走到哪下載哪
│   ├── world/  # Phaser 場景：大地圖、城鎮、戰鬥。只有這裡能用 Phaser
│   └── road/   # 長路：普通 canvas 繪圖，不用 Phaser。走法在 walk.ts（純函式）、畫面在 paint.ts
└── host/       # 接進 Muse space 的部分（Muse 維護）
assets/         # 美術與 Codex 交付的介面零件；登記在 MANIFEST.md
data/           # 題庫、課綱對照
scripts/        # 打包、檢查、統計、自動試玩
tests/          # 規則與內容測試
```

**依賴方向：** `content` ← `engine` ← `save` ← `ui` ← `host`。右邊可以用左邊，左邊不可以用右邊。

- 例外只有 `save/types.ts`：存檔的型別與欄位名稱，`engine` 可以讀。
- 執行期不可循環引用。
- `engine`、`save` 不碰 `window`、`document`、`localStorage`；時間由呼叫端傳入。
- `assets/` 的新資料夾只放圖和 `sheet.ts`，不再加新的程式夾；遊戲不引用 `assets/ref/`。現況與搬家步驟見 [`docs/audit-structure.md`](docs/audit-structure.md)。
- 上面幾條由 `tests/architecture.smoke.ts` 檢查，違反就擋提交。
- `bun run modules` 列出哪些程式會進遊戲、哪些沒人用；後面加檔案路徑，可以看它被誰用到。
- `bun run kit` 從管理職責找入口、驗收和待查項目。分包、編隊及地景的分工見 [開發清冊](docs/developer-kit.md)。

**一個動作怎麼走：** 畫面送出 `GameAction` → `save/actions.ts` 結算出新存檔（拒絕會附理由）→ `Book` 排隊寫入。Muse space 用同一份 `actions.ts` 在伺服器重算，所以畫面不能自己加銅幣。

**長路與路邊故事：** 故事檔在 `content/roads/`，格式是 `roadTaleSchema`；路線、霧、比例尺與地形沿用 Codex 的 `assets/maps/expedition/`。位置代號是 `road/<大區>`，存在 `progress.roads`；故事進度和支線一樣存在 `progress.story`。細節見 [`docs/long-roads.md`](docs/long-roads.md)。

**主畫面的分工：** `App.tsx` 只管封面和最外層，翻開書以後的畫面在 `Inside.tsx`（另外一包，見 `docs/packs.md`），`usePlay.ts` 把下面幾塊接起來，畫面用 `play.trip`、`play.story` 這樣拿自己要的那一塊。

| 責任 | 規則與狀態 | 畫面 |
|---|---|---|
| 存檔與書架、封面 | `useShelf.ts`、`cover.ts` | `Title.tsx` |
| 走在哪裡、腳邊有什麼 | `useWalk.ts` | `Hud.tsx`（上方）、`Nearby.tsx`（行動按鈕） |
| 進出地區、帶路、記位置 | `useTravel.ts` | |
| 故事讀到哪裡、接著讀、翻到下一卷 | `useStory.ts` | `Telling.tsx` |
| 戰鬥前後（開戰前存檔、用品） | `useBattle.ts` | `Fights.tsx` |
| 戰鬥本身（抽題、回合、沙漏、出招） | `battle/useBout.ts` 接起各塊 | `BattlePanel.tsx`、`battle/*.tsx`，對照表在 `docs/battle.md` |
| 面板與分頁 | `pages.ts`、`panels.ts` | `Panels.tsx` |
| 提示與等待 | `useNotice.ts` | `Sheets.tsx`（短紙條） |
| 手機返回與 Esc 退一層 | `back.ts` | 各畫面的關閉鈕寫 `data-back`，見 `docs/leave.md` |
| 配樂、旅伴在地圖上的樣子 | `useAmbience.ts` | |

「現在該做什麼」在 `aims.ts`（只從存檔推算，不碰畫面）。面板種類、一場戰鬥的來歷與收尾（`nextOf` 去哪裡、`billOf` 記什麼）在 `flow.ts`，由 `tests/battle-flow.smoke.ts` 守住。新增面板時先改 `flow.ts` 的 `Overlay`。

> 本文件後面較早的段落是開工前的規劃，路徑與這裡不同時，以這裡和程式碼為準。

## 遊戲架構 DB（host 端，SQLite + Drizzle）

存檔真相在 host（Muse space server）的 SQLite，Drizzle 定義
schema 與遷移（`server/src/db/schema.ts`，遷移檔進 repo）。
主人、訪客同一套表，以 `players.role` 區分；訪客免註冊，
首次進入即在 DB 建 player 列，識別 token 存 localStorage、
跨裝置憑訪客碼找回（DB 只存訪客碼雜湊）。

```ts
// Drizzle schema 骨架（欄位名定版，型別細節實作時補）
players      { id, role: 'owner'|'guest', nickname, grade,
               guestCodeHash /* 訪客碼雜湊，唯一索引，可 null */,
               createdAt, lastSeenAt }
dragons      { id, playerId FK, name, stage, look, breathsJson,
               needsJson /* hunger/energy/mood/bond */, xp,
               location, locationSince, sleeping, lastTick,
               lastAction, actionCount }
saves        { id, playerId FK 唯一, version, rev /* 同步裁決 */,
               dataJson /* SaveData 全量快照 */, updatedAt, deviceId }
mastery      { playerId FK, subject, answered, correct, mastery,
               unitsDoneJson, wrongBookJson, PK(playerId, subject) }
quests       { playerId FK, questId, state, progress, updatedAt,
               PK(playerId, questId) }
inventory    { playerId FK, itemId, count, PK(playerId, itemId) }
equipment    { playerId FK, slot, itemId, PK(playerId, slot) }
achievements { playerId FK, achievementId, unlockedAt,
               PK(playerId, achievementId) }
contributions{ id, fromPlayerId FK, toPlayerId FK /* 主人 */,
               action, sparks, idempotencyKey 唯一, createdAt }
battle_log   { id, playerId FK, enemyId, subject, result,
               rewardsJson, createdAt }
leaderboard  { playerId FK 唯一, nickname, sparksTotal, updatedAt }
               /* 由 contributions 聚合維護，公開與否主人設定 */
```

設計原則：

- **DB 為準、rev 裁決**：`saves.rev` 單調遞增，寫入帶 `baseRev`，
  與 DB 不符回衝突（規格見 SPEC §2.17），不自動合併；
  裝置時鐘不作裁決依據。
- **正規化 + 快照並存**：需查詢/聚合/防刷的資料拆表
  （mastery、contributions、battle_log、leaderboard），
  其餘遊戲狀態存 `saves.dataJson` 全量快照，讀寫快、遷移簡單；
  拆表資料與快照在同一 transaction 寫入，避免不一致。
- **獎勵伺服器結算**：銅幣/XP/掉落/友誼火花一律 server 依
  掉落表與封頂計算後寫 DB，前端只送事件不申報金額；
  contributions 以 `idempotencyKey` 唯一索引防重送灌水。
- **訪客隔離**：所有查詢以 playerId 為界；訪客只能讀寫自己
  的列與對主人的 contributions，主人私人資料不在遊戲 DB 內。
- **localStorage 定位**：僅存訪客識別 token、離線快取的
  最後一份存檔與待送事件佇列；連線後以 DB 版為準覆蓋快取。
- 備份：見下節「Repo remote 備份與 dev 存檔」；schema 變更附
  Drizzle 遷移與 smoke test，舊存檔不得遺失。

## Repo remote 備份與 dev 存檔（2026-12-24 主人定案）

GitHub repo（`u9401066/muse-dragon-pet-adventure-saga`）是
程式與資料定義的 remote 備份；host 端 SQLite 是正式存檔的
真相。兩者分工：**定義與範例進 repo，玩家資料不進 repo**。

### 1. DB schema / migrations / seed 進 repo 版控

- `server/src/db/schema.ts`（Drizzle schema）、`migrations/`
  （每次 schema 變更一支遷移檔，編號遞增、只進不改）、
  `seed.ts`（初始資料：題庫索引、道具/裝備/任務定義、
  掉落表、主人 player 列骨架）全部進 repo。
- 新環境（新 space、其他 agent 本地）以
  `bun install` → 跑 migrations → 跑 seed 即可重建空遊戲 DB；
  seed 只放定義與假資料，不放任何真實玩家列。
- schema 變更屬 AGENTS.md「先做後報」：PR 標記遷移方式與
  相容性；遷移須可對既有正式存檔執行，舊存檔不得遺失，
  並附存檔遷移 smoke/edge test。

### 2. Dev 存檔 fixtures（`dev-saves/`）

供各 agent 本地開發與測試直接載入，不必從零玩起：

| 檔案 | 內容 |
|---|---|
| `dev-saves/newbie.json` | 新手：龍蛋/幼龍、零進度、教學任務未完成 |
| `dev-saves/midgame.json` | 中期：少年龍、數區解鎖、裝備/道具齊全、任務進行中 |
| `dev-saves/full-evolution.json` | 全進化：古龍三分支各一份（`flame/star/guardian`）或單檔含三分支快照，成就近全滿 |
| `dev-saves/guest.json` | 訪客：guest player + 自己的龍 + contributions 範例列 |
| `dev-saves/legacy/<版本>.json` | 出版過的版本各寫一份，確認舊存檔讀得進來（`bun run legacy-save <提交>`，見 `docs/save-vault.md`） |

- 格式 = `saves.dataJson` 的 SaveData 快照 + 拆表範例列
  （mastery/quests/inventory 等），附 `dev-saves/README.md`
  說明載入方式（seed 參數或 `scripts/load-dev-save.ts <name>`）。
- 內容全為虛構假資料（暱稱「測試冒險者」等），不得從正式
  存檔複製；存檔格式改版時同步更新 fixtures 與遷移測試。
- pre-commit 增量：`dev-saves/**` 或存檔 schema 變更時，
  跑 fixtures 載入 smoke + 遷移 edge test。

### 3. 正式存檔定期匯出備份

- **頻率**：每日排程匯出一次（host 端 cron action），
  另在 schema 遷移前手動匯出一次；保留最近 30 份日備份
  + 每月一份月備份。
- **形式**：SQLite 全量匯出（或逐表 JSON dump）存 host 端
  私人備份區（space 私有檔案/主人工作區），**不進公開 repo**；
  檔名含日期與 schema 版本，附 checksum。
- **去識別化**：若備份需離開 host（例如另存他處或除錯分享），
  先去識別化——移除/雜湊暱稱、移除 `guestCodeHash` 與
  deviceId、只保留遊戲狀態統計；訪客碼雜湊永遠不進 repo、
  不進去識別化備份。
- **還原流程**：停寫（維護模式）→ 選定備份檔驗 checksum →
  以對應 schema 版本建新 DB → 跑後續 migrations 至現行版 →
  smoke test（主人/訪客存檔可讀、龍狀態正常）→ 切換上線；
  還原屬不可逆操作，執行前先經主人核准（AGENTS.md ⛔）。

### 4. 進 repo / 絕不進 repo

| ✅ 進 repo | ⛔ 絕不進 repo |
|---|---|
| 程式碼、文件、題庫、美術素材 | 金鑰、token、`.env` 真值 |
| DB schema、migrations、seed 定義 | 正式存檔明文（主人/訪客真實進度） |
| dev-saves fixtures（虛構假資料） | 訪客碼明文與雜湊、識別 token |
| `.env.example`（無真值）、去識別化統計 | 個資：姓名、照片、信件、行程、帳號 |
| 測試與 pre-commit 腳本 | 正式 DB 檔、未去識別化的備份檔 |

誤 commit 上表右欄內容：立即停用相關金鑰/訪客碼、通知主人，
並以改寫歷史方式移除（改寫歷史屬 ⛔，主人核准後執行）。

前端仍以單一存檔物件操作（API 回傳組裝好的 SaveData），
含版本號以便遷移：

```jsonc
{
  "version": 1,
  "player": { "name": "冒險者", "grade": 3, "level": 5, "xp": 1240, "coins": 320 },
  "dragon": {
    "name": "小龍",
    "stage": "hatchling",          // egg | hatchling | juvenile | young | adult | ancient
    "look": "silver",              // 外觀 id，見 src/engine/breath.ts
    "breaths": [],                 // 已喚起的氣息
    "needs": { "hunger": 73, "energy": 40, "mood": 94, "bond": 13 },
    "xp": 860,
    "location": "mo-fa-ta",        // 目前漫遊的城堡房間 slug
    "lastTick": "2026-12-24T20:45:00+08:00"
  },
  "progress": {
    "subjects": { "math": { "answered": 120, "correct": 98 },
                  "chinese": { "answered": 60, "correct": 51 } },
    "questsDone": ["q001", "q002"],
    "mapUnlocked": ["village", "forest"]
  },
  "inventory": [{ "item": "apple", "count": 3 }],
  "settings": { "sound": true, "reducedMotion": false }
}
```

- 需求值衰減與行為亂數由 daemon/排程 tick 推進（80% 需求加權、
  20% 亂數搞怪），之後可換 CPU 小模型做反射台詞，行為引擎介面不變。

### 小龍 Daemon（TypeScript 版）

原 Python 原型（`~/workspace/pet-bot/pet.py`）依全棧 TS 原則大改，
行為規格不變、語言與整合方式換掉：

- **位置**：`daemon/`，Bun 直接跑 TS，不需編譯步驟；
  入口 `daemon/pet.ts`，行為表 `daemon/behaviors.ts`，
  狀態型別與存檔 schema 共用 `src/save/` 的 Zod 定義。
- **職責**：每 30 分鐘 tick——需求值衰減、亂數加權選行為、
  決定漫遊房間、寫回狀態（龍巢資料庫或狀態檔）、寫 log。
- **介面**：CLI 子命令 `status | tick | feed | play | name | daemon`，
  與 Python 版相同，方便主人與其他 agent 手動操作；
  程式內部以函數呼叫（`tick(state)`、`reflex(state)`）供遊戲本體共用。
- **執行方式**：城堡環境用排程（cron）觸發單次 tick 為主，
  長駐 daemon 模式保留給獨立部署；兩者共用同一 tick 邏輯，
  避免長駐 process 與排程重複推進。
- **反射層**：先用台詞池；接 CPU 小模型時只換 `reflex()` 實作，
  行為引擎與狀態格式不動。
- 工作進度 XP：email 處理、議事廳決議、任務完成等事件由城堡各房
  摘要 action 換算後寫入 `dragon.xp`，龍跟著主人工作進度成長。
- 存檔遷移：`version` 遞增時寫遷移函數，舊存檔不得遺失。

## 題庫格式

每學科一年級一檔 JSON，題目自寫或改寫（見 AGENTS.md 授權原則）：

```jsonc
{
  "subject": "math",        // chinese | math | english | science | social | art
  "grade": 3,
  "unit": "分數的加減",
  "questions": [
    {
      "id": "math-g3-frac-001",
      "type": "choice",     // choice | fill | match | order
      "prompt": "小龍有 3/8 塊蛋糕，又得到 2/8 塊，現在共有多少塊？",
      "choices": ["5/8", "5/16", "6/8", "1/8"],
      "answer": 0,
      "explanation": "分母相同，分子相加：3+2=5，所以是 5/8。",
      "difficulty": 1,      // 1–3
      "status": "published" // draft | published
    }
  ]
}
```

- 每題必附 `explanation`；`draft` 題不進正式遊戲。
- 答題即戰鬥：答對造成傷害/獲得獎勵，答錯顯示解析並給提示，
  不懲罰性扣血到挫折（兒童友善）。
- 題庫以 JSON schema 驗證（pre-commit 只驗本次變更的題庫檔），
  格式錯誤擋 commit。

## 遊戲畫面模組與動畫資產管線

戰鬥時 space/app 切換為全屏遊戲畫面，希爾薇與小龍雙人出戰
（設計見 GAME-DESIGN §1.3、規格見 SPEC §2.8）。

- **模組**：`src/battle/`——`BattleScreen`（全屏覆蓋、HUD、題目區）、
  `stage/`（場景背景、站位佈局、視差與光塵粒子）、
  `actors/`（希爾薇/小龍/失名者的動畫狀態機：idle/attack/block/hurt/
  breath/combo/victory）、`effects/`（Canvas 粒子：龍息、連攜、火花）。
  戰鬥邏輯在 `src/engine/`（答題判定、傷害、火花能量、盾冷卻），
  演出只訂閱事件（`onAnswerCorrect`、`onBreath`…），可跳過不影響結算。
- **動畫作法**：AI 生成立繪/關鍵幀（webp）+ CSS transform 搖曳與
  Canvas 粒子為主；Boss 登場/進化才用短影片 loop（webm ≤1.5MB）。
  不用逐格手繪。介面與文本用 React + Tailwind；地圖走動與戰鬥演出用 Phaser 4
  （2026-12-24 主人核准），規則一律放 `src/engine/`，不寫進 Phaser 場景。
- **資產管線**：固定風格 prompt（角色錨點見
  `~/workspace/sylvie-art-style-prompt.md`，只換動作/場景句）→ AI 生成
  → 一致性檢視（希爾薇銀甲緋紅披風、小龍配色不漂移）→ 去背裁切
  → 壓縮 webp（立繪 ≤300KB、場景 ≤500KB）→ `assets/` 依
  `<角色>_<動作>_<階段/分支>` 命名 → 登記 `assets/MANIFEST.md`
  （用途、prompt 摘要、尺寸）。資產變更走一般 PR，pre-commit 只驗
  變更資產的檔案大小上限。
- **載入策略**：進學科區時預載該區場景/敵人資產；戰鬥首屏 ≤2MB，
  其餘 lazy load；資產未到先以佔位圖開戰。`prefers-reduced-motion`
  與低階裝置自動降級為靜態圖。

## 與城堡 Space / 龍巢整合

- **龍巢 space**（`long-chao`）是小龍的主場：需求值、進化樹、小遊戲入口。
- **漫遊**：龍每 30 分鐘依亂數+需求換一間房，位置存龍巢資料庫，
  公開 action `getDragonLocation` 供七間房查詢；龍在該房才顯示動畫，
  不在不揭曉，主人自己找，找到給獎勵。
- **跨房狀態**：`getDragonSummary` 供綜合空間顯示小龍狀態卡。
- **導覽**：八間房導覽列互跳（相對路徑 `../<slug>/`）。
- 本 repo 的遊戲本體可作為龍巢內的嵌入模組，或獨立部署；
  獨立部署時透過上述 action 與城堡同步龍的狀態（唯讀為主，
  寫入走主人核准的管道）。

## 朋友幫養（訪客模式）

- 主人發布公開連結後，FB 朋友以**訪客模式**進入：
  可餵食、陪玩、玩小遊戲，操作記錄在案（誰、何時、做了什麼），
  效果寫入小龍狀態（心情/飽食/XP 小額加成）。
- 訪客**不能**：改龍的名字與設定、刪除資料、看主人的私人內容
  （email、FB 動態、Network 現況等一律不在訪客可見範圍）。
- 訪客等同玩完整遊戲，有自己的龍與進度，存 host 端 DB
  （`players.role='guest'`），不需註冊、不收集個資；
  localStorage 只存識別 token 與離線快取，跨裝置憑訪客碼
  （DB 存雜湊）找回，同步衝突以 `saves.rev` 裁決（SPEC §2.17）。
- 幫養貢獻寫 `contributions` 表換算友誼火花，伺服器封頂。
- 公開連結發布與收回由主人決定（見 AGENTS.md 授權分級）；
  公開版與主人版共用同一 host DB，訪客列與主人列隔離，
  不需另行同步。

## 內容管線（劇本 / 題庫 / 任務共用 content 模組）

劇情劇本（電子小說，SPEC §2.21）、題庫、任務/NPC/地標/道具
等所有「內容」走同一條管線：**資料檔進 repo、Zod schema 定版、
pre-commit 增量驗證、程式只讀不寫死文本**。內容供貨與程式
開發可由不同 agent 並行，互不阻塞。

### 目錄與格式

```
src/content/
├── schema/          # 共用 Zod schema（單一真相，前後端共用型別）
│   ├── question.ts  # 題目（對齊 data/question-schema.json）
│   ├── story.ts     # 劇本章節/節點/效果（SPEC §2.21）
│   ├── quest.ts     # 任務（WORLD §7 模板）
│   └── world.ts     # NPC/地標/敵人/道具/裝備/成就
├── questions/       # <subject>-grade<N>.json（一學科一年級一檔）
├── story/           # <chapterId>.json（一章一檔）
├── quests.json  npcs.json  landmarks.json  enemies.json
├── items.json   equipment.json  achievements.json  decorations.json
└── index.ts         # 載入器：lazy load、快取、draft 過濾
```

- 格式一律 JSON 定版（YAML 僅寫作草稿，轉 JSON 才進 repo）；
  每檔含 `version`，schema 變更附遷移說明（先做後報標記）。
- 狀態欄位共用慣例：`status: draft|published`，draft 不進
  正式遊戲（題目、章節、任務皆然），供寫作中內容先進 repo 協作。
- 參照完整性：劇本節點指向、任務前置、地標題目參照、NPC
  對話樹參照，皆以 id 連結，驗證腳本檢查斷鏈。

### 驗證（pre-commit 增量）

- `scripts/validate-content.ts`：只驗 staged 的 content 檔——
  Zod schema、id 唯一、參照不斷鏈、劇本路徑可達 ending、
  題目答案索引合法、資產路徑存在且大小合規（立繪 ≤300KB、
  場景/背景 ≤500KB）。
- 併入 pre-commit 增量判定（AGENTS.md 對照表 `src/content/**`
  列）：內容變更跑該檔驗證 + 載入 smoke，不跑無關模組；
  schema 本身變更擴大到相依內容類型。
- 驗證失敗擋 commit；警告級（不可達節點、缺注音欄位）只印
  提醒不擋，PR 說明標記。

### 載入與執行

- 前端經 `src/content/index.ts` lazy load（進區載該區題庫/
  地標、開章載該章劇本），首屏不載全量內容；載入後 Zod
  parse 一次，壞檔降級為「內容暫時無法載入」不白屏。
- 獎勵/效果結算不信任內容檔數值直接入帳：一律送 server
  action 依 id 查定義、驗證封頂與重複領取後寫 DB
  （題目答對、任務完成、劇情選擇/結局獎勵皆然）。
- 內容版本與存檔相容：存檔只存 id 與進度，不存內容副本；
  內容改版（題目修正、台詞調整）不影響既有存檔；刪除已
  上線 id 屬破壞性變更，先標記 deprecated 保留一版。

### 供貨流程（省 token）

- 題庫：優先 SOURCES.md 現成資料集/產生器，自編只做應用題
  情境、閱讀短文、Boss 題組；3、5 年級優先（ROADMAP）。
- 劇本/任務文本：依 WORLD.md 文本準則與模板寫作，先序章
  驗證管線再量產章節；台詞不寫死程式碼。
- 美術資產：固定風格 prompt 生成 → 一致性檢視 → 壓縮 webp
  → `assets/` + MANIFEST 登記（見「遊戲畫面模組與動畫資產
  管線」）；表情差分同管線。

## 測試策略（2026-12-24 主人定案）

**不跑 CI、只用 pre-commit、只跑增量、不做 unit test。**
規範細節見 `AGENTS.md`「測試原則」，架構面配合如下：

- **無 CI**：不設 GitHub Actions；品質把關在本機 pre-commit。
- **Pre-commit**：`simple-git-hooks` 或 `husky` 寫入 `package.json`，
  `bun install` 自動安裝。Hook 做增量 typecheck 與增量 smoke + edge test
  （lint 還沒有接上）；總時長目標 < 30 秒，不准 `--no-verify` 繞過。
- **兩條線**：型別與測試照上次的 CPU 秒數平均分成兩份，一條線一個行程
  （`scripts/lanes.ts`，秒數記在 `.git/precommit-seconds.json`）。
- **排隊**：同一臺電腦的工作樹同時最多兩個人在跑（`scripts/queue.ts`，
  用系統檔案鎖，程式當掉自己放開）；整次最多 15 分鐘，轉不完的直接停掉。
  不管怎麼結束，測試和它再開的小程式都一起停。
- **增量判定**：`scripts/precommit-test.ts` 依 staged 路徑對照模組邊界
  （engine/dragon/questions/save/ui/content），只跑受影響模組的測試；
  共用型別/schema 變更才擴大到相依模組，文件變更不跑測試。
- **通過紀錄**：提交檢查通過就在 `.git/precommit-passed` 記一行（`scripts/passed.ts`）。
  合併與出版前靠它判斷哪些已經查過，不必重跑；沒有紀錄就照跑。
- **出版前**：`scripts/doctor.ts` 每次都做成品檢查，測試只跑上次出版到現在改到、
  又沒有通過紀錄的；`--all` 才跑全部，主人開口才用。
- **測試種類**：只有 smoke test（關鍵路徑跑通：開局、答題、存檔讀寫、
  龍巢 action、題庫載入）與 edge case test（存檔損毀/遷移、需求值
  0/100 邊界、題庫格式錯誤、訪客越權、位置查詢失敗、離線）。
  不寫逐函數 unit test；`*.smoke.ts` / `*.edge.ts` 放 `tests/`，美術的放圖旁邊，
  用 Bun 內建 test runner 跑，不引入額外框架。
- **測試共用工具**：`tests/kit/`（自己撥的時鐘、借用全域、Phaser 替身、
  快速複製存檔）與 `tests/page.ts`（假網頁）。`tests/play.smoke.ts` 用它們把
  真的 App、存檔和地圖接起來玩一小段，只有 Phaser 是假的。
- 題庫 schema 驗證併入 pre-commit，只驗變更的題庫檔。

## Muse 執行環境限制（摘要）

完整規範見 `AGENTS.md`「Muse 執行環境限制（Codex 等外部
agent 必讀）」，架構面摘要（2026-12-24 實測）：

- **技術棧固定**：React 19 + TypeScript + Tailwind 4 前端、
  server actions 後端、每 space 獨立 SQLite（Drizzle）、
  Bun build；手機 WebView 顯示，立繪 ≤300KB、場景 ≤500KB、
  首屏 ≤2MB。
- **公開版是複本**：資料不回同步、需手動 Sync updates；
  公開版不能呼叫 Muse agent task 與網路搜尋，
  相關功能須優雅降級。排程靠 cron 觸發 refresh action。
- **跨 space**：頁面互跳 `../<slug>/`、action 呼叫
  `/spaces/v2/<slug>/actions`，不寫死網域。
- **無 Docker、無長駐 server、無自訂 port**：daemon 只能
  排程 tick，狀態存 DB；主人/訪客身分由 host 提供，
  權限判斷在 server 端；刪除 space 不可逆。
- **未驗證，勿假設可用**：WebSocket、檔案上傳上限、
  DB 容量、action 執行時間上限、公開版 action 可達範圍
  ——開發前先向 Muse 確認。
- 外部 agent 準則：只用上述棧、不用原生模組/需編譯套件、
  不用外部 CDN 執行期依賴、獎勵結算全走 server action。

## 部署

- **Host 在 Muse space server**：前端靜態產物 + server actions
  + SQLite DB 同一 space；公開分享連結即訪客入口，存檔寫回
  host DB（公開版需確認 server action 可達，否則訪客僅能
  本機快取遊玩、連線後補同步）。
- 獨立部署（未來）需自備同等 server + DB，靜態主機不足以
  支撐存檔/同步/防刷。
- 手機優先：觸控操作、橫滑導覽、尊重 `prefers-reduced-motion`。
