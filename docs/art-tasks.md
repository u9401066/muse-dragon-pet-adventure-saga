# 美術任務單（給 Codex 或其他繪圖 agent）

分工（2026-12-24 主人指示）：**Codex 主力產圖；Claude 主力程式與文字；Muse 裝進 space。**
故事背景見 `WORLD.md` §3、§4、§9，本檔只列要畫什麼、怎麼交。

## 開始前

1. 請先只做 **P0 第 1 項**的一張圖，確認風格與透明背景正確，再做其餘項目。
2. 風格參考：希爾薇 `assets/ref/sylvie-ref.jpg`、幼龍 `assets/ref/dragon-evolution-ref.jpg`。
   `assets/ref/fog-generals-ref.jpg`、`kingdom-map-ref.jpg` 已停用，不要參考。
3. 先做角色立繪、失銘者與章節插圖。地圖（`assets/maps/`）已有程式繪製的可用版本，要精修請見文末「地圖精修」。

## 交件規格

- 分支 `agent/codex/art-<批次>`，推上後由 Claude 檢查與合併。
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
| ✅ 已驗收並用在遊戲裡 | 希爾薇 5 表情、幼龍 4 表情、湯瑪 2 表情、石牛失銘／復原、門獅與紙鳶失銘、石磨鎮戰鬥背景 |
| **下一批（請先做）** | 見下方「下一批」 |

### 下一批：讓石磨鎮風格一致

| 檔名 | 內容 | 規格 |
|---|---|---|
| `foes/gate-lion-restored.webp`、`foes/paper-kite-restored.webp` | 與失銘版**同姿勢、同大小**的完整版本 | 立繪規格 |
| `map/player.webp` | 小地圖上的補頁人：約十歲、性別不明顯的孩子，黃褐外套、背包、抱著一本書 | 全身 3/4 正面，512×768 透明；縮到 64px 高仍看得清楚 |
| `map/dragon.webp`、`map/thomas.webp`、`map/rose.webp`、`map/boy.webp` | 同一組的幼龍、湯瑪、蘿絲（三十多歲的磨坊女兒）、小布（八歲男孩） | 同上，五張人物比例與光源一致 |
| `portraits/rose-neutral.webp`、`portraits/boy-neutral.webp` | 蘿絲、小布的對話立繪 | 立繪規格 |
| `map/granary.webp`、`map/mill.webp`、`map/house.webp` | 糧倉、停轉的磨坊、民宅；正面略俯視，糧倉牆面留白（文字由程式寫上） | 透明，寬 1200／864／640px |
| `scenes/ch-g3-millstone-cover.webp` | P0 第 6 項插圖 | 插圖規格 |

## P0：〈牆上的數字〉（三年級上學期）

| # | 檔名（`assets/`） | 內容 | 張數 |
|---|---|---|---|
| 1 | `portraits/sylvie-neutral.webp` | 希爾薇半身，直視玩家，平靜 ✅ 已驗收，後續以此圖為準 | 1 |
| 2 | `portraits/sylvie-{gentle,determined,surprised,sad}.webp` | 同一姿勢，只換表情與頭部角度 | 4 |
| 3 | `portraits/dragon-{neutral,excited,sad,hungry}.webp` | 銀白幼龍半身，緋紅小披風，不作大頭 Q 版 | 4 |
| 4 | `portraits/thomas-{neutral,moved}.webp` | 湯瑪：七十歲左右的守倉人，手指沾滿乾掉的墨，舊圍裙，提一桶墨 | 2 |
| 5 | `foes/stone-ox-blank.webp`、`foes/stone-ox-restored.webp` | 拉磨的石牛：半身已成空白的紙、邊緣只剩墨線；復原後是安靜的石像 | 2 |
| 6 | `scenes/ch-g3-millstone-cover.webp` | 直式插圖：清晨，老人在巨大糧倉牆前描字，孩子、騎士與幼龍站在遠處 | 1 |

石牛 prompt：

> a massive weathered stone ox statue that once turned a mill, half of its body fading into blank parchment with only thin ink outlines remaining, broken yoke, frightened rather than fierce, solemn, dust in dawn light

## P1：〈第四十一頁〉（五年級上學期）

| 檔名 | 內容 |
|---|---|
| `portraits/glenn-{neutral,weary,exposed}.webp` | 葛蘭：五十餘歲的司庫長，寬肩、深色厚外套、腰間一串舊鑰匙，端著一碗熱湯；和善而疲倦 |
| `foes/straw-guard-{blank,restored}.webp` | 守著空倉的稻草衛士 |
| `scenes/ch-g5-granary-cover.webp` | 山腹裡空無一物的巨大糧倉，只有一張書桌和一盞燈 |

## P2：其餘四位塔主

每人三張：`-neutral`（受人敬重的樣子）、`-weary`（獨處時）、`-exposed`（被問倒時）。
他們不是反派，不畫邪惡表情、鎧甲尖刺或黑色氣場。

| 檔名開頭 | 人物 | 描述 |
|---|---|---|
| `portraits/cyrus` | 賽勒斯，書記長，七十餘歲，男 | `elderly royal scribe in layered dark scholar robes with silver trim, long white hair tied back, ink-stained fingertips, courteous and precise` |
| `portraits/elaine` | 伊蓮，觀測長，四十餘歲，女 | `astronomer in midnight blue robes with faded constellation embroidery, brass sextant at her belt, wind-tangled dark hair, polite smile that does not reach her eyes` |
| `portraits/maree` | 瑪芮，通譯官，五十餘歲，女 | `sea-born interpreter in a weathered navy greatcoat, holding an unlit brass signal lantern, sun-lined face, distant guarded gaze` |
| `portraits/rhodes` | 羅德，將軍，六十餘歲，男 | `veteran border general in worn plain armor and a mended crimson cloak, folded old map in his hand, boots worn through, upright posture, exhausted eyes` |

## 地圖精修（選做，排在 P0 之後）

- 底稿：`assets/maps/kingdom.webp`（全貌）與 `assets/maps/kingdom/`（4 × 4 塊，行走用）。
- **只能加質感**：紙張紋理、水彩暈染、山林筆觸。海岸線、河道、道路、地點與文字的位置一律不可移動，
  因為碰撞與座標是依底稿計算的；文字請保留原圖，不要讓繪圖模型重寫中文。
- 先交一塊（建議 `11.webp`，長明城西北）確認能與相鄰的塊無縫接合，再做其他塊。
