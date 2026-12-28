# 小龍 RPG — 開發 Spec

> 版本：2026-12-24 v1（對應 GAME-DESIGN 初版企劃）
> 技術前提：**TypeScript 全棧**（React 19 + TS + Tailwind，與城堡 space 同棧）。
> 原 Python pet daemon（`~/workspace/pet-bot/pet.py`）改以 TS 重寫，行為引擎規格見 §8。
> 用語與風格以 `docs/style.md`（中古世紀奇幻文學）為準。
> 協作規範見 `AGENTS.md`；本文件定「做什麼、介面長什麼樣、怎樣算完成」。
> 交叉引用：世界觀/文本 [WORLD.md](WORLD.md)、企劃 [GAME-DESIGN.md](GAME-DESIGN.md)、架構/DB [ARCHITECTURE.md](ARCHITECTURE.md)、里程碑佈局 [ROADMAP.md](ROADMAP.md)（M1–M11，§7 為驗收標準）、來源授權 [REFERENCES.md](REFERENCES.md) / [data/SOURCES.md](data/SOURCES.md)。
> 美術參考圖（`assets/ref/`，已上傳 repo）：[洛恩王國全圖](assets/maps/kingdom.webp)、[希爾薇](assets/ref/sylvie-ref.jpg)、[小龍龍巢](assets/ref/dragon-nest-ref.jpg)、[騎士團出征](assets/ref/knight-order-march-ref.jpg)。

---

## 1. 範圍與版本切分

| 版本 | 內容 |
|---|---|
| **MVP (v0.1)** | 龍巢養成、城堡漫遊找龍、數學+國語試玩（各年級 30–50 題）、答題戰鬥最小版、進化樹展示、訪客幫養、工作 XP 連動 |
| v0.2 | 英語/自然區、地圖探索介面、Boss 燈塔、裝備掉落、難度自動調整、題庫每科每級 100 題 |
| v1.0 | 3–7 年級全部章節、友誼火花排行榜、季節活動、題庫 PR 貢獻流程 |

非目標（v1.0 前不做）：即時多人連線、課金、兒童帳號註冊、原生 App。

## 2. 功能規格

### 2.1 養成系統（電子雞）

- 需求值四項，範圍 0–100：`hunger` 飽食、`energy` 精力、`mood` 心情、`bond` 親密度。
- 衰減（每小時）：hunger −4、energy −3；hunger < 30 時 mood 額外 −2。衰減以「上次 tick 時間差」結算，一直開著玩時最低停在 5；**離開超過一小時，飽食、精力、心情最多降到 40**，原本更低的也補到 40，回來不會看到餓或難過的小龍（親密不補）。不會餓死/病倒（兒童友善，無死亡懲罰）。
- 互動動作（主人與訪客皆可，效果見 §5 action）：
  - `feed` 餵食：hunger +35、mood +5、bond +1（消耗食物道具 1，MVP 免費無限但每日 XP 封頂）
  - `play` 陪玩：energy −10、mood +12、bond +2
  - `train` 訓練：energy −15、XP +10、bond +1（v0.2 起綁小遊戲成績）
  - `sleep` 睡覺：進入睡眠狀態，energy 以 +20/小時回復至 80 自動醒；睡眠中不可餵食/陪玩，可被「找到」但台詞為夢話
- 狀態呈現：需求值以圖示條顯示；任一值 < 30 時小龍表情/台詞反映需求（餓、睏、無聊），希爾薇給照顧提示。

### 2.2 進化樹

階段：`egg → hatchling → juvenile → young → adult → ancient`。

| 階段 | 條件 | 解鎖 |
|---|---|---|
| hatchling 幼龍 | 初始 | 基本照顧、城堡漫遊 |
| juvenile 少年龍 | 等級 ≥10 且吃下 1 顆心石 | 城堡外圍、技能 1 |
| young 青年龍 | 等級 ≥25 且 2 顆不同的心石 且 燈塔 ≥1 | 雙氣息外觀、飛行探索 |
| adult 成年龍 | 等級 ≥45 且 3 顆不同的心石 且 燈塔 ≥3 | 龍息技能 |
| ancient 古龍 | 等級 ≥60 且五種心石各 1 顆 且全燈塔 且 bond = 100 | 傳說外觀、專屬劇情 |

- 燈塔數以玩家自己的年級層計算（每層五座，WORLD §8）；「全燈塔」指該層五座全亮。 一個地點的主線幕全部走完就點亮那裡的燈（`src/engine/growth.ts` 的 `lightsOf`，由劇情紀錄回推）。
- **心石**（2026-12-25 起取代「幾科達標」）：該科達標後開門，連過三層得到一顆，可重複取得，進化時用掉。規則見 `docs/heart-stones.md`，單一來源 `src/engine/hearts.ts`。
- **達標**＝該科作答 ≥30 題且答對率 ≥60%。它和「熟練度」（§2.6 的累積點數，只影響龍息）是兩個不同的數字。五主科為國語、數學、英語、自然、社會（目前有題庫的科目）。
- 等級由累計 XP 換算：`level = floor(sqrt(xp / 20)) + 1`（Lv10＝1,620 XP，每天約 20 題時約 6 天；Lv25＝11,520、Lv50＝48,020）。除數 2026-12-24 由 100 調為 20，試玩後再校準。單一來源 `src/engine/growth.ts`。
- 五種氣息與外觀（取代舊的三分支，2026-12-25 定案）：規則見 `docs/elements.md`，單一來源 `src/engine/breath.ts`。
  - `dragon.breaths`：已喚起的氣息（該科達標），只增不減
  - `dragon.look`：目前外觀，只供收藏，隨時可換
  - `progress.breathed`、`daily.rested`：最久沒用的氣息，當天第一次派上用場多得 1 顆星莓
- 進化條件在龍巢即時顯示；進化時全螢幕演出加希爾薇台詞，不可逆。外觀在龍巢更換。

### 2.2.1 已實作的結算（`src/save/actions.ts`）

所有進度只能透過 `apply(存檔, 動作, 時間, 內容)` 改變；動作只說「做了什麼」，獎勵在函式內計算。正式版由 server action 用同一個函式重算。

| 動作 | 獎勵 |
|---|---|
| 答對 | XP 5／10／20（難度 1／2／3），同一題第二次減半、第三次起四分之一；答錯收進旅人手札，答對後劃掉 |
| 第一次讓對手復名 | XP＝對手年級×10（希爾薇同額戰鬥經驗）、星莓 2 |
| 和復名的夥伴練習 | 每位每天第一次勝利星莓 1；題目照常給 XP |
| 測繪新地點 | XP 10、星莓 1 |
| 讀完一章 | XP 150（希爾薇同額戰鬥經驗，支線也一樣）、星莓 5、劇本寫的金幣（只領一次） |
| 餵星莓 | 飽食 +35、心情 +5、親密 +1、XP +5（每日 30 為限）；飽食 95 以上會拒吃 |
| 摸摸牠 | 心情 +4、親密 +1（親密每日 5 為限） |

| 陪牠玩 | 心情 +12、精力 -10、親密 +2（親密每日合計 5 為限） |
| 訓練（龍巢 space） | XP +10（與餵食合計每日 30 為限）、精力 -15、心情 +3、親密 +1 |
| 睡覺 | 每小時精力 +20，到 80 自動醒來；80 以上不肯睡。睡著時不吃不玩不訓練，摸摸可以 |
| 在城堡找到牠 | 每次停留只領一次：XP +15（當日首次加倍）、親密 +1 |
| 工作經驗 | 只進希爾薇，每日 60 為限 |

精力低於 15 時不肯玩耍與訓練。答題出戰會把牠叫醒。

**兩種存檔方式**：試玩頁整份寫入並偵測衝突；space 只送動作，由 `src/save/server.ts` 的 `settleBatch` 在交易裡結算，排程（`roamTick`、`workTick`）與玩家可以同時進行，不會衝突。

### 2.3 城堡漫遊

- 小龍位置 `location` 為城堡房間 slug 之一：`zong-he-kong-jian`、`cheng-bao-shu-fang`、`yi-shi-ting`、`zhuang-bei-jian`、`mo-fa-ta`、`ai-kou`、`jiao-yi-ting`、`long-chao`（龍巢）。
- 每 30 分鐘 tick 依「亂數 + 需求」決定是否換房：hunger 低偏向交誼廳（討食）、energy 低偏向書房（打盹）、mood 低偏向龍巢，其餘均勻亂數；換房機率 60%，不連續停同一房超過 3 次 tick。
- 各房開啟時查詢位置：龍在本房才顯示小龍動畫與專屬台詞；不在不顯示、**不揭曉去向**（任何 UI/API 對主人以外角色不得洩漏位置；主人查詢 `getDragonLocation` 亦只回「在不在本房」，龍巢頁只給模糊線索）。
- 找到獎勵：點小龍領取，每趟（同一 location 期間）一次：XP +15、bond +1；每日首次找到 XP ×2。

### 2.4 學科 RPG 探索 / 戰鬥

- 地圖：長明城為中心，五條大道通往五個地區（WORLD §8、`docs/world-map.md`）；開放式，道路一開始可走。地名與介面不以學科命名，學科只用於題庫抽題與家長報告。
- 年級：玩家選 2–7 年級（7＝國一）（可隨時改），題目池依年級切換；難度自動調整：連對 3 題升一階、連錯 2 題降一階（階 = 題目 `difficulty` 1–3，封頂/封底不溢出）。
- 戰鬥：**希爾薇 × 小龍雙人戰鬥**，等身左右對戰＋下方題目計時；回合、星星技能、對手預告與真名血條的規則**以 `docs/battle.md` 為準**（2026-12-24 主人定案，取代舊的火花能量條與盾牌冷卻）。純規則在 `src/engine/duel.ts`，演出在 `src/ui/world/BattleScene.ts`。
- **限時回合制**（2026-12-24 主人定案；以下數值為初始值，試玩後調整）：
  - 一題為一回合。限時秒數 = 難度基礎（20/30/45 秒）＋ 題幹與選項字數 ÷ 閱讀速度（2–3 年級每秒 3 字、4–5 年級 4 字、6–7 年級 5 字）；數學多步驟題再加 20 秒。
  - 剩餘時間越多，速度加成越高（封頂 +50%）。逾時不算答錯、不進錯題本：失名者先行動一次，題目留在畫面上可繼續作答，但沒有速度加成。
  - 解析面板、選單與演出期間暫停計時；切到背景自動暫停。
  - 殘卷（閱讀測驗）從閱讀到作答都不計時，作答時可隨時回頭看原文，避免鼓勵略讀。
  - 家長可在小孩檔案選「標準／加長 1.5 倍／不限時」，獎勵相同。
- 解謎機關：門/橋/寶箱以對應學科題開啟，答對永久開啟並記錄於存檔。
- 首領戰「對證」：每章高潮，綜合題組 5–10 題，完成後點亮當地的燈（`lighthouses` 計數），作為進化條件。
- 學習紀錄：每科 `answered`/`correct`、單元完成清單、錯題本（錯題自動收藏，可重練，重練答對 XP 遞減至 1/4）。

### 2.5 訪客幫養

- 主人發布公開連結後，訪客免註冊進入訪客模式：可 `feed`/`play`/玩小遊戲/答每日一題，效果寫入小龍狀態並記錄 `visitorLog`（暱稱自填、時間、動作；不收集個資）。
- 訪客不可：改名、改設定、刪除、看主人私人內容（email/FB/Network 一律不在訪客可見範圍）、領走獎勵。
- 訪客貢獻換算「友誼火花」：累計達門檻解鎖裝飾（圍巾、鈴鐺）；訪客 XP 每日封頂 50（全訪客合計），防刷分。
- 公開連結發布/收回由主人決定（AGENTS.md ⛔ 項）；公開版為複本、存檔不回同步（2026-12-24 主人定案）；訪客回傳採方案 1+3 並存，見 §2.17「公開複本回傳定案」。

### 2.6 雙成長線連動（2026-12-24 定案）

**定位**：主人工作進度 → 希爾薇成長（加成線）；小孩課業熟練度 → 小龍成長（主線，學科 gamify）。工作線不可替代答題、不可推小龍進化/解鎖地圖，設封頂防喧賓奪主。

**工作線 → 希爾薇騎士經驗**
- 來源事件（城堡各房摘要 action 差值換算）：email 分流/清理批次 +10、議事廳決議同步 +15、任務完成 +10–30、隘口急報處理 +5。
- **每日封頂 60**（Asia/Taipei 日期界，伺服器計數）；寫入 `sylvie.knightXp` 並記錄 `workXpLog`（日期、來源、XP），龍巢顯示「主人今天的守護」；超額不累積。
- 唯讀原則：遊戲只讀各房摘要，不回寫工作資料；讀不到誠實顯示「今日尚未同步」，不造假。訪客不可見工作明細。

**課業線 → 小龍**
- 每科熟練度 `mastery[subject]` 0–100：答對 +難度值（1/2/3）、答錯 −0.5（下限 0）、完成單元 +5、Boss +10、錯題重練答對 +1。
- 小龍 XP 僅來自課業/照顧/找龍（§2.2、§2.4）；進化條件（等級/學科達標/燈塔）全綁課業，工作 XP 不計入。
- 課業線無每日封頂，僅同題重複 XP 遞減防刷。

**戰鬥影響公式**
- 希爾薇斬擊傷害 = 基礎（難度 10/18/30）× (1 + min(0.02×(sylvieLevel−1), 0.40)) × 連對加成（每連對 +5%，封頂 +50%）× 速度加成（封頂 +50%）。
- 守護之盾：規則改以 `docs/battle.md` 為準（平常 2 顆星，對手掛著紅牌子時 1 顆，擋下一次攻擊）。
- 小龍龍息傷害 = 階段基礎（幼龍 15/少年 30/青年 55/成年 90/古龍 140）× (1 + mastery[當前學科]/100) × 飽食係數（hunger≥50 為 1，<50 線性降至 0.6）。
- 暴擊率 = 5% + mood/10 % + mastery/10 %（封頂 40%），暴擊傷害 ×1.8。
- 合擊（緋紅龍息斬）：5 顆星，傷害 =（斬擊+龍息）×1.5。親密度降低門檻的設計待試玩後再定。

**家長學習報告**
- 資料：八科 `mastery`、近 7 日 `answered/correct`（每日計數表）、錯題本數量、各科 `unitsDone` 最新單元、進化條件差距。
- 呈現：龍巢「學習報告」區（主人模式限定）；每週希爾薇對話彙報一次附建議複習單元。不排名、不跨孩子比較、訪客不可見。

### 2.7 小遊戲（MVP 兩個）

- 接金幣（反應）：30 秒接落下金幣/避墨團，得分換金幣與 mood。
- 記憶翻牌（國語/英語單字配對）：翻對得分，綁學科詞彙。
- 小遊戲獎勵每日封頂，訪客可玩。

### 2.8 戰鬥畫面與動畫資產（space/app 遊戲畫面模式）

進入戰鬥（遭遇失名者/Boss/解謎演出）時，space/app 頁面切換為**全屏遊戲畫面模式**，離開戰鬥回到一般頁面。善用 AI 生成動圖能力製作角色動畫資產。

#### 畫面佈局

- 全屏覆蓋（`position: fixed; inset: 0`），隱藏城堡導覽列與一般 UI；右上保留「撤退」按鈕（隨時可離開，不懲罰）
- 場景背景：依地點的墨線淡彩場景圖（石磨鎮磨坊、三燈港碼頭……）；前景光塵粒子 Canvas 疊加
- 版面以手機直拿為準（2026-12-24 主人定案）：上半為戰鬥畫面、下半為題目與選項，選項落在拇指可及處；橫拿與電腦以置中直式畫面呈現。
- 站位（上半畫面內左右對峙）：左側希爾薇前排＋小龍側翼（依進化階段調整大小/高度），右側失名者；Boss 佔右側大面積
- HUD：上方為隊伍體力、對手真名與下一步預告；題目區上緣為星星與計時條，最下方為三個技能鈕。題目區固定下半部（選項大按鈕，觸控 ≥48px），答題不遮擋
- 演出節奏：答對 → 希爾薇攻擊動畫（≤1.2 秒）→ 敵受擊閃爍/後仰 → 傷害數字跳出 → 下一題；龍息/連攜為全屏演出（≤2.5 秒，可點按跳過）；答錯 → 希爾薇格擋動畫＋解說面板滑入

#### 動畫資產管線（AI 生成）

資產類型與作法（依效能取捨）：

| 資產 | 作法 | 說明 |
|---|---|---|
| 角色待機（idle） | AI 生成立繪 + CSS/Canvas 呼吸搖曳、披風波紋、光塵 | 與城堡 space 現行作法一致，成本最低 |
| 攻擊/受擊/勝利/格擋 | AI 生成關鍵幀序列（每動作 3–5 幀同角色圖）→ sprite 逐幀或 CSS transform 補間 | 同角色一致性靠固定 prompt + 參考圖（`~/workspace/sylvie-art-style-prompt.md` 風格錨點） |
| 龍息/連攜特效 | Canvas 粒子（火花、星塵、光軌）+ 角色關鍵幀 | 不用影片，龍息依五種氣息換色（`BREATH[…].glow`） |
| Boss 登場/進化 | AI 生成短影片 loop（mp4/webm，≤3 秒）或大圖 + 視差 | 僅重大演出用影片，一般戰鬥不用，控制流量 |
| 失名者敵人 | AI 生成立繪（每區 2–3 種 + Boss 1 種）+ 碎紙粒子環繞、受擊閃爍 | 詭譎而不血腥（WORLD §9），復名後化作火花粒子被小龍吸入 |

- 生成流程：固定風格 prompt（角色錨點不變、只換動作/場景句）→ 生成 → 人工/agent 檢視一致性（髮色、銀甲、緋紅披風、小龍配色）→ 去背/裁切 → 壓縮 webp → 進 repo `assets/`，附資產清單登記來源與 prompt
- 一致性紅線：希爾薇與小龍形象不得漂移；不合格資產重生，不將就上線

#### 資產清單與命名

命名：`<角色>_<動作>_<階段/分支>_<序號>.webp`，小寫 kebab，例：

```
assets/
├── ref/      美術參考圖（已上傳）：kingdom-map-ref.jpg（王國地圖樣板）、
│             sylvie-ref.jpg、dragon-nest-ref.jpg、knight-order-march-ref.jpg
├── sylvie/   sylvie-idle.webp, sylvie-attack-01..03.webp, sylvie-block.webp,
│             sylvie-hurt.webp, sylvie-victory.webp, sylvie-combo.webp
├── dragon/   dragon-hatchling-idle.webp, dragon-hatchling-breath.webp, …
│             （每進化階段一組 idle/breath/hurt/victory；分支 young 起加 -flame/-star/-guardian）
├── enemies/  enemy-math-01.webp, enemy-chinese-01.webp, boss-math.webp, …
└── scenes/   scene-math-mine.webp, scene-chinese-forest.webp, …（八區 + Boss 場）
```

- MVP 資產集：希爾薇 idle/attack/block/victory、小龍 idle/breath、數學與國語失名者各 1 種、兩區場景圖；其餘隨版本補
- 資產清單 `assets/MANIFEST.md`：每檔登記用途、生成 prompt 摘要、尺寸、授權（自家生成）

#### 效能與手機限制

- 單張立繪 webp ≤ 300KB（長邊 ≤ 1024px）、場景圖 ≤ 500KB；戰鬥畫面首屏資產總量 ≤ 2MB，其餘 lazy load（進區時預載該區資產）
- 動畫以 CSS transform/opacity 與 Canvas 粒子為主（GPU 合成），避免 layout thrash；粒子數手機上限 ~80，`prefers-reduced-motion` 時停粒子與搖曳、改靜態圖
- 短影片 loop 僅 Boss/進化，webm 優先、≤1.5MB、靜音自動播放、離屏暫停；低階裝置偵測（`hardwareConcurrency`/記憶體）自動降級為靜態圖 + 粒子
- 戰鬥邏輯與演出解耦：答題判定即時回傳，演出可跳過不影響結算；網路慢時資產未載完先以剪影/佔位圖開戰，不卡答題

### 2.9 地圖探索（遊戲本體頁面）

遊戲本體為 map 探索 space 頁面，同時是分享出去的頁面（§2.16）。回城或戰鬥失敗才回龍巢頁；探索/戰鬥/任務都在地圖頁完成。

- 世界：王國全圖（React＋圖片，點地名前往已到過的地點）與可走動的地區地圖（Phaser）兩層；每個地點一盞燈。東方白蝕不可進入，直到終章。
- 迷霧：格狀探索紀錄（`exploredCells` 以區域為單位存 bitset/座標清單），走過即長出墨線並永久保存；小地圖 canvas 繪製已探索輪廓、燈塔/傳送點/任務標記。
- 地標：資料驅動（`content/landmarks.json`：id、區域、座標、類型 chest|puzzle|npc|sign、題目/任務參照），完成狀態存 `landmarksDone`；機關門解謎題答對永久開啟。
- 傳送點：`teleportsUnlocked` 清單，啟用後地圖選單快速移動；回城道具/選單回龍巢。
- 渲染：2D 俯瞰（top-down 斜角，2.5D 效果僅以斜角底圖、遮擋排序與視差做出，不用 3D 模型），場景底圖 AI 生成分區圖 + 前景物件 sprite；角色/小龍/NPC/敵人以立繪縮圖 + CSS/Canvas 動畫（呼吸、跟隨、徘徊）；碎紙/光塵 Canvas 疊加。地圖邏輯在 `src/engine/map/`，與戰鬥演出解耦。

### 2.10 移動與操作

- 虛擬搖桿：浮動搖桿，地圖上沒有按鈕的地方按住拖動就出現（半徑 46px、拖超過 8px 才算，見 docs/ui-kit.md「走路介面」），八方向、推幅決定速度（走/跑兩段）；底部列上方一顆行動按鈕，觸控目標 ≥44px。
- 鍵盤：WASD/方向鍵、E/空白互動、Esc 選單、M 小地圖；搖桿與鍵盤共用輸入抽象 `InputVector`。
- 移動：希爾薇速度基準 3.2 格/秒（跑 4.8），小龍跟隨 AI（保持 1.2 格距離、落後 >4 格飛回、靠近地標觸發好奇台詞冷卻 60 秒）；碰撞 AABB，`collision` 圖層資料驅動。
- 相機：跟隨夾制於地圖邊界，`prefers-reduced-motion` 關鏡頭平滑與粒子。

### 2.11 遇敵與戰鬥銜接

- 明雷：敵人實體在地圖徘徊（巡邏路徑點或隨機漂移，速度低於玩家），接觸判定圓半徑 0.6 格觸發戰鬥；敵人資料 `content/enemies.json`（id、地點、`kind`、`level`、HP、石殼、掉落表、題目難度帶）。
- 路上會遇見失名者的影子，**預設打開**（2026-12-25 主人決定；存檔欄位 `settings.encounters`），設定裡分偶爾（預設，約 70 秒一次）、適中、常常、關閉四檔（`settings.encounterRate`，0.6.15）。大地圖上走遠路才可能遇到，不會打斷走路：只冒出「看看〇〇的影子」按鈕，按了才開始，再走一小段就消失（2026-12-26 改）；答題照平常算經驗，勝負沒有獎勵（`assets/battle/encounters/`）。搭驛馬不會遇到。對手帶 `level`（2–7），大於小孩檔案年級時頭頂顯示「困難」，接觸後先確認是否挑戰。
- 銜接：接觸 → 轉場 ≤0.8 秒 → §2.8 全屏戰鬥，題目依敵人學科/年級/難度帶抽取；勝利結算（XP/金幣/掉落）回地圖原座標，敵人重生 5 分鐘；撤退回地圖且該敵 30 秒不追擊；失敗（HP 或 mood 歸零）→ 回龍巢流程（§2.13）。
- Boss：燈塔前固定實體，綜合題組 5–10 題多階段，勝利點亮燈塔（`lighthouses`+1）並解鎖下一區。

### 2.12 HP/MP/道具/裝備/商店/金幣

- HP：希爾薇 `player.hp/maxHp`，答錯且盾冷卻中扣 10% maxHp；歸零戰鬥失敗。回復：回城全滿、藥水、休息點。
- 技能資源：星星（戰鬥內累積，最多 5 顆，離戰歸零），見 `docs/battle.md`。
- 道具：`content/items.json` 定義（id、名稱、類型 food|potion|scroll|tool、效果、價格）；背包 `inventory` 既有欄位沿用。
- 裝備：`equipment: { sylvie: {weapon, shield, charm}, dragon: {scarf, bell, cape} }`，效果為答題加成參數（`hintDiscount`、`shieldCooldownDelta`、`dropRateBonus`、`speedBonus`），定義於 `content/equipment.json`；來源 Boss/商店/成就/友誼火花兌換。
- 商店：NPC 商店介面（買/賣，賣價 50%），三燈港商店買賣對話附英語題（答對折扣 10%）；金幣 `player.coins`，所有交易伺服器/存檔端驗證餘額，不可負數。

### 2.13 任務/NPC/存檔點/回城失敗流程

- 任務：`content/quests.json`（id、類型 main|side|daily、前置、目標 kill|collect|talk|answer|reach、獎勵、學科標記）；狀態 `quests: Record<id, 'available'|'active'|'done'>` 與進度計數；每日任務以 Asia/Taipei 日期重置。
- NPC：`content/npcs.json`（id、區域、座標、頭像資產、對話樹參照、商店/任務連結）；對話引擎支援選項分支、條件（任務狀態/道具）、觸發動作（接任務/開商店/出題）；注音開關沿用 settings。
- 存檔點：傳送點與燈塔自動存檔；地圖位置 `player.mapPos {zone, x, y}` 隨存檔保存，離線回來在原地（主人與訪客皆存 host DB，§2.17）。
- 回城：選單/回城卷軸 → 轉場回龍巢頁，HP 全滿、需求結算；失敗：HP/mood 歸零 → 安慰演出 → 回龍巢，保留地圖/任務/寶箱進度，不扣 XP/金幣/道具。
- **離開與重來（2026-12-26 主人指示）**：每一種戰鬥隨時可以離開或從頭再打，不算輸、不進營火、留在原地，見 `docs/battle.md`。
- **現行做法（2026-12-25 主人指示）**：開戰前自動存檔；落敗到營火邊，選「從戰鬥前重來」或「回鎮上歇息」（站在該鎮的路砧旁），不再留在原地。大路上落敗則回最近一個去過的城鎮。解咒與心石試煉在原處重來。這一場用掉的旅途用品，贏了才扣；答題紀錄照常保留，所以不提供「整份存檔倒退」，免得學習紀錄跟著消失。

### 2.14 等級與技能樹

- 希爾薇：`sylvie.knightXp`（工作線騎士經驗，§2.6 每日封頂 60）＋戰鬥 XP，`level = floor(sqrt((knightXp+battleXp)/80))+1`；技能點每級 +1，技能樹三系（劍術/守護/指揮）各 5 節點定義於 `content/skills-sylvie.json`，可重置（金幣費用）；已學技能 `sylvie.skills: string[]`。
- 小龍：課業熟練度驅動 XP/進化（§2.2、§2.6），技能依階段自動解鎖，探索技能（嗅寶箱提示、照明半徑）隨階段成長。
- **雙成長線互不替代**：工作 XP 只進希爾薇、課業 XP 只進小龍；戰鬥 XP 兩人各得全額（不瓜分）。學科 gamify 為主軸，工作線為加成。

### 2.15 成就

- 定義 `content/achievements.json`（id、類別 learn|explore|care|social、條件計數器、門檻、獎勵稱號/裝飾/金幣）；進度由既有計數器推導（答題數、復原比例、燈塔、bond、友誼火花），解鎖記錄 `achievementsDone` 與時間；成就牆於龍巢與分享頁展示。

### 2.16 訪客遊玩與分享頁面

- 分享頁 = 地圖探索頁公開版：免註冊、打開即玩。首頁不問年級：故事一律從三年級讀起，題目照孩子各科的程度混不同年級（`docs/difficulty.md`，主人 2026-12-26 定）；訪客等同玩完整遊戲（探索/戰鬥/養成/任務/商店/成就皆可），有自己的一隻龍與完整進度，探索/任務/等級獨立，不寫主人存檔。
- 幫養寫入：連接分享（方案 1）直接寫入友誼火花；公開複本（方案 3）以貢獻碼兌換（每日封頂 §2.5），其餘訪客操作不回寫。
- 主人模式：同一頁面主人身分讀寫伺服器存檔，工作 XP/漫遊/城堡連動開啟；訪客不可見主人私人內容。
- 分享規格：OG 預覽圖與標題、首屏資產 ≤2MB（城堡區）、區域 lazy load、載入畫面小龍動畫；發布/收回主人決定（AGENTS.md ⛔）。

### 2.17 存檔與同步（host 端 DB 為準）

**定案（2026-12-24 主人指示）**：遊戲由 Muse space server host，
存檔存 host 端資料庫（SQLite + Drizzle，schema 見
ARCHITECTURE「遊戲架構 DB」），主人與訪客皆然，同步以 DB
為唯一真相。localStorage 不是存檔本體，只存訪客識別 token、
離線快取與待送事件佇列。

**現況（2026-12-27）**：這一節是接上伺服器以後的規劃。現在的主要版本是
網站版，沒有伺服器，進度只在瀏覽器的 localStorage，清掉網站資料就會不見；
下表的存檔碼與帳號都還沒做。現在的做法見 `docs/save-vault.md`。

訪客識別三級，皆對應 DB 中同一 player 列，升級不遺失進度：

| 級別 | 方式 | 同步範圍 | 遺失風險 |
|---|---|---|---|
| 1 匿名訪客 | 首次進入即在 DB 建 guest player，識別 token 存 localStorage | 本裝置自動接續；存檔在 host DB | 清 localStorage 後 token 遺失，須憑訪客碼找回（未產碼者無法找回，UI 提醒產碼） |
| 2 訪客碼/連結 | server 產生專屬存檔碼（≥12 字元隨機碼，DB 只存雜湊）+ 綁定連結（URL fragment 帶碼，不進伺服器 log） | 跨裝置：輸入存檔碼或開綁定連結即綁定同一 player 列 | 存檔碼遺失無法找回（免註冊代價，產生時明示並提示截圖保存） |
| 3 帳號綁定（未來） | FB/Google 登入（OAuth）綁定同一 player 列 | 跨裝置自動同步 | 帳號本身；需主人核准引入登入服務（AGENTS.md ⛔ 外部服務） |

- 升級路徑：1→2 一鍵「產生我的存檔碼」（DB 寫入雜湊、回碼）；
  2→3 登入後綁帳號，之後免碼。降級不支援；同一 player 列
  同時只能綁一個身分。主人存檔同表（`role='owner'`），
  以主人身分存取，不經訪客碼。
- 同步規則：
  - **訪客自己的龍/進度獨立**：訪客 SaveData 與主人存檔完全分離，互不覆寫；訪客養的是自己的龍，主人龍只接收友誼火花貢獻。
  - **貢獻回報**：幫養行為（餵食/陪玩/答題）以事件回報主人存檔：`contributeSpark(visitorId, action)` 伺服器端驗證並累計友誼火花、寫 `visitorLog`，每日封頂 §2.5；事件帶冪等鍵（visitorId+action+時間窗）防重送灌水。
  - **衝突處理**：DB `saves` 列帶 `rev`（單調遞增）與
    `updatedAt/deviceId`；寫入須帶 `baseRev`，與 DB `rev` 不符
    即衝突——不自動合併遊戲進度，呈現兩份摘要（等級/龍階段/
    最後遊玩時間/裝置）讓玩家二選一，落選份保留 7 天可還原。
    裁決以 `rev` 為準，不信任裝置時鐘；正常連線遊玩每次寫入
    即時進 DB，衝突僅發生於離線/多裝置並行。
  - **離線**：離線可玩（寫 localStorage 快取），連線後以
    `baseRev` 上傳 DB；離線期間的友誼火花貢獻排入待送佇列，
    連線後補送，封頂以伺服器收到日計算。
- 主人設定（主人模式限定，存主人存檔 `settings.visitor`）：
  - `sparkDailyCap`：訪客貢獻每日上限（預設 50，可調 0–200，0 = 關閉幫養寫入）。
  - `sparkPerVisitorCap`：單一訪客每日上限（預設 20，防單人刷分）。
  - `leaderboardPublic`：友誼火花排行榜是否公開（預設關閉；開啟僅顯示訪客暱稱與火花數，不顯示學習數據）。
  - `allowGuestSave`：是否允許訪客產生存檔碼（預設開；關閉則訪客僅靠本機 token 識別、無法跨裝置）。
- **公開複本回傳定案（2026-12-24 主人定案，方案 1+3 並存）**：
  公開分享版是主人版的**複本**，有自己獨立的 DB；複本內訪客存檔、
  幫養紀錄**不回同步**原版，Sync updates 只同步程式不回傳資料。
  訪客貢獻回傳主人採兩條並存：
  1. **方案 1（主）Muse Network 連接分享**：朋友有 Muse 帳號時，
     主人以連接分享原版 space（Use 權限），訪客玩的是原版同一份，
     存檔與友誼火花直接進主人 DB（`contributeSpark` 即時結算）；
     分享對象與收回由主人決定。
  2. **方案 3（輔）訪客貢獻碼兌換**：無 Muse 帳號者玩公開複本，
     幫養累積達門檻後在複本內產生**一次性貢獻碼**（含火花數、
     訪客暱稱、隨機 nonce、到期日），訪客把碼傳給主人，主人在
     原版「兌換貢獻碼」貼上兌換友誼火花。防重複：原版 DB
     `redeemed_codes` 以碼雜湊唯一索引記錄，同一碼第二次兌換回
     已兌換錯誤；兌換仍受 §2.5 每日/單人封頂，超額部分不入帳並明示。
     防偽：簽章金鑰**不得**放公開版前端（可被取出偽造）；若複本
     server action 可用 host 秘密環境變數（未驗證，見 AGENTS.md
     未驗證項目），以 HMAC 簽章驗證；在此之前採「碼內含 nonce +
     主人貼碼即確認 + 封頂」低風險模式，火花僅換裝飾、偽造收益
     有限。貢獻碼不含個資與學習數據。
  3. **方案 2 外部同步 API 暫不採用**：架外部後端讓複本與原版共用
     存檔屬未來選項，牽涉金鑰/維運/個資，啟動前須主人核准
     （AGENTS.md ⛔ 外部服務）；未核准前任何 agent 不得自行串接。
- 隱私：訪客存檔不收集個資（暱稱自填）；存檔碼即憑證，伺服器僅存雜湊值；排行榜與 visitorLog 不含裝置/位置資訊。兒童友善底線依 AGENTS.md。

### 2.18 訪客自有龍與龍際互動

- **一人一龍**：每位 player（owner/child/guest）各有一列 dragon（DB `dragons` 以 playerId 唯一），含 name/stage/look/breaths/needs/xp/decorations；訪客首次進入領龍蛋、孵化取名流程同主人小孩。訪客龍巢為個人空間，公開程度 `nestVisibility: private|friends|public`（預設 friends），公開僅展示龍狀態/成就牆/裝飾，不含學習數據。
- **拜訪**：`visitNest(targetPlayerId)` 每日上限 5 次、同一目標每日 1 次計火花；拜訪互動（feed/play）寫 `contributions`（kind='visit'，冪等鍵 visitorId+targetId+date），雙方火花 +1（拜訪者另得金幣 5），被拜訪龍 mood/bond 小幅提升（伺服器結算、每日封頂）；目標龍睡眠中僅可留言式打招呼（預設文案，無自由文字輸入，兒童安全）。
- **友誼火花**：`sparks` 累計於 player，僅兌換裝飾/龍巢佈置（content 定義），不可換 XP/金幣、不可交易；解鎖門檻表放 `content/decorations.json`。
- **排行榜**：主人設定 `leaderboardPublic` 開啟時，`getSparkLeaderboard()` 回暱稱/龍名/階段/火花數（前 20），不含 mastery/答題數據；預設關閉回 null。
- 訪客龍成長來源同 §2.6 課業線；訪客無工作線（`syncWorkXp` 對 guest 回 403）。

### 2.19 家庭帳號與希爾薇解鎖

- **小孩檔案**：主人模式 `createChildProfile({nickname, grade})` 建立 `role='child'` player，隸屬主人 familyId；年級可調（影響題庫池）、注音開關獨立；裝置以家庭綁定碼綁定（碼僅存雜湊、可撤銷、綁定後裝置可切換該家庭小孩檔案），小孩權限僅遊戲/龍巢/學習報告（自己的），主人私人內容一律 403。
- **家長報告**：`getChildReport(childId)` 僅主人可呼叫，回八科 mastery、近 7 日答題、錯題本數、進化距離（§1.5 設計面）；多小孩分開呈現、不互相排名。
- **希爾薇解鎖狀態機**：`sylvieUnlock: { route: 'family'|'apprentice'|null, state: 'locked'|'progress'|'unlocked', progress: { bound: boolean; tutorialDone: boolean; knightXpAtUnlock?: number; apprenticeQuests: string[] } }`
  - 家庭路線：family 綁定完成 + 新手任務完成（孵化/首戰勝利/第一座燈塔，quest id 判定）+ 主人 `knightXp ≥ 300` → unlocked（完整版，工作線加成依 §2.6）。
  - 見習路線（guest）：龍達 juvenile + 見習任務鏈完成（八科各答對 ≥10、拜訪龍巢 ≥3 次）→ unlocked（見習版：斬擊加成固定 +10%、盾冷卻 1.5 倍、無工作線）。
  - 解鎖判定伺服器端於相關事件後重算（任務完成/workXp 同步/拜訪），前端只顯示進度；解鎖觸發登場演出旗標 `sylvieIntroSeen`。
- **戰鬥影響**：locked 時單龍戰鬥（敵 HP/傷害自動下修 30%、無盾無連攜）；unlocked 開啟雙人站位、守護之盾、連攜（§2.4/§2.8），家庭版與見習版數值差異如上，皆不影響進化/熟練度判定。
- **資料模型擴充**：SaveData 增 `player.role: 'owner'|'child'|'guest'`、`player.familyId?`、`dragon.decorations: string[]`、`nestVisibility`、`sparks: number`、`sylvieUnlock`（如上）；舊存檔遷移補預設（role 依既有判定、sylvieUnlock 由現有進度推導，主人預設 family 路線 progress）。
- **Action 擴充**：`visitNest(targetPlayerId, action)`、`getNestShowcase(playerId)`（依公開程度過濾）、`createChildProfile` / `bindFamilyDevice(code)` / `revokeFamilyDevice(deviceId)`（主人限定）、`getChildReport(childId)`（主人限定）、`getSylvieUnlockProgress()`。權限與封頂皆伺服器端驗證；edge test 涵蓋：訪客呼叫家庭 action 回 403、拜訪重送冪等、解鎖門檻臨界（knightXp 299/300）、小孩檔案讀主人報告回 403。

### 2.20 世界觀與年級區域（2026-12-24 定案，設定檔 WORLD.md）

- 世界觀/角色/塔主/NPC/文本/任務模板以 `WORLD.md` 為單一真相來源；content 資料檔（`src/content/`）欄位比照 WORLD.md §7 任務模板，台詞不寫死程式碼。
- 章節：每個年級四章，資料含 `grade`、`term`（first|winter|second|summer）、`place`；依日期推薦、不鎖定。道路全開；對手 `level` 大於小孩檔案年級顯示「困難」。未建設地點在全圖上為淡墨，不可進入。
- 題目池依區域年級切換（`data/questions/<subject>-grade<N>.json`；外部匯入另存 `<subject>-grade<N>-<來源>.json`，載入時合併同科同年級各檔），難度 1–3 自動微調；3、5 年級題庫優先（現有玩家），難度 2–3 為主。
- 五大塔主 Boss：國語/數學/英語/自然/社會各一，綜合題組 5–10 題、多階段、勝利點亮燈塔；塔主台詞（初見/引開話題/被問倒/說出真相/之後各 ≥3 句，WORLD §4）存 content 資料檔。
- 文本呈現：繁中；注音開關依小孩檔案（2–3 預設開、4 年級起預設關）是規劃，**還沒做**，存檔裡有這一格，畫面上沒有注音；長度依 WORLD.md §6.2；殘卷（閱讀測驗文本）分級依 §6.3，節點型別 `passage`。

### 2.21 電子小說互動頁面（劇情章節系統，2026-12-24 主人指定佈局）

定位：與 RPG 共用世界觀（WORLD.md）、角色與存檔的**互動式
電子小說**——讀劇情、做選擇、選擇影響親密度與結局分支，
章節解鎖與獎勵綁 RPG 進度。不是獨立遊戲，是「把主線劇情
寫成可讀可選的章節」，補足地圖探索放不下的敘事（希爾薇身世、
塔主說出真相後的生活、進化與解鎖演出）。里程碑 M11（ROADMAP）。

#### 章節結構

- **章節（chapter）**：一章一個故事弧，對應年級區域/燈塔/
  進化節點。例：序章「龍巢的蛋」、三年級上學期〈牆上的數字〉
  （3 年級）、五年級上學期〈第四十一頁〉（5 年級）、塔主交誼廳番外、古龍終章。
  章節清單頁顯示：標題、封面圖、解鎖狀態、閱讀進度、結局收集。
- **場景（scene）**：章節內單位，一個場景 = 一個背景 + 一組
  立繪站位 + 一串對話節點；場景切換有轉場（淡入/墨線展開）。
- **對話節點（node）**：旁白、角色台詞、選擇、條件跳轉、
  效果結算五種節點型別（見劇本格式）；節點以 id 連結成圖，
  不寫死順序陣列，分支與匯流皆可。
- **選擇分支**：每章 2–4 個關鍵選擇點（另有不影響結局的
  風味選擇），選項 2–3 個；選擇影響：
  - `bond` 親密度（±1–3，伺服器結算、每章每日封頂，防重讀刷分）
  - 角色好感旗標（如塔主好感、NPC 旗標）→ 後續章節台詞/
    支線解鎖
  - **結局分支**：每章 2–3 種結局（皆正向、無壞結局懲罰；
    差異在演出、獎勵裝飾與下一章開場台詞），結局收集記錄
    於存檔，可重讀收集其他結局。
- **無死路原則**：任何選擇都能讀完本章；條件不足的選項顯示
  鎖定與條件提示（如「親密度 50 解鎖」），不隱藏不卡關。

#### 劇本資料格式（content 資料檔，不寫死程式碼）

一章一檔 JSON（`src/content/story/<chapterId>.json`），
schema 由 Zod 定義、pre-commit 增量驗證（ARCHITECTURE
「內容管線」）。YAML 僅供寫作草稿，進 repo 前轉 JSON 定版。

```jsonc
{
  "chapterId": "ch00-prologue",
  "title": "龍巢的蛋",
  "gradeBand": [2, 7],               // 建議閱讀年級帶
  "unlock": { "type": "always" },    // 見下方解鎖條件
  "cover": "assets/story/ch00-cover.webp",
  "startNode": "n001",
  "nodes": {
    "n001": { "type": "narration", "scene": "dragon-nest",
              "text": "塔樓的龍巢裡，有一顆沉睡了好多年的蛋。",
              "next": "n002" },
    "n002": { "type": "line", "speaker": "sylvie", "expr": "gentle",
              "text": "小傢伙，今天也一起守護城堡吧。",
              "zhuyin": "（低年級注音欄位，可選）",
              "next": "n003" },
    "n003": { "type": "choice", "prompt": "蛋殼輕輕晃了一下，你要……",
              "options": [
                { "text": "輕輕摸摸蛋殼", "next": "n004",
                  "effects": [{ "kind": "bond", "delta": 2 }] },
                { "text": "唱一首搖籃曲", "next": "n005",
                  "effects": [{ "kind": "flag", "flag": "sang-lullaby" }] }
              ] },
    "n010": { "type": "branch",
              "if": { "flag": "sang-lullaby" },
              "then": "n011", "else": "n012" },
    "n099": { "type": "ending", "endingId": "warm-hatch",
              "title": "溫暖的孵化",
              "rewards": [{ "kind": "coins", "amount": 30 },
                          { "kind": "decoration", "id": "egg-shell-charm" }] }
  },
  "scenes": {
    "dragon-nest": { "background": "assets/scenes/dragon-nest.webp",
                     "actors": [{ "id": "sylvie", "pos": "left" },
                                { "id": "dragon", "pos": "right" }] }
  }
}
```

- 文本準則依 WORLD §6：繁中、一句 ≤30 字、一次 ≤3 句、
  注音開關依小孩檔案（`zhuyin` 欄位可選，缺漏時 UI 不顯示）。
- 節點 id 章內唯一；`next`/選項指向不存在節點 = schema
  驗證失敗擋 commit；不可達節點與無 ending 的路徑由
  內容驗證腳本警告（edge test 覆蓋）。
- 效果（effects/rewards）只宣告意圖，**結算一律 server action**
  驗證封頂與重複領取，前端不申報金額（AGENTS.md 準則）。

#### 立繪演出（表情差分）

- 角色立繪資產沿用 §2.8 管線與命名，新增表情差分：
  `sylvie-<expr>.webp`、`dragon-<stage>-<expr>.webp`、
  `npc-<id>-<expr>.webp`、`boss-<subject>-<expr>.webp`；
  表情集定版：`neutral|smile|gentle|surprised|sad|determined|sleepy`
  （小龍另加 `hungry|excited`），每角色先供 3–4 種常用，
  其餘隨章節補。資產上限同 §2.8（立繪 ≤300KB、背景 ≤500KB）。
- 演出：說話者立繪亮起+微放大、非說話者壓暗；進退場滑入；
  小龍呼吸搖曳、披風波紋、光塵粒子與城堡 space 一致；
  打字機文字效果可點按快轉；`prefers-reduced-motion` 改
  靜態切換。手機直式：背景全屏、立繪下半部、對話框底部，
  觸控 ≥48px，點按推進、長按快轉已讀。
- 閱讀輔助：自動播放（間隔可調）、回顧上一句、章節內
  「已讀跳過」；語音朗讀 v0.2 後評估（不假設 host 支援 TTS）。

#### 與 RPG 連動（解鎖與獎勵）

- **解鎖條件**（`unlock.type`）：`always`（序章）、
  `lighthouse`（點亮指定燈塔）、`quest`（完成指定任務）、
  `evolution`（龍達指定階段）、`sylvieUnlocked`（希爾薇
  解鎖後）、`bond`（親密度門檻）、`chapter`（讀完前章）。
  判定伺服器端以存檔為準；未解鎖章節顯示條件提示與
  「去冒險」捷徑（跳地圖/龍巢），不劇透內容。
- **獎勵**：首讀完成給金幣/食物/裝飾（結局獎勵，領取記錄
  `story.rewardsClaimed` 防重複）；重讀收集其他結局只給
  小額火花與收集記錄；選擇的 bond 影響每日封頂 +3。
- **反向連動**：劇情旗標可解鎖支線任務/NPC 台詞/交誼廳
  塔主閒聊；RPG 事件（進化、解鎖希爾薇、燈塔全亮）觸發
  新章節通知（龍巢與章節清單紅點，不跳彈窗打擾）。
- 雙成長線不變：劇情不給課業 XP、不推小龍進化（進化仍全綁
  課業），獎勵以裝飾與情感回饋為主，學科 gamify 主軸不動搖。

#### 閱讀進度存檔

- 存檔擴充（SaveData 遷移加入，舊存檔補預設）：
  `story: { chapters: Record<chapterId, { nodeId: string;
  flags: string[]; endingsSeen: string[]; completedAt?: string;
  readCount: number }>; rewardsClaimed: string[] }`。
- 進度寫 host DB（同 §2.17，rev 裁決）；中途離開回來從
  `nodeId` 續讀；跨裝置憑身分/訪客碼接續。旗標以章節為
  範圍加全域旗標（`story.globalFlags`）供跨章條件。
- 選擇效果在節點推進時即時送 server 結算（冪等鍵 =
  playerId+chapterId+nodeId+readCount），離線閱讀排入待送
  佇列、連線補送，封頂以伺服器收到日計算。

#### 訪客可讀

- 訪客（含公開複本）可讀已解鎖章節（依訪客自己存檔判定），
  選擇影響訪客自己的龍與旗標；不寫主人存檔、不領主人獎勵。
- 序章與第一章對訪客預設開放（分享頁的劇情入口）；
  主人專屬章節（如工作線番外）訪客不可見，UI 不顯示不洩漏。
- 公開複本進度不回同步（§2.17 定案），UI 明示；連接分享
  （方案 1）訪客讀的是原版、進度進其 player 列。

#### Action 擴充

`getStoryChapters(): { chapterId; title; unlocked; lockHint?;
progress?; endingsSeen }[]`、`startChapter(chapterId):
{ nodeId; flags }`、`advanceStory(chapterId, nodeId, choiceIndex?):
{ nextNodeId; effectsApplied; ending? }`（伺服器驗證節點
合法性與封頂，非法跳轉回錯誤）、`claimStoryReward(chapterId,
endingId)`。劇本本體為靜態 content 資產隨頁面 lazy load，
不經 action 傳輸全文。

#### 驗收（M11）

- 序章+3 年級主線章+5 年級主線章可完整讀完，所有分支
  無死路、每章 ≥2 結局可收集。
- 選擇 bond/旗標正確結算且重讀不刷分（封頂與冪等 edge test）。
- 中途離開續讀、跨裝置進度接續；訪客唯讀隔離（主人章節
  不可見、訪客選擇不寫主人存檔）。
- 劇本 schema 壞檔（斷鏈節點/缺 ending）pre-commit 攔截；
  表情差分資產符合大小上限、首屏 ≤2MB。

## 3. 資料模型

存檔單一物件（主人與訪客皆存 host 端 DB，拆表見 ARCHITECTURE「遊戲架構 DB」；API 組裝回傳，共用 schema）：

```ts
interface SaveData {
  version: 2;                     // v1 → v2 遷移見 src/save/schema.ts
  player: { name: string; grade: 2|3|4|5|6|7; coins: number; mapPos: { zone: string; at: [number, number] } | null };
  dragon: {
    name: string;
    stage: 'egg'|'hatchling'|'juvenile'|'young'|'adult'|'ancient';
    look: string;                 // 外觀 id，見 src/engine/breath.ts
    breaths: Breath[];            // 已喚起的氣息
    needs: { hunger: number; energy: number; mood: number; bond: number };
    xp: number;
    location: RoomSlug;
    locationSince: string;        // ISO8601 +08:00
    sleeping: boolean;
    lastTick: string;
    lastAction: string;           // 最近行為台詞
    actionCount: number;
  };
  sylvie: { knightXp: number; battleXp: number; level: number; skills: string[] };
  progress: {
    subjects: Record<Subject, { answered: number; correct: number; mastery: number; unitsDone: string[] }>;
    dailyStudy: { date: string; answered: number; correct: number }[];  // 家長報告近7日
    lighthouses: number;
    questsDone: string[];
    mapUnlocked: string[];
    wrongBook: string[];          // 題目 id
    seen: Record<string, number>; // 每題答對次數，重複題 XP 遞減（1、1/2、1/4）
    story: Record<string, { beat: number; at: string | null; ending: string | null }>;
    flags: string[]; restored: string[]; surveyed: string[]; walked: [number, number][];
  };
  inventory: { item: string; count: number }[];
  visitorLog: { nickname: string; action: string; at: string }[];
  workXpLog: { date: string; source: string; xp: number }[];
  daily: { date: string; careXp: number; petBond: number; practiced: string[] };  // 每日封頂計數，臺北時間換日
  settings: { sound: boolean; reducedMotion: boolean; zhuyin: boolean; time: 'standard'|'relaxed'|'off';
    visitor?: { sparkDailyCap: number; sparkPerVisitorCap: number;
                leaderboardPublic: boolean; allowGuestSave: boolean } };  // 主人存檔限定
  sync: { rev: number; updatedAt: string; deviceId: string };  // 對應 DB saves 列，寫入帶 baseRev 裁決，見 §2.17
}
```

- `Subject = 'chinese'|'math'|'english'|'science'|'social'|'art'|'health'|'integrated'`。
- 存檔遷移：`version` 遞增必附遷移函數與 smoke test，舊存檔不得遺失。
- 每日封頂計數以 Asia/Taipei 日期為界，存於伺服器端計數表，不信任前端時間。
- 地圖探索擴充欄位（v1.1 存檔遷移加入，舊存檔以預設值補齊）：`player { hp, maxHp, level, xp, skills[], mapPos {zone,x,y} }`、`exploredCells: Record<zone, string[]>`、`landmarksDone: string[]`、`teleportsUnlocked: string[]`、`quests: Record<id, {state, progress}>`、`equipment { sylvie:{...}, dragon:{...} }`、`achievementsDone: {id, at}[]`。

## 4. 題庫管線

- 格式：每學科一年級一檔 JSON（`src/questions/<subject>-g<grade>.json`），schema 見 ARCHITECTURE.md；每題必附 `explanation`，`status: draft|published`，draft 不進遊戲。
- 題目欄位補強：`curriculumRef`（領綱學習內容條目編號）、`unit`、`type: choice|fill|match|order`、`difficulty: 1|2|3`。
- 管線：自編/改寫 → JSON schema 驗證（pre-commit 增量驗證變更檔）→ 人工/agent 校對正確性（數學自然題可驗算）→ `published`。授權原則依 AGENTS.md：不複製他人題目/美術，疑慮標記 `docs/license-notes.md`。
- 2–3 年級題目附注音欄位 `zhuyin`，UI 可開關；語音讀題 v0.2。

## 5. API / Action 介面

龍巢 space 與遊戲共用以下 action（TS 型別為契約，跨模組先定版）：

```ts
// 查詢（唯讀）
getDragonSummary(): { name; stage; look; needs; xp; level; lastAction }
getDragonLocation(room: RoomSlug): { here: boolean }        // 不揭曉實際位置
getEvolutionProgress(): { stage; nextStage; conditions: {label; current; target}[] }
getSubjectProgress(): Record<Subject, { answered; correct; mastery: number }>

// 互動（寫入，含每日封頂與防刷）
feedDragon(actor: 'owner'|'visitor', nickname?): { needs; xpGained }
playWithDragon(actor, nickname?): { needs; xpGained }
trainDragon(actor): { needs; xpGained }
sleepDragon(): { sleeping: true }
guessRoom(room: RoomSlug): { found: boolean; reward?: { xp; bond } }  // 找到領獎，每趟一次
answerQuestion(questionId: string, answer: number|string): { correct; explanation; xpGained; damage? }
submitMiniGame(game: 'coins'|'memory', score: number, actor): { coins; xpGained }

// 系統（排程/內部）
tickDragon(): { needs; behavior: string; line: string; locationChanged: boolean }  // 每30分鐘
syncWorkXp(): { xpGained: number; sources: string[] }        // 每2小時讀各房摘要
```

- 所有寫入 action 伺服器端驗證封頂與狀態（如睡眠中拒絕餵食回 `error: 'sleeping'`），前端不自行計算獎勵。
- 訪客呼叫僅允許標示 actor 的互動類與小遊戲/每日題，其餘回 403。
- 地圖探索 action（主人與訪客皆寫 host DB，以 playerId 隔離；離線時寫 localStorage 快取佇列、連線補送）：`saveMapPos(zone,x,y)`、`unlockTeleport(id)`、`completeLandmark(id)`、`questAction(id, 'accept'|'progress'|'complete')`、`buyItem(itemId)` / `sellItem(itemId)` / `useItem(itemId)`、`equipItem(slot, itemId)`、`learnSkill(skillId)`、`battleResult(enemyId, 'win'|'retreat'|'fail', rewards)`——獎勵一律伺服器端依掉落表結算，前端不自行申報金額。
- 訪客存檔/同步 action（§2.17）：`createGuestCode(): { code }`（為 DB guest player 產碼，存雜湊）、`loadGuestSave(code): { save; rev }`（憑碼綁定並讀 DB 存檔）、`syncGuestSave(code, baseRev, save): { rev } | { conflict: { serverRev; summary } }`、`contributeSpark(visitorId, action, idempotencyKey): { sparks; cappedToday: boolean }`、`getSparkLeaderboard(): { nickname; sparks }[] | null`（主人未公開回 null）。存檔碼伺服器僅存雜湊，錯誤碼回 404 不洩漏存在與否；同步衝突不自動合併，待玩家二選一後以選定份 `rev+1` 寫入。

## 6. 開發與測試原則

- 語言：TypeScript 全棧；Python 原型僅作規格參考，不再維護。
- **不跑 CI**；品質把關在本地 **pre-commit**：只跑**增量**檢查（變更檔案的 typecheck/lint/題庫 schema 驗證），不跑全量。
- **不寫 unit test**；測試以 **edge case + smoke test** 為主：存檔遷移、需求衰減邊界（離線長假、封頂、睡眠狀態）、進化條件臨界、訪客權限、題庫 schema 壞檔攔截。Smoke：遊戲可啟動、餵食→答題→進化展示主流程可走完。
- 手機優先、觸控操作、尊重 `prefers-reduced-motion`；美術維持城堡風格（`~/workspace/sylvie-art-style-prompt.md`）。

## 7. 里程碑與驗收標準

| 里程碑 | 驗收標準 |
|---|---|
| M1 養成核心 | 需求衰減/互動/睡眠正確結算（含離線）；龍巢頁即時顯示；tick 排程運作 |
| M2 漫遊找龍 | 八房查詢正確、不洩漏位置、找到獎勵每趟一次、每日首次加倍 |
| M3 學科試玩 | 數學+國語各年級 30–50 題 published；全屏雙人戰鬥畫面（希爾薇斬擊/格擋、小龍龍息、失名者受擊演出）可用；解說/錯題本；難度自動調整；MVP 資產集齊備且符合 §2.8 效能上限 |
| M4 進化樹 | 六階段三分支展示與條件進度正確；進化動畫觸發 |
| M5 訪客幫養 | 公開連結訪客可餵食陪玩答每日題；權限隔離；友誼火花累計 |
| M6 工作 XP | 各房摘要換算寫入、每日封頂、龍巢顯示來源 |
| M7 地圖探索最小版 | 虛擬搖桿+鍵盤移動、城堡區與數學/國語兩區、迷霧、小地圖、明雷遇敵銜接戰鬥、回城/失敗回龍巢 |
| M8 RPG 系統 | HP/MP、道具背包、商店金幣、裝備、主線/支線/每日任務、NPC 對話、存檔點 |
| M9 技能與成就 | 希爾薇技能樹三系、小龍探索技能、成就牆、訪客完整遊玩與分享頁 OG/效能達標 |
| M10 訪客存檔同步 | host DB 存檔+訪客碼跨裝置同步可用；衝突二選一與還原；友誼火花回報封頂與主人設定（上限/排行榜開關）生效；帳號綁定（第 3 級）待主人核准登入服務後另排 |
| M11 電子小說 | 劇情章節系統（§2.21）：序章+3/5 年級主線章、分支選擇影響親密度與結局、立繪表情差分、閱讀進度存檔、訪客可讀；佈局見 ROADMAP |
| v0.2 | 英語自然區、Boss 燈塔全區、題庫 100 題/科/級 |

每里程碑完成定義：功能可用 + edge/smoke test 通過 + PR 說明附測試結果（UI 附截圖）。

## 8. Python Daemon → TS 移植規格

原 `pet.py` 行為引擎 1:1 移植至 `src/engine/dragon.ts`（草稿 code 已落地，daemon CLI 在 `daemon/pet.ts`），數值不變：

- 行為表八項（覓食/打盹/撒嬌/探險/發呆/搞怪/巡邏/想你）：基礎權重、需求修正、台詞池、效果值照原表，台詞改小龍口吻（原表為通用寵物，移植時改寫並擴充每行為 ≥4 句）。
- 需求修正函數：`hunger_low`（hunger<35 → ×3，否則 ×0.3）、`energy_low`（energy<35 → ×3 / ×0.3）、`energy_high`（energy>65 → ×2 / ×0.4）、`bond_high`（×(0.5 + bond/50)）。
- 反射抽選：20% 純亂數均勻抽（搞怪）、80% 依權重×修正抽選；效果套用後 clamp 0–100（下限保護 5 見 §2.1，僅衰減適用，行為效果可至 0 以上任意值但不低於 0）。
- Tick：原 daemon 每 1800 秒；TS 版改排程 action `tickDragon` 每 30 分鐘，結算時間差衰減 → 抽行為 → 決定漫遊換房（§2.3，原型無此項，新增）→ 寫 log（DB 表 `dragon_log`，取代 pet.log）。
- CLI 對應：`status/feed/play/name` → §5 action；`state.json` 既有狀態（小龍、小龍、需求值、bond）遷移為初始存檔，不重置。
- 未來 CPU 小模型反射台詞：介面預留 `reflexLine(behavior, needs): Promise<string>`，預設回台詞池，換模型不動行為引擎。
