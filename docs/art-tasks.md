# 美術任務單（給 Codex 或其他繪圖 agent）

分工（2026-12-24 主人指示）：**Codex 主力產圖；Claude 主力程式與文字；Muse 裝進 space。**
故事背景見 `WORLD.md` §3、§4、§9，本檔只列要畫什麼、怎麼交。

> **2026-12-25：新的分工單在 `docs/codex-tasks.md`，風格以 `docs/style.md`（中古世紀奇幻）為準。** 本檔保留圖檔規格與 A 組畫布比例；先前交件的紙鳶（`foes/paper-kite-*`）、門獅（`foes/gate-lion-*`）是東方造型，已停用，由羊皮飛龍與石像鬼接替。

## 開始前

1. 每次開工先 `git fetch` 並讀最新的本檔（`main`），從「現在要做」由上往下做，做完一組就推一次。
2. 風格參考：已驗收的 `assets/portraits/`、`assets/foes/`，以及身高基準 `assets/ref/sylvie-dragon-scale.webp`。
   `assets/ref/fog-generals-ref.jpg`、`kingdom-map-ref.jpg` 已停用，不要參考。
3. 先做角色立繪、失名者與章節插圖。地圖（`assets/maps/`）已有程式繪製的可用版本，要精修請見文末「地圖精修」。

## 交件規格

- 分支 `agent/codex/art-<批次>`（繼續用 `agent/codex/art-millstone` 也可以），推上後由 Claude 檢查與合併。
- commit 的作者名稱與信箱請用匿名設定（例如 GitHub 的 noreply 信箱），不要出現真實機構或個人資訊。
- 立繪：WebP、**真正的透明背景**（不是畫出來的棋盤格）、長邊 1024px、≤300KB。插圖：WebP、1080×1440、≤500KB。
- 以**原始二進位** commit，不可存成 base64 文字。`file <檔名>` 應顯示 `RIFF ... Web/P image`。
- 在 `assets/MANIFEST.md` 登記尺寸、位元組、SHA-256、使用工具與 prompt。
- 同一角色的多張圖，臉型、髮型、服裝配色必須一致；漂移就重做。
- 圖中不可有文字、簽名、浮水印；不可模仿在世畫家或特定作品的風格，不可使用真人照片。

## 共同 prompt

> semi-realistic anime fantasy illustration, adult proportions about 7.5 heads tall, cinematic rim light, refined costume detail, muted palette of deep navy, silver, crimson and antique gold, quiet literary mood, clean silhouette, transparent background, no text, no watermark, not chibi

## 進度

| 狀態 | 項目 |
|---|---|
| ✅ 已驗收 | 希爾薇 5 表情、幼龍 4 表情、湯瑪 2 表情、石牛魔像失名／復名（門獅與紙鳶曾驗收，已停用）、石磨鎮戰鬥背景、希爾薇與龍六階段身高設定稿、A 組全部主角動作、六隻失名者各三姿勢、12 件裝備與用品圖 |
| 🔨 **現在要做** | 看 `docs/codex-tasks.md`：C8 小說頁插圖、C2 第二批失名者、C3 小地圖立牌、C6 人物立繪 |
| 💬 等主人決定 | 學科屬性進化圖鑑（`agent/codex/art-lineages`）：配套設計見 [`elements.md`](elements.md)。目前維持火焰、星辰、守護三分支，先不要畫各屬性的正式圖 |

## 現在要做

### 等身戰鬥的共同規格（A、B 組適用）

戰鬥改成**全身等比例、左右對戰**：希爾薇與幼龍在左、面向右；對手在右、面向左。
畫面約 390 × 380，題目在下方。版面與規則見 `docs/battle.md`。

```
┌────────────────────────┐
│ 隊伍 HP      石磨鎮□磨之牛 │
│                        │
│   希爾薇          石牛   │   ← 都看得到腳，站在同一條地面線
│  1.60 m         1.60 m  │
│      幼龍 0.70 m        │
└────────────────────────┘
```

- **同一角色的所有動作用同一張畫布大小、同一個比例、同一個腳底位置**，換圖時才不會跳動或忽大忽小：
  | 對象 | 畫布 | 比例 | 腳底中心 |
  |---|---|---|---|
  | 希爾薇（1.60 公尺） | 1200 × 1024 | 站立高 850 px（1 公尺＝531 px） | (480, 992) |
  | 幼龍 | 1200 × 1024 | 1 公尺＝1000 px（站立高 700 px） | (480, 992) |
  | 對手 | 沿用該對手 `-blank.webp` 的畫布 | 與 `-blank` 相同 | 與 `-blank` 相同 |
- 全身入鏡，頭、腳、劍尖、翅膀、尾巴都不可被裁切。3/4 側面，看得到臉。
- WebP 真透明背景，每張 ≤250KB。**不要畫地面影子、殘影、刀光、火焰**，特效由程式加上。
- 主光從左上方來，配合 `battle/millstone-dawn.webp` 的晨光。
- 服裝、髮飾、臉以 `portraits/sylvie-neutral.webp` 為準；幼龍以 `portraits/dragon-neutral.webp` 為準。
- 受傷的動作是踉蹌或皺眉，不畫血與傷口。

### A 組：等身戰鬥主角（最優先，請先交第 1 張確認）

| # | 檔名（`assets/`） | 動作 |
|---|---|---|
| 1 | `battle/actors/sylvie-idle.webp` | 面向右，拔劍備戰，重心微低，劍尖斜指地面，披風自然垂下 |
| 2 | `battle/actors/sylvie-attack.webp` | 面向右，跨步揮出一劍，披風揚起 |
| 3 | `battle/actors/sylvie-guard.webp` | 面向右，橫劍格擋，另一手護住身後 |
| 4 | `battle/actors/sylvie-hurt.webp` | 面向右，被震退半步，仍握著劍 |
| 5 | `battle/actors/dragon-idle.webp` | 面向右，四腳站立，翅膀半收，抬頭專注 |
| 6 | `battle/actors/dragon-breath.webp` | 面向右，前傾張口、翅膀張開（火焰由程式畫） |
| 7 | `battle/actors/dragon-hurt.webp` | 面向右，縮起脖子、耳朵後貼 |
| 8 | `battle/actors/juvenile-idle.webp`、`juvenile-breath.webp` | 少年龍，1200 × 1024、1 公尺＝560 px（站立高 840 px），其餘同幼龍。`main` 上的 idle 是從設定稿裁出的暫用圖 |

`main` 裡的 `dragon-idle.webp`、`juvenile-idle.webp` 是從設定稿裁出的暫用圖，解析度較低，請用同檔名覆蓋。畫布與腳底位置可以直接對照這兩張。

希爾薇 prompt（接在共同 prompt 後）：

> full body from head to boots, three-quarter side view facing right, silver-haired knight in engraved silver armor over navy dress, crimson cloak with gold embroidery, red ribbon and gold flower ornament, longsword drawn, feet planted on an invisible ground line, no shadow, no motion effects

### B 組：對手的動作

| 檔名 | 內容 |
|---|---|
| `foes/stone-ox-charge.webp` | 石牛魔像蓄力：低頭、前蹄刨地。其餘與 `stone-ox-blank` 相同 |
| `foes/parchment-wyvern-charge.webp` | 羊皮飛龍蓄力：雙翼高舉，準備俯衝 |
| `foes/gate-gargoyle-charge.webp` | 石像鬼蓄力：張開雙翼，前身壓低 |
| `foes/parchment-wyvern-restored.webp` | 羊皮飛龍完整版：同姿勢，紙面與藤蔓邊飾補齊 |
| `foes/gate-gargoyle-restored.webp` | 石像鬼完整版：同姿勢，石雕補齊，神情安靜 |

身高（程式依此縮放）：石牛魔像 1.6 公尺、石像鬼 1.9 公尺、羊皮飛龍翼展 1.6 公尺。

### C 組：地圖上的小人與房子

| 檔名 | 內容 | 規格 |
|---|---|---|
| `map/player.webp` | 補頁人：約十歲、性別不明顯的孩子，黃褐斗篷、行囊、抱著一本書 | 全身 3/4 正面，512×768 透明；縮到 64px 高仍看得清楚 |
| `map/dragon.webp`、`map/thomas.webp`、`map/rose.webp`、`map/boy.webp` | 幼龍、湯瑪、蘿絲（三十多歲的磨坊女兒）、小布（八歲男孩） | 同上，五張比例與光源一致 |
| `portraits/rose-neutral.webp`、`portraits/boy-neutral.webp` | 蘿絲、小布的對話立繪 | 立繪規格 |
| `map/granary.webp`、`map/mill.webp`、`map/house.webp` | 糧倉、停轉的磨坊、民宅（石砌底、木桁架、陡屋頂）；正面略俯視，糧倉牆面留白（文字由程式寫上） | 透明，寬 1200／864／640px |
| `scenes/ch-g3-millstone-cover.webp` | P0 第 6 項插圖 | 插圖規格 |

之後的龍成長階段（少年龍以上）與其他城鎮，等前三組驗收後再開。

## P0：〈牆上的數字〉（三年級上學期）

| # | 檔名（`assets/`） | 內容 | 張數 |
|---|---|---|---|
| 1 | `portraits/sylvie-neutral.webp` | 希爾薇半身，直視玩家，平靜 ✅ 已驗收，後續以此圖為準 | 1 |
| 2 | `portraits/sylvie-{gentle,determined,surprised,sad}.webp` | 同一姿勢，只換表情與頭部角度 | 4 |
| 3 | `portraits/dragon-{neutral,excited,sad,hungry}.webp` | 銀白幼龍半身，緋紅小披風，不作大頭 Q 版 | 4 |
| 4 | `portraits/thomas-{neutral,moved}.webp` | 湯瑪：七十歲左右的守倉人，手指沾滿乾掉的墨，舊圍裙，提一桶墨 | 2 |
| 5 | `foes/stone-ox-blank.webp`、`foes/stone-ox-restored.webp` | 拉磨的石牛魔像：半身已成空白的羊皮紙、邊緣只剩墨線；復名後是安靜的石像 | 2 |
| 6 | `scenes/ch-g3-millstone-cover.webp` | 直式插圖：清晨，老人在巨大糧倉牆前描字，孩子、騎士與幼龍站在遠處 | 1 |

石牛魔像 prompt：

> a massive weathered stone ox statue that once turned a mill, half of its body fading into blank parchment with only thin ink outlines remaining, broken yoke, frightened rather than fierce, solemn, dust in dawn light

## P1：〈第四十一頁〉（五年級上學期）

| 檔名 | 內容 |
|---|---|
| `portraits/glenn-{neutral,weary,exposed}.webp` | 葛蘭：五十餘歲的司庫大人，寬肩、深色厚羊毛斗篷、腰間一串舊鑰匙，端著一碗熱湯；和善而疲倦 |
| `foes/straw-guard-{blank,restored}.webp` | 守著空穀窖的稻草騎士 |
| `scenes/ch-g5-granary-cover.webp` | 山腹裡空無一物的巨大穀窖，只有一張書桌和一盞燭燈 |

## P2：其餘四位塔主

每人三張：`-neutral`（受人敬重的樣子）、`-weary`（獨處時）、`-exposed`（被問倒時）。
他們不是反派，不畫邪惡表情、鎧甲尖刺或黑色氣場。

| 檔名開頭 | 人物 | 描述 |
|---|---|---|
| `portraits/cyrus` | 賽勒斯，大書記，七十餘歲，男 | `elderly royal scribe in layered dark scholar robes with silver trim, long white hair tied back, ink-stained fingertips, courteous and precise` |
| `portraits/elaine` | 伊蓮，星象師，四十餘歲，女 | `astronomer in midnight blue robes with faded constellation embroidery, brass astrolabe at her belt, wind-tangled dark hair, polite smile that does not reach her eyes` |
| `portraits/maree` | 瑪芮，燈語者，五十餘歲，女 | `sea-born lantern-signaler in a weathered navy hooded wool cloak, holding an unlit iron signal lantern, sun-lined face, distant guarded gaze` |
| `portraits/rhodes` | 羅德，東境元帥，六十餘歲，男 | `veteran marshal of the eastern march in worn plain medieval armor and a mended crimson cloak, folded old map in his hand, boots worn through, upright posture, exhausted eyes` |

## 地圖精修（選做，排在 P0 之後）

- 底稿：`assets/maps/kingdom.webp`（全貌）與 `assets/maps/kingdom/`（4 × 4 塊，行走用）。
- **只能加質感**：紙張紋理、水彩暈染、山林筆觸。海岸線、河道、道路、地點與文字的位置一律不可移動，
  因為碰撞與座標是依底稿計算的；文字請保留原圖，不要讓繪圖模型重寫中文。
- 先交一塊（建議 `11.webp`，長明城西北）確認能與相鄰的塊無縫接合，再做其他塊。
