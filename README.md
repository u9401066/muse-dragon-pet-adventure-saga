# 歸名物語：當世界忘了名字 🐉⚔️

> repo 名稱沿用 Muse Dragon Pet Adventure Saga。作品名稱於 2026-12-25 定案。

給臺灣國小到國一孩子的中古奇幻閱讀冒險：陪著騎士與幼龍上路，替忘了名字的東西，把名字念回來。

在大陸維瑞亞，萬物都有真名，真名以符文刻下；忘了真名，就會走樣。這十幾年，路標、招牌和書上的字一年比一年淡，字不見了，人也跟著忘記。這裡是騎士希爾薇的世界，你是長明城學徒庭的孩子，全班只有你還讀得見那些字；希爾薇與剛孵化的幼龍陪你同行，走遍洛恩王國，把不見的字一個一個找回來。主線一共五卷，從三年級讀到國一。全作為中古世紀風格的奇幻文學：石砌的城、羊皮紙、騎士的誓言與古老的生靈。遊戲是純 2D 的限時回合制 RPG：任務、文本與探險是重心，戰鬥以題庫作答，內容對應台灣國小三年級到國一。

![洛恩王國地圖](assets/maps/kingdom.webp)

## 雙成長線（核心設計）

- **小孩課業 → 幼龍成長（主線）**：各學科答題熟練度決定幼龍進化、龍息強度與五種氣息（火、木、冰、風、土）。學科 gamify 是遊戲主軸。
- **主人工作 → 希爾薇成長（加成）**：email 處理、議事廳決議、任務完成換騎士 XP（每日封頂 60），戰鬥時斬擊更強、格擋更穩，但不能替代答題或推進化。
- 兩條線在**雙人戰鬥**會合：答對希爾薇揮劍、火花滿幼龍放龍息、連對觸發連攜「緋紅龍息斬」，答錯希爾薇舉盾格擋並顯示解析。

## 玩法核心

- **龍巢**：餵食、陪玩、訓練、睡覺；幾天沒來也不會餓死，冒險時的力氣不受影響
- **五種氣息**：每種失名者各缺一種氣息，幼龍補上那一口牠就醒來；練熟的氣息會解鎖龍的外觀，只供收藏、不影響強弱（[docs/elements.md](docs/elements.md)）
- **進化樹**：龍蛋 → 幼龍 → 少年龍 → 青年龍→ 成年龍 → 古龍
- **地圖探索本體**：虛擬搖桿開放探索、明雷遇敵進全屏戰鬥、回城或失敗回龍巢結算狀態；道路全開，3–7 年級每個年級四章，分散在五個地區（見 docs/chapters.md）；優先做深 3、5 年級
- **學科 RPG**：國語、數學、英語、自然、社會、藝術、健康體育、綜合八科，題目分年級與難度、附解析、對齊十二年國教領綱
- **城堡漫遊**：幼龍在城堡九房自由移動，主人得自己去找牠
- **一人一龍**：每位訪客養自己的龍；朋友幫養走 Muse Network 連接分享（存檔直進 DB）或公開複本貢獻碼兌換
- **長篇主線**：五卷一百九十多幕，像小說一樣讀；選過的事後來會有回應，結局有三種，都可以闔上書

## 美術參考

| 希爾薇 | 幼龍與龍巢 |
|---|---|
| ![希爾薇](assets/ref/sylvie-ref.jpg) | ![幼龍龍巢](assets/ref/dragon-nest-ref.jpg) |

![騎士團出征](assets/ref/knight-order-march-ref.jpg)

風格錨點：銀甲、長劍、緋紅披風，深藍夜色＋金色點綴；地圖為復古羊皮紙奇幻地圖，作為各學科領地區塊的樣板。

## 現況（2026-12-24）

- **九房原型可玩**：綜合空間、城堡書房、議事廳、裝備間、魔法塔、隘口、交誼廳、龍巢（電子雞＋進化樹＋小遊戲＋訪客幫養）、冒險地圖（搖桿探索＋雙人戰鬥＋商店任務存檔），幼龍漫遊全房接通
- **文件定版**：企劃、規格、世界觀、架構、協作規範、路線圖（見下）
- **草稿 code 骨架**（本 repo）：引擎（需求衰減／行為、戰鬥公式、熟練度）、內容 Zod schema、存檔型別、TS daemon、pre-commit 增量測試、dev 存檔 fixtures；3／5 年級數學／國語／英文題庫共 90 題
- 存檔以 host 端 DB 為準（公開分享版為複本、不回同步）；訪客存檔搬進 DB 與訪客碼同步為下一步

## 文件索引

- [docs/heart-stones.md](docs/heart-stones.md)：心石試煉、重複取得、用心石進化
- [docs/difficulty.md](docs/difficulty.md)：地圖的年級分布與清場後混題（提案）
- [docs/quest-progress.md](docs/quest-progress.md)：任務寫到哪、連續任務、課綱涵蓋（自動產生）
- [docs/scene-objects.md](docs/scene-objects.md)：每個場景的人物、物件、觸發與缺圖（自動產生）
- [docs/playtest.md](docs/playtest.md) — 試玩版：怎麼執行、怎麼裝進 space
- [docs/platform.md](docs/platform.md) — 平台與備用入口、大小控制
- [docs/portrait-list.md](docs/portrait-list.md)：還缺的劇情立繪與每人特徵
- [docs/item-plan.md](docs/item-plan.md)：551 件裝備與物品的長期清單、分工與寫法
- [docs/gear-art-list.md](docs/gear-art-list.md)：還沒有圖的裝備，交給 Codex 畫
- [docs/first-principles.md](docs/first-principles.md)　第一性原理：故事為什麼存在、怎樣把思維演出來、內部審查表
- [docs/tw-usage.md](docs/tw-usage.md)　臺灣用語與語氣：哪些詞不用、改成什麼，嚴格審查的標準
- [docs/taigi.md](docs/taigi.md)　臺語在故事裡怎麼出現、用字與查證
- [docs/taigi-words.md](docs/taigi-words.md)　臺語詞表：查過辭典的詞語、短句、諺語，與容易寫錯的字
- [docs/dialogue.md](docs/dialogue.md)：台詞要看得懂的十條規則與改寫前後
- [docs/growth.md](docs/growth.md)：希爾薇與幼龍的升級、技能與數值
- [docs/dragon-moments.md](docs/dragon-moments.md)：幼龍夥伴的時刻，首批文本與觸發條件（草稿，含劇情祕密）
- [docs/dragon-lineage.md](docs/dragon-lineage.md)：冒險的龍與龍巢的龍怎麼分存檔、高年級跳卷盤點（提案，含劇情祕密）
- [docs/reflect.md](docs/reflect.md)：手札「想一想」的資料格式，以及孩子寫的字存在哪裡、誰不可以讀（含劇情祕密）
- [docs/clues.md](docs/clues.md)：手札的線索頁怎麼寫、支線什麼時候升成主線
- [docs/style.md](docs/style.md) — **風格準則：中古世紀奇幻文學**，劇本、怪物、美術都以此為準
- [docs/ui-kit.md](docs/ui-kit.md) — 經驗條等介面元件清單（給 Codex）
- [docs/forge.md](docs/forge.md) — 路砧：用材料加強裝備
- [docs/map-growth.md](docs/map-growth.md) — 地圖擴大對任務與文本的影響（提案）
- [docs/stations.md](docs/stations.md) — 王國三十個小站：臺灣特色轉化、座標與美術規格
- [docs/release-0.3.md](docs/release-0.3.md) — 0.3.0 檢查表
- [docs/release-0.4.md](docs/release-0.4.md) — 0.4.0 檢查表：新主軸、小說與修稿
- [docs/release-0.5.md](docs/release-0.5.md) — 0.5.0 檢查表：試題補完與內部優化
- [docs/stats.md](docs/stats.md)：任務、文本、題庫、物品與美術的統計（`bun run stats` 重產）
- [docs/long-roads.md](docs/long-roads.md) — 長路與 50 則路邊故事：寫法、大綱與進度
- [docs/small-map.md](docs/small-map.md) — 小地圖設計：怎麼讓城鎮有 RPG 感
- [docs/items.md](docs/items.md) — 物品、裝備與商店規則
- [docs/world-map.md](docs/world-map.md) — 大地圖設計與王國全圖
- [docs/traces.md](docs/traces.md)：做完一件事，世界留下什麼看得見的東西
- [docs/quest-board.md](docs/quest-board.md)：任務頁怎麼分、支線怎麼管理
- [docs/practice.md](docs/practice.md)：學科練習選單
- [docs/trace-art-list.md](docs/trace-art-list.md)：世界的痕跡還要畫的圖
- [docs/packs.md](docs/packs.md)：分包下載，走到哪一區才下載哪一區
- [docs/balance.md](docs/balance.md)：戰鬥數值表，`bun run balance` 產生
- [docs/play-ideas.md](docs/play-ideas.md)：玩法提案，以及挑戰失敗之後怎麼辦
- [docs/taiwan.md](docs/taiwan.md)：台灣的特有種、地名與山海怎麼放進故事
- [docs/volume-plan.md](docs/volume-plan.md)：份量計畫，要多少任務才有預期的遊戲時間
- [docs/long-reading.md](docs/long-reading.md)：每一段連續閱讀有多少字，哪裡太長、哪裡太碎（自動產生）
- [docs/story-plan.md](docs/story-plan.md) — **主線與支線總規劃**（五個年級、三條支線，含全劇祕密）
- [docs/quest-list.md](docs/quest-list.md) — **任務總表**：主線、支線、夥伴與龍、雁歸驛，含狀態、玩法與均衡表（含全劇祕密）
- [docs/chapter-beats.md](docs/chapter-beats.md) — **分幕大綱**：還沒寫的十四章、六年級的對證與伏筆總表（含全劇祕密）
- [docs/east-letters.md](docs/east-letters.md) — 雁歸驛：東方書信、古典詩文與國語題
- [docs/story-format.md](docs/story-format.md) — 主線、支線、地圖的劇本格式
- [CHANGELOG.md](CHANGELOG.md)：每一版改了什麼
- [docs/release-0.1.md](docs/release-0.1.md)：0.1.0 範圍與缺口
- [docs/release-0.2.md](docs/release-0.2.md)：0.2.0 的範圍與版本編號規則
- [docs/reading.md](docs/reading.md) — **書庫：閱讀測驗的產出準則與流程**
- [docs/chapters.md](docs/chapters.md) — 章節規劃（每年級四章，含劇情祕密）
- [docs/curriculum-map.md](docs/curriculum-map.md) — **課綱與劇情對照表**：每個學習重點藏在故事哪裡、還缺什麼（含劇情祕密）
- [docs/trigger.md](docs/trigger.md) — 觸發規則：同一件事只演一次
- [docs/sky.md](docs/sky.md) — 日夜、太陽、月相與真正的時間
- [docs/leave.md](docs/leave.md) — 每個出題畫面怎麼先離開、怎麼接著讀
- [docs/battle.md](docs/battle.md) — 喚名戰設計與接手說明（Codex 負責）
- [docs/battle-depth.md](docs/battle-depth.md)：五、六年級戰鬥要加的決定
- [docs/bestiary.md](docs/bestiary.md) — 失名者圖鑑：十二隻對手的來歷、真名、招式與外觀
- [docs/scene-list.md](docs/scene-list.md)：場景與劇情插圖清單，逐張的畫面與出場人物
- [docs/npc-list.md](docs/npc-list.md)：人物設定清單，長相、衣著、身高與關係
- [docs/monster-list.md](docs/monster-list.md)：失名者繪製清單，全劇 30 種的姿勢、招式與外觀
- [docs/elements.md](docs/elements.md)：五種氣息（學科與屬性）的提案
- [docs/muse-tasks.md](docs/muse-tasks.md) — 給 Muse 的任務單：把養成接進 space
- [docs/shop.md](docs/shop.md) — 商店與商品（商品由 Codex 負責）
- [docs/production-list.md](docs/production-list.md) — **製作總表：怪物、塔主、場景、人物**（分七批）
- [docs/map-art-list.md](docs/map-art-list.md) — **地圖美術清單：大地圖圖章、圖示、小地圖補件**
- [docs/codex-tasks.md](docs/codex-tasks.md) — 給 Codex 的平行工作包
- [docs/english-voice.md](docs/english-voice.md) — 英文配音與聽寫
- [docs/voice-casting.md](docs/voice-casting.md) — 配音定版（Muse 產音檔）
- [docs/audio.md](docs/audio.md) — 聲音：音效名稱、四首曲子、如何新增
- [docs/art-tasks.md](docs/art-tasks.md) — 給 Codex 的美術任務單
- [WORLD.md](WORLD.md) — 世界觀、年表、五位塔主、NPC、文本準則
- [GAME-DESIGN.md](GAME-DESIGN.md) — 遊戲企劃、雙成長線、完整 RPG 要素
- [SPEC.md](SPEC.md) — 功能規格、數值公式、資料模型、action 介面、里程碑驗收
- [ARCHITECTURE.md](ARCHITECTURE.md) — TS 全棧架構、遊戲 DB schema、內容管線、備份與 dev 存檔
- [ROADMAP.md](ROADMAP.md) — 里程碑 M1–M11 佈局與實作順序
- [AGENTS.md](AGENTS.md) — 多 agent 協作規範與 Muse 執行環境限制（**coding agent 必讀**）
- [CREDITS.md](CREDITS.md) — 製作群（主人、Claude、Codex、Muse），以及配音、字型、音樂、美術與題庫的來源
- [REFERENCES.md](REFERENCES.md) / [data/SOURCES.md](data/SOURCES.md) — 教材與資料集來源（授權標記）
- [data/curriculum.json](data/curriculum.json) / [data/question-schema.json](data/question-schema.json) — 課綱學科資料庫骨架與題庫 schema；`data/questions/` 為 3/5 年級數學/國語/英文題庫（共 1631 題：自編 90、匯入 1541，涵蓋 3 年級到國一的國英數社自；授權見 [data/licenses](data/licenses)）、`data/examples/` 範例題
- `assets/ref/` — 美術參考圖（王國地圖樣板、希爾薇、幼龍龍巢、騎士團出征，見上）

## 開發原則

- **TypeScript 全棧**（React 19 + Tailwind 4 + Bun；存檔 SQLite + Drizzle），不用 Python
- **不跑 CI**，只用 **pre-commit**；只跑**增量**測試（依 staged 路徑判定模組），不跑全量
- **不寫 unit test**，只寫 **smoke + edge case test**
- 題目與美術皆原創；教材結構對齊領綱，現成資料集只用授權允許者（見 data/SOURCES.md）
- 獎勵結算一律 server action；個資、金鑰、正式存檔明文絕不進 repo

## 如何開始

```bash
bun install            # 安裝依賴並自動掛 pre-commit hook
bun run pet status     # 幼龍 daemon（本地原型）：status|tick|feed|play|name|daemon
bun run typecheck      # tsc --noEmit
bun run test:smoke     # smoke test
bun run test:edge      # edge case test
```

目錄：`src/engine/` 引擎、`src/content/` 內容 schema、`src/save/` 存檔型別、`daemon/` 幼龍 daemon、`scripts/` pre-commit 與內容驗證、`tests/` smoke+edge、`dev-saves/` 開發存檔 fixtures、`data/` 課綱與題庫、`assets/ref/` 美術參考圖。
