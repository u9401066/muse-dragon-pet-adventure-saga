# C3 穀窖、港口與室內立牌

本批含 14 張透明 WebP，對應主線 `46ac2c3` 的地圖和任務共 36 個物件。尚待 Claude 接入 [props.ts](../../src/ui/world/props.ts) 的 `SHEETS`。保留原本碰撞格、互動點和程式繪圖備援。

## 預覽與對照

下表以 25% 顯示。每公尺 128 原圖像素，縮圖每格 48 像素，原點沿用底部中央 `(0.5, 0.97)`。陶罐架請登記為 `shelf`，`bookshelf` 是書架。

| 預覽 | 地圖鍵 | 檔名 | 顯示寬 × 高 | 出現次數 |
|---|---|---|---:|---:|
| <img src="prop-bin.webp" width="144" alt="空倉格"> | `bin` | `prop-bin.webp` | 144 × 129 | 6 |
| <img src="prop-stone-wall.webp" width="96" alt="乾砌石牆"> | `stone-wall` | `prop-stone-wall.webp` | 96 × 38 | 3 |
| <img src="prop-dead-tree.webp" width="86" alt="枯樹"> | `dead-tree` | `prop-dead-tree.webp` | 86 × 98 | 2 |
| <img src="prop-boat-hull.webp" width="120" alt="架在岸上的小船"> | `boat-hull` | `prop-boat-hull.webp` | 120 × 105 | 2 |
| <img src="prop-net.webp" width="86" alt="漁網"> | `net` | `prop-net.webp` | 86 × 77 | 1 |
| <img src="prop-fishrack.webp" width="90" alt="曬魚架"> | `fishrack` | `prop-fishrack.webp` | 90 × 71 | 1 |
| <img src="prop-anchor.webp" width="47" alt="舊船錨"> | `anchor` | `prop-anchor.webp` | 47 × 58 | 1 |
| <img src="in-shelf-jars.webp" width="47" alt="陶罐架"> | `shelf` | `in-shelf-jars.webp` | 47 × 62 | 4 |
| <img src="in-table-bread.webp" width="91" alt="矮桌和麥餅"> | `table-bread` | `in-table-bread.webp` | 91 × 58 | 2 |
| <img src="in-candles.webp" width="34" alt="三叉燭臺"> | `candles` | `in-candles.webp` | 34 × 69 | 3 |
| <img src="in-tally.webp" width="44" alt="刻痕石板"> | `tally` | `in-tally.webp` | 44 × 59 | 6 |
| <img src="in-spindle.webp" width="47" alt="紡車與紡錘"> | `spindle` | `in-spindle.webp` | 47 × 49 | 1 |
| <img src="in-brushes.webp" width="29" alt="一罐刷子"> | `brushes` | `in-brushes.webp` | 29 × 35 | 1 |
| <img src="in-measure-box.webp" width="32" alt="方斗"> | `measure-box` | `in-measure-box.webp` | 32 × 33 | 3 |

## 燭光與實走驗收

- [ZoneScene.place](../../src/ui/world/ZoneScene.ts) 會將一般物件上移 3 個地圖像素，火光仍以占格下緣中央為原點。這裡已計入位移，沿用原本光暈半徑。矮桌左燭焰心在原圖約 (61, 25)，用 `fire: [-30, 53, 90]`。三叉燭臺中央燭焰心約 (67, 23)，用 `fire: [0, 64, 130]`。
- 無聲穀窖的 `bin-3` 沿用正中下緣的地窖入口。沿六個倉格之間的走道走一遍，檢查角色到後排時前景淡出。枯樹的枝條及盤根橫跨相鄰格，碰撞仍為樹幹一格。
- 小船出自 [不肯賣的船](../../src/content/quests/q3-unsold-boat.json)，任務前後分別檢查 `new-boat` 和 `soup-boat`。雷痕崖的 `wall-low` 放在東西兩段石牆之間，三段各寬兩格。

## 劇情共用圖

同一個地圖鍵目前會共用一張圖。後續若要讓劇情物件各有造型，建議先拆出 `measure-box` 的針線籃與大秤、`tally` 的炭筆畫、木牌與紅毛線，以及 `candles` 的米菈油燈和觀星紅罩燭。三燈港的漂流木暫與雷痕崖的枯樹共用。石牆三段目前等高，中段的矮牆與東段的倒扣杯子可另畫。刷罐和陶罐架是縮圖示意，數量以對話為準。
