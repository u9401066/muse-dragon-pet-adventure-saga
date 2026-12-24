# Codex 分工單：可以同時進行的工作包

2026-12-25。每一包互不修改對方的檔案，**可以各派一個 subagent**，各用一條分支 `agent/codex/<包名>`。
開工前先讀 `docs/style.md`，畫人物與插圖前請讀 `src/content/story/` 裡對應的劇本（中古世紀奇幻，全作最高風格準則）。交件由 Claude 檢查後合併，請不要直接推 `main`。
Git 名稱與信箱用匿名設定；commit 用繁體中文；圖檔規格見 `docs/art-tasks.md` 的「交件規格」。

**整部作品要畫什麼，看 [`production-list.md`](production-list.md)**（怪物、塔主、場景、人物四張總表，分七批）。本檔是目前這一批的細節。

| 包 | 內容 | 可以改的檔案 | 優先 |
|---|---|---|---|
| ~~C1 戰鬥主角動作~~ | ✅ 已收下並接進遊戲：希爾薇 4 動作、幼龍 3、少年龍 3 | — | 完成 |
| **C2 失名者（長期）** | 九隻新怪 ✅ 已收下（含 `net-crab`、`half-thunderbird`、`cairn-hound`）。**還有 21 種，見 [`monster-list.md`](monster-list.md)**，接著畫兩章新場景要用的 `lost-courier-horse`、`tankard-imp`、書蠹 `bookworm` | `assets/foes/**`、`foes.json`、`bestiary.md` | 1 |
| **C3 小地圖補件** | 整套與 15 件物件 ✅ 已接進遊戲。**新的補件清單見 [`map-art-list.md`](map-art-list.md) C 節** | `assets/map/**` | 2 |
| **C4 戰鬥手感與平衡** | 十五種破綻、五種龍息演出 ✅ 已收下。接著依試玩回饋調數值；「營火夜談」（落敗後）見 [`play-ideas.md`](play-ideas.md)，**等主人決定再動工** | `src/engine/{duel,battle}.ts`、`src/ui/BattlePanel.tsx`、`src/ui/battle.css`、`src/ui/world/BattleScene.ts`、`tests/duel.smoke.ts` | 2 |
| ~~C5 裝備與用品圖~~ | ✅ 12 件已收下並接進遊戲。只剩重畫 2 件，見 C5 小節 | `assets/items/**` | 3 |
| **C10 人物設定圖** | `bart`、`glenn` ✅ 通過，**可以畫其餘的人**，三燈港、雷痕崖優先，見 [`npc-list.md`](npc-list.md)。立繪、立牌與插圖都以它為準 | `assets/ref/npc-*.webp` | 1 |
| **C6 人物立繪** | 第一優先五位、12 張 ✅ 已收下。**還有 13 位、28 張，見 [`portrait-list.md`](portrait-list.md)**，等 C10 設定圖通過再畫；另重畫一張不含東方元素的石磨鎮封面 | `assets/portraits/**`、`assets/scenes/**` | 2 |
| ~~C7 戰鬥背景~~ | ✅ 12 張已收下並接進遊戲。其餘等後面章節的劇本；`crossroads-inn` 改為**初春雨夜**，請把落葉與秋色改掉 | `assets/battle/*.webp` | 3 |
| **C8 劇情插圖** | 5 張 ✅ 已收下。**照這個畫風往下畫**，已經有檔案的就跳過，見 [`scene-list.md`](scene-list.md)。這一包最能提升整部作品的質感 | `assets/scenes/**` | 1 |
| **C9 裝備與物品（長期）** | `g3-1` 文字與圖、`g3-2` 文字 ✅ 通過。接著補 `g3-2` 的圖，再往下做，一次最多同時交四包。見 [`item-plan.md`](item-plan.md) | `src/content/goods/**`、`assets/items/**`、`src/ui/art-list.ts`（自動產生） | 1 |
| **C11 龍的外觀** | `flame` ✅ 通過並接進遊戲，**可以畫其餘四種**，規則見 [`elements.md`](elements.md)；雙氣息十種等青年龍的內容接近時再畫 | `assets/battle/looks/**`、`src/ui/battle-art.ts`、`src/ui/world/BattleScene.ts` | 2 |
| **C12 大地圖圖章（新）** | 山、樹、城堡、五座塔、各地標共 49 張透明圖章，放進資料夾就會自動換上。先交 `castle`、`millstone`、`mountain-1`、`oak-1`。見 [`map-art-list.md`](map-art-list.md) A 節 | `assets/maps/stamps/**` | 1 |
| **C13 地圖圖示與會動的東西（新）** | 圖示 18 張、小船與海鷗等 12 張。圖示請一次畫完整套。見 [`map-art-list.md`](map-art-list.md) B 節 | `assets/icons/**`、`assets/maps/life/**` | 1 |

`assets/MANIFEST.md` 每包都會用到：各自在自己分支加在檔尾，衝突由 Claude 處理。

## C2 失名者圖鑑（第二批）

畫法照第一批：同一隻三張的畫布、腳底位置、比例一致，面向左。來歷、招式與個性見 `docs/bestiary.md`，程式暫用圖在 `src/ui/world/figures.ts`。

| 檔名開頭 | 描述 | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|---|
| `fog-bell` | 掛在斷木樑上的青銅霧鐘，半邊生著銅綠與藤壺，半邊只剩墨線 | 高高盪起，鐘口湧出霧 | 銅色溫潤，鐘舌垂正 |
| `chest-mimic` | 鐵箍木箱，掀開的蓋緣是參差的木齒，箱內一片黑 | 箱蓋大張，向前撲 | 安穩闔上，鎖孔插著一把舊鑰匙 |
| `old-treant` | 老橡樹人，半身長滿苔蘚，半身枝枒只剩虛線 | 雙臂高舉，樹根拔地 | 冒出新芽，枝上有一個鳥巢 |
| `prow-siren` | 船首的木雕塞壬像：人身、木翼，身後連著斷裂的船板。**衣著完整、端莊的雕像感** | 仰頭張口，聲波捲起海霧 | 閉眼微笑，木紋與漆色完整 |
| `hollow-armor` | 雙手拄劍的空盔甲，頭盔裡沒有臉，紅色舊披風 | 舉劍過頂 | 單膝跪地，劍橫放在膝上 |
| `ink-wraith` | 從羊皮紙上站起來的墨漬人影，衣角滴墨 | 化成一片墨潮 | 變成一頁手抄本，頁首有彩繪大寫字母花飾（不要寫出真的字） |

## C3 小地圖立牌

正面略俯視（約 30 度），光從左上，透明背景，不畫地面影子，縮到遊戲尺寸仍清楚。比例：1 公尺＝128 px。

| 檔名（`assets/map/`） | 內容 |
|---|---|
| `player.webp`、`dragon.webp`、`sylvie.webp` | 主角三人全身，512×768。能多交 `-back`（背面）與 `-side`（側面）更好 |
| `npc-{thomas,rose,bram,glenn,bart,mira,finn,clerk}.webp` | 鎮民全身，同上規格 |
| `house-{a,b,c}.webp`、`inn.webp`、`smithy.webp`、`mill.webp`、`granary.webp` | 石砌底木桁架房屋，門要看得清楚（門寬約 1.2 公尺） |
| `tree-{oak,pine,birch}.webp`、`bush.webp`、`rock-{a,b}.webp`、`cliff.webp` | 自然物 |
| `prop-{well,barrel,crate,cart,haystack,signpost,noticeboard,brazier,lamp,lamp-lit,chest,chest-open,gravestone,fence,stall}.webp` | 物件 |
| `in-{hearth,bookshelf,desk,bed,table,ladder,sacks,door}.webp` | 室內 |
| `ground-{grass,dirt,cobble,plank,snow,stone}.webp` | 512×512 **四邊可無縫拼接**的地面材質，低對比 |

**樣圖實際掛進遊戲後的發現（2026-12-25）**：草地已採用。房屋與橡樹在手機上只有 100–230 像素寬，瓦片、葉片畫得太細會變成雜點。量產時請：
輪廓線加粗到原圖 6–8 px；葉叢、屋瓦合併成大塊明暗，縮到 25% 仍看得清楚；樹木另交**夏綠版**（`tree-oak-1..3`，秋色留給低語林）；
房屋寬度以 `3 × 2` 格為準（原圖 576 px 寬、門高約 230 px），完整顯示約 144 地圖像素。交件前請把圖縮到 25% 自己看一次。
整套（房屋、樹、地面、人物）到齊後一起替換，避免兩種畫風混在同一個畫面。

**整套已接進遊戲（2026-12-25）。** 人物在手機上太小，程式已放大到約 1.3 倍，幼龍 1.7 倍；之後的人物請把五官和手勢再簡化、輪廓再粗一點。

還缺這些，畫面上仍是墨線暫用圖，畫風會不一致，請補：

| 檔名（`assets/map/`） | 內容 |
|---|---|
| `prop-bin.webp`、`prop-stone-wall.webp`、`prop-dead-tree.webp` | 穀窖的大糧倉（圓木桶形，約 4.5 公尺寬）、乾砌石牆一段（3 公尺寬）、枯樹 |
| `prop-boat-hull.webp`、`prop-net.webp`、`prop-fishrack.webp`、`prop-anchor.webp` | 港口：架在木墩上的小船、晾著的漁網、曬魚架、舊船錨 |
| `in-shelf-jars.webp`、`in-table-bread.webp`、`in-candles.webp`、`in-tally.webp`、`in-spindle.webp`、`in-brushes.webp`、`in-measure-box.webp` | 室內：陶罐架、擺了麵包和蠟燭的矮桌、三叉燭臺、刻滿記號的石板（**不可有可讀的字**）、紡錘、一罐刷子、量糧的方斗 |
| `npc-<代號>.webp` | 三燈港、雷痕崖的鎮民，等 C10 設定圖通過後畫；另交湯瑪、蘿絲、小布的 `-side`、`-back` |

## C5 重畫兩件

- `item-wheat-nest.webp`（麥稈軟窩）：拿掉東方龍紋與流蘇，改成麥稈編的圓窩、鋪羊毛氈。
- `item-wind-chime.webp`（哨塔風鈴）：現在像日式風鈴。改成鍛鐵圓環下掛五根長短不一的銅管與一片藍玻璃。

- 新增兩件詛咒物品圖，都要能看出「好像有點不對勁，但不可怕」：`item-clinging-ring.webp`（舊銀戒，內側有刮痕，一縷墨纏在上面）、`item-debt-sword.webp`（劍柄纏滿欠條的長劍，朝向與構圖照 `item-mill-blade.webp`）。
- 新對手「墨影」目前借用 `ink-wraith`，不必另外畫。

## C8 劇情插圖

**47 張可以開畫，逐張的畫面、出場人物與規格見 [`scene-list.md`](scene-list.md) 第 2 節。**
人物先照 [`npc-list.md`](npc-list.md) 定設定圖，再畫有配角的插圖。先交 `ch-g5-silent-granary--t01`（沒有配角）確認方向。

## C11 龍的外觀

- 造型照 `assets/ref/dragon-subject-lineages.webp`，體型、腳底與姿勢照現有少年龍三張（`assets/battle/actors/juvenile-*.webp`），只換鱗色、角與翼，動作與裝備掛點才能共用。
- 檔名 `assets/battle/looks/<外觀>-<姿勢>.webp`，姿勢 `idle`、`breath`、`hurt`；規格同戰鬥主角。
- 緋紅披巾要保留。不要畫吐出來的火或冰，由程式加。
- 進戰鬥時依 `save.dragon.look` 換圖，沒有圖就用銀白本色；`BattleInit` 需要多傳一個外觀欄位。

