# 幼龍 RPG — 技術架構

## 總覽

TypeScript web app，與城堡 space 群同一技術棧（React 19 + TypeScript +
Tailwind CSS），可獨立部署成公開連結給朋友玩，也可嵌入龍巢 space。
遊戲狀態以「存檔物件」為核心：主人模式存伺服器（space 資料庫），
訪客模式存瀏覽器 localStorage，兩者共用同一份 schema。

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
│   └── save/              # 存檔讀寫、版本遷移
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

- 需求值衰減與行為亂數由 daemon/排程 tick 推進（原型見
  `~/workspace/pet-bot/pet.py`：80% 需求加權、20% 亂數搞怪），
  之後可換 CPU 小模型做反射台詞，行為引擎介面不變。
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
- 題庫以 JSON schema 驗證（CI 跑驗證腳本），格式錯誤擋 PR。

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

## 部署與測試

- CI：typecheck、lint、題庫 schema 驗證、單元測試（引擎與存檔遷移）。
- 部署：靜態建置產物可放任何靜態主機；嵌入 space 時走 space 建置流程。
- 手機優先：觸控操作、橫滑導覽、尊重 `prefers-reduced-motion`。
