# 幼龍 RPG — 技術架構

## 總覽

**全棧 TypeScript**（2026-12-24 主人定案）：前端、後端、daemon、
腳本、測試全部 TS，不用 Python。與城堡 space 群同一技術棧
（React 19 + TypeScript + Tailwind CSS，Bun runtime），
可獨立部署成公開連結給朋友玩，也可嵌入龍巢 space。
遊戲狀態以「存檔物件」為核心：主人模式存伺服器（space 資料庫），
訪客模式存瀏覽器 localStorage，兩者共用同一份 schema（Zod 定義，
前後端共用型別）。

## 目錄結構（建議）

```
dragon-rpg/
├── AGENTS.md              # 協作規範（所有 agent 先讀）
├── ARCHITECTURE.md        # 本文件
├── src/
│   ├── engine/            # 遊戲引擎：地圖移動、戰鬥/答題流程、事件系統
│   ├── dragon/            # 幼龍系統：需求值、成長、進化樹、漫遊
│   ├── content/           # 劇情、NPC、任務、地圖資料（JSON/TS）
│   ├── questions/         # 題庫（依學科/年級分檔，見下方 schema）
│   ├── ui/                # React 元件：場景、對話框、背包、進化樹圖
│   ├── battle/            # 雙人戰鬥畫面：全屏遊戲模式、站位、演出編排（見下）
│   └── save/              # 存檔讀寫、版本遷移
├── daemon/                # 幼龍 daemon（TS，見下）
├── scripts/
│   └── precommit-test.ts  # 增量測試判定與執行（見測試策略）
├── assets/                # 美術素材（壓縮後）、音效
└── docs/
    └── license-notes.md   # 參考來源與授權判斷紀錄
```

模組邊界即分工邊界：引擎、題庫、美術、劇情可由不同 agent 並行，
跨模組介面（型別定義）先定版再各自實作。

## 遊戲狀態存檔

單一存檔物件，含版本號以便遷移：

```jsonc
{
  "version": 1,
  "player": { "name": "冒險者", "grade": 3, "level": 5, "xp": 1240, "coins": 320 },
  "dragon": {
    "name": "小龍",
    "stage": "hatchling",          // egg | hatchling | juvenile | young | adult | ancient
    "lineage": null,               // flame | star | guardian（分支進化後填入）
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

### 幼龍 Daemon（TypeScript 版）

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

戰鬥時 space/app 切換為全屏遊戲畫面，希爾薇與幼龍雙人出戰
（設計見 GAME-DESIGN §1.3、規格見 SPEC §2.8）。

- **模組**：`src/battle/`——`BattleScreen`（全屏覆蓋、HUD、題目區）、
  `stage/`（場景背景、站位佈局、視差與光塵粒子）、
  `actors/`（希爾薇/幼龍/霧怪的動畫狀態機：idle/attack/block/hurt/
  breath/combo/victory）、`effects/`（Canvas 粒子：龍息、連攜、火花）。
  戰鬥邏輯在 `src/engine/`（答題判定、傷害、火花能量、盾冷卻），
  演出只訂閱事件（`onAnswerCorrect`、`onBreath`…），可跳過不影響結算。
- **動畫作法**：AI 生成立繪/關鍵幀（webp）+ CSS transform 搖曳與
  Canvas 粒子為主；Boss 登場/進化才用短影片 loop（webm ≤1.5MB）。
  不用逐格手繪、不引入大型遊戲引擎，維持 React + Tailwind 棧。
- **資產管線**：固定風格 prompt（角色錨點見
  `~/workspace/sylvie-art-style-prompt.md`，只換動作/場景句）→ AI 生成
  → 一致性檢視（希爾薇銀甲緋紅披風、幼龍配色不漂移）→ 去背裁切
  → 壓縮 webp（立繪 ≤300KB、場景 ≤500KB）→ `assets/` 依
  `<角色>_<動作>_<階段/分支>` 命名 → 登記 `assets/MANIFEST.md`
  （用途、prompt 摘要、尺寸）。資產變更走一般 PR，pre-commit 只驗
  變更資產的檔案大小上限。
- **載入策略**：進學科區時預載該區場景/敵人資產；戰鬥首屏 ≤2MB，
  其餘 lazy load；資產未到先以佔位圖開戰。`prefers-reduced-motion`
  與低階裝置自動降級為靜態圖。

## 與城堡 Space / 龍巢整合

- **龍巢 space**（`long-chao`）是幼龍的主場：需求值、進化樹、小遊戲入口。
- **漫遊**：龍每 30 分鐘依亂數+需求換一間房，位置存龍巢資料庫，
  公開 action `getDragonLocation` 供七間房查詢；龍在該房才顯示動畫，
  不在不揭曉，主人自己找，找到給獎勵。
- **跨房狀態**：`getDragonSummary` 供綜合空間顯示幼龍狀態卡。
- **導覽**：八間房導覽列互跳（相對路徑 `../<slug>/`）。
- 本 repo 的遊戲本體可作為龍巢內的嵌入模組，或獨立部署；
  獨立部署時透過上述 action 與城堡同步龍的狀態（唯讀為主，
  寫入走主人核准的管道）。

## 朋友幫養（訪客模式）

- 主人發布公開連結後，FB 朋友以**訪客模式**進入：
  可餵食、陪玩、玩小遊戲，操作記錄在案（誰、何時、做了什麼），
  效果寫入幼龍狀態（心情/飽食/XP 小額加成）。
- 訪客**不能**：改龍的名字與設定、刪除資料、看主人的私人內容
  （email、FB 動態、Network 現況等一律不在訪客可見範圍）。
- 訪客自己的遊戲進度存 localStorage，不需註冊、不收集個資；
  想「幫養」到進化，靠累積訪客照顧紀錄換算親密度加成。
- 公開連結發布與收回由主人決定（見 AGENTS.md 授權分級）；
  公開版資料與主人版的同步方式在發布前由主人確認。

## 測試策略（2026-12-24 主人定案）

**不跑 CI、只用 pre-commit、只跑增量、不做 unit test。**
規範細節見 `AGENTS.md`「測試原則」，架構面配合如下：

- **無 CI**：不設 GitHub Actions；品質把關在本機 pre-commit。
- **Pre-commit**：`simple-git-hooks` 或 `husky` 寫入 `package.json`，
  `bun install` 自動安裝。Hook 三步：增量 typecheck、lint staged 檔、
  增量 smoke + edge test；總時長目標 < 30 秒，不准 `--no-verify` 繞過。
- **增量判定**：`scripts/precommit-test.ts` 依 staged 路徑對照模組邊界
  （engine/dragon/questions/save/ui/content），只跑受影響模組的測試；
  共用型別/schema 變更才擴大到相依模組，文件變更不跑測試。
- **測試種類**：只有 smoke test（關鍵路徑跑通：開局、答題、存檔讀寫、
  龍巢 action、題庫載入）與 edge case test（存檔損毀/遷移、需求值
  0/100 邊界、題庫格式錯誤、訪客越權、位置查詢失敗、離線）。
  不寫逐函數 unit test；測試檔放模組旁 `*.smoke.ts` / `*.edge.ts`，
  用 Bun 內建 test runner 跑，不引入額外框架。
- 題庫 schema 驗證併入 pre-commit，只驗變更的題庫檔。

## 部署

- 靜態建置產物可放任何靜態主機；嵌入 space 時走 space 建置流程。
- 手機優先：觸控操作、橫滑導覽、尊重 `prefers-reduced-motion`。
