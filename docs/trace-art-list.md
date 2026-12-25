# 世界的痕跡：要畫的圖

[`traces.md`](traces.md) 的圖。給 Codex，共 **111 張**，一張一檔，路徑 `assets/map/traces/<代號>.webp`；放進去再跑 `bun run content` 就會自動換上，還沒交的先用「現在借用」那一欄。

**規格**

- 畫風、光線、墨線與 `assets/map/` 現有的 `prop-*`、`in-*` 一致：稍微俯視的正面，光從左上來，底邊就是接地線。透明背景，去透明邊，不畫地面與大片影子。
- 遊戲裡一格 48 像素。1×1 格的圖約 168 像素寬、2×1 格的約 330 像素寬，單張 60 KB 以內。
- 小東西常常疊在桌上、窗邊，會縮到約 35 像素寬：外形要一眼認得出來，細節少一點，寧可畫大一點、少一點。
- **圖上不寫字**，木牌、紙條、招牌一律留白；要讓人看見的字由程式排。`mill-post-notches` 這類刻痕可以畫。
- 王國的東西是石、木、陶、鐵、麻布。不畫漢字招牌、紙糊燈、現代用品，也不畫人物（路人沿用現有立牌）。
- 順序就是優先順序。第一批每張都會在好幾個地方出現，先畫這一批，整個王國馬上有變化。

## 第一批：好幾個地方共用（15 張）

| # | 代號 | 名稱 | 格數 | 畫什麼 | 用在哪裡 | 現在借用 |
|---|---|---|---|---|---|---|
| 1 | `paper-pinned` | 釘著的字條 | 1×1 | 一張邊角捲起的羊皮紙，用木釘釘住；紙上只畫墨線，不寫字 | `q3-eight-homes`、`q3-next-borrower`、`q3-taste-of-fish`、`m3-eighteen-letters`、`q3-three-sheep`、`q3-dry-cloth`、`q5-purple-words`、`q5-playing-glenn`、`ch-g5-cliff-line`、`q5-king-retires`、`q5-sixteen-years-wages`、`q3-soup-soap`、`q3-old-biscuit`、`q3-oar-soup`（大道）、`q5-missing-wool`（大道） | `detail-relay-roster`、`detail-notice-new`、`detail-note-stack` |
| 2 | `hanging-lantern-iron` | 屋簷的鐵提燈 | 1×1 | 鐵框提燈掛在牆上伸出的鐵鉤上，裡面一截燭火（西式，不是紙燈籠） | 三燈港第 3 階、岔路旅店第 3 階、風鈴哨塔第 3 階、東境哨站第 3 階、長明城第 1 階、封印書庫第 3 階、無聲穀窖第 2 階、雷痕崖第 1 階、回頭礁第 3 階、東橋遺址第 2 階、`q3-light-box`、`ch-g3-harbor-bowl`（大道）、`q5-lamp-on-the-cairn`（大道）、`m5-how-long-dark`（大道） | `detail-hanging-lamp`、`detail-lamp-stand` |
| 3 | `bunting` | 拉起來的彩旗 | 2×1 | 一條繩子拉著七、八面三角小布旗，緋紅、深藍、舊金相間，微微飄動 | 石磨鎮第 3 階、三燈港第 2 階、岔路旅店第 3 階、風鈴哨塔第 3 階、東境哨站第 3 階、長明城第 3 階、封印書庫第 3 階、無聲穀窖第 3 階、雷痕崖第 3 階、回頭礁第 3 階、東橋遺址第 3 階 | `detail-air-rack` |
| 4 | `stool` | 三腳矮凳 | 1×1 | 圓面三腳的木凳，坐面磨亮，旁邊不畫人 | `m3-rider-north`、`q3-not-flour`、`q3-red-cheek`、`q3-forge-stays`、`q5-no-such-place`、`q5-armor-fitting`、`q5-rope-cutter`、`q5-tie-your-shoe`、`q5-good-morning-giant` | `detail-door-bench`、`detail-sill-bench` |
| 5 | `evening-bench` | 乘涼的長凳 | 2×1 | 靠牆的木長凳，上面放一個坐墊和一只喝到一半的木杯 | 石磨鎮第 2 階、三燈港第 3 階、長明城第 3 階、雷痕崖第 3 階、`q5-you-are-late`、東橋遺址第 2 階 | `detail-door-bench` |
| 6 | `chalk-game` | 地上的格子 | 1×1 | 石板地上用粉筆畫的跳格子，旁邊放一顆扁石頭（貼地，不擋視線） | 石磨鎮第 2 階、長明城第 1 階、封印書庫第 1 階、無聲穀窖第 1 階、回頭礁第 1 階、`ch-g0-last-line`（大道） | `detail-floor-marks`、`detail-rose-slate` |
| 7 | `flower-sill` | 窗臺的花 | 1×1 | 一條長木盒架在窗下，種著紅白小花，葉子垂下來一點 | 石磨鎮第 1 階、岔路旅店第 1 階、東境哨站第 2 階、封印書庫第 1 階、回頭礁第 1 階 | `detail-window-pot` |
| 8 | `market-stall` | 小布棚攤子 | 2×1 | 單柱小布棚，下面一張矮桌擺著籃子，籃裡是蔬果或麵包 | 三燈港第 2 階、岔路旅店第 2 階、封印書庫第 2 階、雷痕崖第 2 階、東橋遺址第 3 階 | `stall`、`detail-th-joan` |
| 9 | `bread-basket` | 蓋布的餅籃 | 1×1 | 編枝籃裡疊著麥餅，布掀開一角，看得見最上面一塊 | `q3-eight-homes`、`q3-slip-soup`、`q5-worst-dish`、`q5-worst-dish`（大道） | `detail-basket` |
| 10 | `shoe-row` | 一排綁緊的鞋 | 2×1 | 六雙大小不同的鞋排成一排，鞋帶打著很緊的結 | `q3-backward-knot`、`q5-upside-down-guests`、東橋遺址第 1 階、`q5-tie-your-shoe`（大道） | `detail-spare-boots` |
| 11 | `warm-bowl` | 留著的熱湯 | 1×1 | 一只冒煙的木碗，碗底壓著一張摺起的字條 | `m3-sign-gone`、`q5-kole-went-east`、`q5-steady-shepherd`、`m5-same-winter` | `detail-soup-table` |
| 12 | `bird-nest` | 空巢 | 1×1 | 拳頭大的草編鳥巢，擱在橫枝上，沾著一片花瓣 | `q3-held-hand`、`q5-quiet-contest`、`q5-armor-goes-home` | `straw` |
| 13 | `flower-pots` | 門邊的花盆 | 1×1 | 兩只陶盆，一高一矮，開著小黃花 | 風鈴哨塔第 1 階、東境哨站第 1 階、長明城第 3 階 | `detail-window-pot` |
| 14 | `chime-free` | 鬆開布條的風鈴 | 1×1 | 塔頂的銅風鈴，鈴舌空空的，微微晃著（可做兩格動畫） | `m3-eleventh-ring`、`ch-g3-eleventh-chime`（大道） | `bell` |
| 15 | `two-pots` | 兩個小鍋 | 1×1 | 兩只小鐵鍋並排放著，一只冒煙 | `q3-pot-pupil`、`q5-two-pots` | `detail-pot-beans`、`detail-soup-stall` |

## 第二批：主線留下的痕跡（19 張）

| # | 代號 | 名稱 | 格數 | 畫什麼 | 用在哪裡 | 現在借用 |
|---|---|---|---|---|---|---|
| 16 | `open-notebook` | 攤開的簿子 | 1×1 | 攤開的手縫小簿子，頁上只有墨線和小圖，夾著一截炭筆 | `m3-ship-that-waits`、`q5-endless-list` | `ledger`、`detail-look-book` |
| 17 | `shoe-rack` | 矮鞋架 | 1×1 | 兩層木架放四雙大小不同的鞋，鞋尖朝裡，最小的一雙歪著 | `m3-black-white` | `detail-spare-boots` |
| 18 | `plank-table` | 門板長桌 | 1×1 | 舊門板架在兩只木箱上，擺著幾只碗和一鍋湯，倒過來的桶子當凳子 | `m3-growing-granary` | `table-bread` |
| 19 | `cat-hole-bucket` | 掛著碗的木桶 | 1×1 | 矮木桶，蓋子上掛一只碗，桶邊釘一塊小木牌（空白） | `m3-growing-granary` | `barrel` |
| 20 | `mill-post-notches` | 新刻的門柱 | 1×1 | 門柱下半截新刻的短痕，木色較白，兩道兩道成對，最底下一朵小花 | `m3-line-46` | `tally` |
| 21 | `eggshell` | 門縫下的蛋殼 | 1×1 | 一小片銀白的龍蛋殼，巴掌大，內側泛著微光，旁邊用小石子圍了一圈 | `ch-g0-last-line` | `detail-loft-pebbles` |
| 22 | `name-roll` | 寫滿名字的長紙 | 1×1 | 從牆上垂下來的長羊皮紙，一行一行都是不同筆跡的短墨線，紙尾還捲著 | `ch-g0-last-line` | `detail-name-list` |
| 23 | `crate-bowl` | 木箱上的一只碗 | 1×1 | 木箱當桌子，靠海那一角擺一只冒煙的木碗 | `ch-g3-harbor-bowl` | `crate` |
| 24 | `tag-line` | 掛成一排的船牌 | 1×1 | 兩根木樁間拉一條繩，掛著十來塊巴掌大的木牌，被風吹得斜斜的 | `m3-blank-column` | `detail-air-rack` |
| 25 | `chime-two-rounds` | 包著兩圈布的風鈴 | 1×1 | 同一只銅風鈴，鈴舌上鬆鬆包著兩圈褪色的布 | `m3-eleventh-ring` | `bell` |
| 26 | `stools-teapot` | 三張小凳子和茶壺 | 2×1 | 草地上三張小木凳圍著一只冒煙的茶壺，旁邊一塊摺起來的舊床單 | `m3-walking-griffin` | `detail-door-bench` |
| 27 | `edge-bell` | 邊界的小鈴 | 1×1 | 大石頭上伸出一支鐵鉤，掛著一只擦亮的小銅鈴 | `m3-four-small-things` | `bell` |
| 28 | `lamp-height` | 剛剛好的燈 | 1×1 | 桌燈掛在可升降的木架上，光圈罩住一張紙 | `ch-g5-missing-word` | `detail-lamp-stand` |
| 29 | `open-doors` | 開著的大門 | 2×1 | 石造大門的兩扇厚木門往外敞開，門檻上放著坐墊和一本攤開的書 | `m5-airing-day` | `detail-tome-open` |
| 30 | `key-and-hat` | 門外的鑰匙 | 1×1 | 石牆上一根釘子掛著一把小銅鑰匙，旁邊的釘子掛著一頂沒人認的帽子 | `m5-airing-day` | `detail-bandit-hats` |
| 31 | `framed-replies` | 牆上的兩張回條 | 1×1 | 兩張舊回條並排裱在細木框裡，掛在石牆上（字由程式排） | `m5-thirty-seventh` | `detail-notice` |
| 32 | `straw-bales` | 拆開的草袋 | 2×1 | 稻草一捆一捆疊好，旁邊立著一塊木牌 | `m5-looks-full` | `straw` |
| 33 | `two-maps-window` | 窗上的兩張河圖 | 1×1 | 木窗上一前一後掛著兩張半透光的羊皮地圖，兩條藍色河道疊在一起 | `ch-g5-river-moved` | `detail-notice` |
| 34 | `stake-row` | 量河的木樁 | 1×1 | 乾河床上三根矮木樁排成一列，頂端綁著白布條 | `ch-g5-river-moved`（大道） | `detail-milestone` |

## 第三批：支線留下的痕跡（77 張）

| # | 代號 | 名稱 | 格數 | 畫什麼 | 用在哪裡 | 現在借用 |
|---|---|---|---|---|---|---|
| 35 | `laundry-line` | 晒衣繩 | 1×1 | 兩根木樁拉一條麻繩，夾著床單和襪子，衣角往右飄 | `q3-ahoy-downstream`、雷痕崖第 2 階 | `detail-q37-line` |
| 36 | `goose-ferry` | 鵝的渡盆 | 1×1 | 木盆綁在橋邊的木樁上，繩子連到對岸，盆裡鋪乾草，旁邊一塊木牌（空白） | `q3-ferry-goose` | `detail-wash-tub` |
| 37 | `scale-hung` | 掛起來的秤盤 | 1×1 | 木秤架上多一支鐵鉤，兩個銅盤擦亮了掛在鉤上 | `q3-mill-scale`、`q5-whose-seal` | `detail-big-scale` |
| 38 | `stool-bowl` | 椅子上的空碗 | 1×1 | 矮椅子上放一只乾淨的空碗，風吹得椅背的布帶飄起來 | `q3-wind-cakes`、`q3-wind-cakes`（大道） | `detail-dish-prize` |
| 39 | `stool-blanket` | 放著毯子的凳子 | 1×1 | 三腳凳上放著一條摺得整整齊齊的羊毛毯 | `q3-sylvie-rests`、`q5-worm-hiccups` | `detail-door-bench` |
| 40 | `hat-hooks` | 掛帽子的釘子 | 1×1 | 牆上一排木釘掛著四頂不同的帽子，其中一頂插著藍羽毛 | `q3-hat-bandits`、`q3-hat-bandits`（大道） | `detail-bandit-hats` |
| 41 | `pillows-rail` | 晒太陽的枕頭 | 2×1 | 木欄杆上排著一排白枕頭，邊角繡著小花樣 | `q3-pillow-trade`、`q3-pillow-trade`（大道） | `bed` |
| 42 | `map-on-chest` | 攤在箱子上的地圖 | 1×1 | 蓋子半開的長木箱，露出一張羊皮紙地圖，一角畫著有鼻子的太陽 | `q3-east-on-top` | `chest-open` |
| 43 | `button-dish` | 一小碟釦子 | 1×1 | 淺木碟裡裝著十來顆大小不一的釦子，一條白線垂在外面 | `q3-extra-button`、`q3-extra-button`（大道） | `detail-basket` |
| 44 | `boots-seventeen` | 第十七雙靴子 | 1×1 | 一雙新做的長靴並排站著，鞋尖朝同一邊 | `q3-sixteen-soles` | `detail-spare-boots` |
| 45 | `key-board` | 一整排鑰匙 | 1×1 | 木板上排著許多釘子，掛滿大小鑰匙，每根釘子上有小木牌，最後一根空著 | `q5-forty-one-keys` | `detail-name-list` |
| 46 | `note-line` | 夾著字條的細繩 | 1×1 | 兩根短木棍拉一條細繩，用木夾夾著一排小字條 | `q5-true-hand`、`q5-two-logbooks` | `detail-air-rack` |
| 47 | `gloves-nail` | 掛在牆上的手套 | 1×1 | 牆上一根釘子掛著一雙手縫的厚毛線手套，大拇指勾在一起（另出只剩一隻的版本） | `q5-cians-gloves` | `detail-spare-boots` |
| 48 | `iron-pot` | 三斤重的鍋 | 1×1 | 又厚又重的黑鐵鍋放在雪地上（另出倒扣的版本，旁邊放木槌） | `q5-stranded-eel` | `detail-pot-beans` |
| 49 | `black-bird` | 黑衣 | 1×1 | 一隻黑亮的八哥停在木樁頂上，頭歪一邊 | `q5-you-are-late`、`q5-you-are-late`（大道） | `npc-hawk`、`town-night-heron` |
| 50 | `inn-signs` | 三塊招牌 | 2×1 | 鐵架上並排掛著三塊木招牌：大鍋、靴子、公雞（另出中間空白的版本，字由程式排） | `q5-three-inn-signs` | `detail-harbor-sign` |
| 51 | `faceless-knight` | 沒有臉的木刻騎士 | 1×1 | 巴掌大的椴木小人，有斗篷和靴子，臉是平的 | `q3-fourth-leg` | `detail-boot-armor-after` |
| 52 | `wheat-six` | 六疊麥子 | 2×1 | 六疊麥袋，每一疊上面放一個綁緊的小布包 | `q3-half-boat` | `sacks` |
| 53 | `price-pegs` | 掛價錢的木牌 | 1×1 | 一排四根木釘，左邊一根空著，後面三塊方牌，最後掛一個小木圈 | `q3-lost-ring` | `detail-relay-roster` |
| 54 | `mittens-nail` | 低釘上的小手套 | 1×1 | 門邊很低的一根釘子，掛一雙紅色小手套 | `q3-oiled-boots` | `detail-spare-boots` |
| 55 | `hat-branch` | 掛在枝上的帽子 | 1×1 | 舊羊毛帽掛在一截樹枝上，帽緣往下垂 | `q3-ox-day-off` | `detail-bandit-hats` |
| 56 | `wheat-door` | 麥子色的窄門 | 1×1 | 一扇窄木門，新漆成麥子的淡黃色，漆面還亮 | `q3-seventeenth-brush` | `detail-mill-door` |
| 57 | `note-pouch` | 飛龍的小布袋 | 1×1 | 窗框邊掛一只扁布袋，露出兩張摺好的字條，窗子開一條縫 | `q3-sill-guest` | `detail-mail-bag` |
| 58 | `knots-stone` | 綁滿繩結的石頭 | 1×1 | 灰石上纏著十幾個大小不同的繩結，最底下一個特別粗 | `q3-teaching-knots` | `stone` |
| 59 | `ferry-picture` | 畫著船的木板 | 1×1 | 長方木板，用墨畫一條河、一條橫過河的繩子、一艘很寬的平底船 | `q3-three-lines` | `detail-relay-roster` |
| 60 | `boots-door` | 門邊的靴子 | 1×1 | 一雙舊靴子並排立在門邊，鞋尖朝外，鞋口塞著一雙厚襪 | `q3-sea-on-which-side` | `detail-spare-boots` |
| 61 | `letter-planks` | 半圈船板座位 | 2×1 | 六塊舊船板排成半圈，板上各刻一個大寫字母 A 到 F | `q3-crab-school` | `detail-stable-planks` |
| 62 | `step-board` | 三個步驟的木片 | 1×1 | 釘在木樁上的小木片，由上往下畫著水盆、太陽、剪刀 | `q3-cheap-rope` | `detail-relay-roster` |
| 63 | `pie-slice` | 烤焦邊的派 | 1×1 | 小盤子上一塊魚派，一邊烤成深褐色，旁邊放一支湯匙 | `q3-five-fifths` | `detail-dish-prize` |
| 64 | `red-buoys` | 紅色浮桶 | 2×1 | 海面上一排六只紅漆木桶，由近到遠漸小，最遠的一只停著海鷗 | `q3-fourth-bell` | `barrel` |
| 65 | `poem-box` | 魚架上的詩盒 | 1×1 | 用魚線綁在架子上的小木盒，盒縫露出一角折起的紙 | `q3-half-poem` | `detail-nail-box` |
| 66 | `window-hat` | 亮著的窗與帽子 | 1×1 | 一扇亮著燭光的窗，裡面看得見兩把椅背，一把掛著草帽 | `q3-hat-not-lost` | `detail-bandit-hats` |
| 67 | `basket-boat` | 籃子船 | 1×1 | 六只倒扣的魚籃排成兩排當座位，旁邊靠著一根磨亮的長篙 | `q3-last-boat` | `detail-basket` |
| 68 | `jar-red-yarn` | 綁紅毛線的罐子 | 1×1 | 寬口陶罐，罐口磨得發亮，一條紅毛線綁著一截炭筆垂在外面 | `q3-next-borrower` | `detail-jar-notes` |
| 69 | `broom-sign` | 退回來的掃帚 | 1×1 | 一塊木牌（空白）立在地上，旁邊靠著三把蘆花掃帚，地上一點白絮 | `q3-reed-broom` | `detail-harbor-sign` |
| 70 | `broom-pair` | 一大一小的掃帚 | 1×1 | 麥稈大掃帚和蘆花小掃帚靠在一起，小的那把飄著白絮 | `q3-reed-broom` | `detail-boots-broom` |
| 71 | `castle-together` | 圓城疊方城 | 1×1 | 沙堆成的城，下面是方的城牆，上面站著一座圓塔 | `q3-sand-castle` | `detail-q310-sylvie` |
| 72 | `waving-figure` | 揮手的小木人 | 1×1 | 巴掌大的木刻小人，一隻手舉得很高，站在短木樁上 | `q3-two-bows` | `detail-guard` |
| 73 | `soup-mark` | 船尾的碗 | 1×1 | 船尾木板上用炭筆畫的一只冒煙的碗，線條歪歪的 | `q3-unsold-boat` | `tally` |
| 74 | `cat-on-shift` | 值班的花貓 | 1×1 | 花貓蹲坐，一隻眼睜著一隻眼閉著，前面排著一列魚尾巴 | `q3-wet-prints` | `town-leopard-cat` |
| 75 | `two-cups` | 兩只杯子 | 1×1 | 兩只陶杯靠在一起，都冒著一點熱氣 | `q3-honey-at-bottom` | `detail-vote-jar` |
| 76 | `lamp-rest` | 掛燈的木架 | 1×1 | 木牌（空白）下面一排木釘，掛著三盞熄掉的提燈 | `q3-afraid-of-dark` | `lamp` |
| 77 | `white-sheet` | 掛著的白被單 | 1×1 | 兩根木樁一條繩，只掛一條大白被單，被風鼓起來 | `q3-downstream-window` | `detail-river-cloth` |
| 78 | `ducks-afloat` | 不上岸的鴨子 | 1×1 | 水面上五隻鴨子排成一列，領頭那隻把頭轉開 | `q3-duck-strike` | `detail-duck-tubs` |
| 79 | `half-door-horse` | 兩截的馬廄門 | 1×1 | 木門切成上下兩半，下半關著，上半開著，一匹灰馬伸出頭來 | `q3-gray-horse-deal` | `detail-wall-gate` |
| 80 | `cloth-arrow` | 白布箭頭 | 1×1 | 三條白布條壓著小石頭，在草地上排成一個大箭頭（貼地，朝上） | `q3-griffin-landing` | `detail-river-cloth` |
| 81 | `feather-pole-hats` | 掛著帽子的羽毛桿 | 1×1 | 細木桿上一根白羽毛，底下掛著兩頂寬邊帽 | `q3-mister-east` | `detail-bandit-hats` |
| 82 | `post-stone-horse` | 站著木馬的指路石 | 1×1 | 三面刻了字的石頭，頂上卡著一匹小木馬，背上擠著兩個小人 | `q3-ravens-friend` | `detail-milestone` |
| 83 | `cloak-hook` | 門邊的斗篷 | 1×1 | 門邊兩根釘子，一根掛著厚羊毛斗篷，一根空著 | `q3-three-sheep` | `detail-m3gone-cloaks` |
| 84 | `pinwheels` | 草地上的風車 | 1×1 | 三支紙和木棍做的小風車插在草地上，高低不一 | 風鈴哨塔第 2 階 | `detail-glow-grass` |
| 85 | `two-ribbons` | 並排的兩條布條 | 1×1 | 一條繩子上並排綁著兩條布條，尾巴碰在一起，掛著小水珠 | `q3-crying-ribbon` | `detail-pass-cloth` |
| 86 | `circle-prints` | 圈裡的腳印 | 1×1 | 石板上白粉筆畫的圓圈，裡面有一大一小的鞋印和四個爪印（貼地） | `q3-early-roll-call` | `detail-floor-marks` |
| 87 | `sword-hung` | 掛在牆上的劍 | 1×1 | 石牆上橫掛一把樸素的舊鐵劍，沒有鋒利的光 | `q3-honest-needle` | `detail-harbor-sign` |
| 88 | `stone-ring-lock` | 有鐵環的石頭 | 1×1 | 石牆上一塊石頭裝著小鐵環，扣著一把鎖 | `q3-honest-needle` | `stone` |
| 89 | `oar-rest` | 放假的船槳 | 1×1 | 一支刷得白白的木槳靠牆站著，握把上綁一張紙條 | `q3-oar-soup` | `detail-ladle-board` |
| 90 | `wyvern-asleep` | 睡著的羊皮飛龍 | 2×1 | 羊皮紙做的小飛龍蜷成一團睡在豆子架底下，脖子掛著木牌 | `q3-one-fat-letter` | `detail-breathing-grass` |
| 91 | `green-thread` | 最上面的綠線 | 1×1 | 編籃裡一捲捲線，最上面一捲是亮亮的綠色 | `q3-thirty-six-squares` | `detail-sewing-basket` |
| 92 | `well-new-rope` | 換了新繩的井 | 1×1 | 石井，新的粗麻繩繞在木軸上，尾端綁著小木片，旁邊一塊值日木牌 | `q3-well-rope` | `town-rope` |
| 93 | `paw-card` | 大爪印借書證 | 1×1 | 一張很大的羊皮紙證件，正中央是一個墨色的龍爪印 | `q5-dragon-card` | `detail-notice` |
| 94 | `sheets-in-frame` | 十二張紙 | 1×1 | 細木邊把一排小紙並排夾住，前面的紙中間都有破洞，一張比一張小 | `q5-dragon-writes` | `detail-writes-sheets` |
| 95 | `thread-tails` | 留著線尾的書 | 1×1 | 三本剛縫好的皮面書靠在一起，每本書背底下拖著一小截灰線 | `q5-florys-needle` | `detail-book-pile` |
| 96 | `pen-by-cover` | 等在旁邊的筆 | 1×1 | 空白的書封面旁邊放著一枝削好的羽毛筆，封面角落有一個小墨點 | `q5-letter-moves-in` | `detail-desk-window` |
| 97 | `ink-bottles` | 重新貼標的墨水 | 1×1 | 木箱上兩排小墨水瓶，一排灰一排黑，標籤各圈著一個小紅點 | `q5-missing-dot` | `shelf` |
| 98 | `box-under-eaves` | 屋簷下聽雨的箱子 | 1×1 | 屋簷下一只木箱，旁邊並排兩張矮凳 | `q5-rainy-shoes` | `crate` |
| 99 | `filled-hole` | 填平的樹坑 | 1×1 | 泥地上一圈新填的土，冒出圓圓一圈細草（貼地） | `q5-second-bend` | `detail-glow-grass` |
| 100 | `jar-open` | 沒有蓋子的陶罐 | 1×1 | 寬口陶罐，罐底有幾枚銅幣，罐口露出半塊乾酪 | `q5-already-paid` | `detail-vote-jar` |
| 101 | `sprout-cup` | 杯子裡的麥苗 | 1×1 | 木杯裝著土，冒出一片細細的淺綠葉子 | `q5-first-grain` | `detail-floor-sprout` |
| 102 | `hoist-lamp` | 掛在絞盤旁的小燈 | 1×1 | 木架釘子上掛著一盞沒有點的礦工小提燈，底下一張矮凳 | `q5-rope-cutter` | `lamp` |
| 103 | `thunder-chick` | 小嗝 | 1×1 | 巴掌大的小雷鳥，羽毛蓬蓬的，嘴邊冒一點淡黃色的小閃光 | `q5-hiccup-thunder` | `npc-hawk` |
| 104 | `two-way-sign` | 近路和快路 | 1×1 | 石堆旁立著木牌，兩支箭頭指向不同方向（字由程式排），牌腳堆著小石頭 | `q5-near-and-fast` | `detail-post-hung` |
| 105 | `belly-bag` | 圓肚爵士 | 1×1 | 舊羊皮水囊掛在木柵上，肚子鼓得圓圓的 | `q5-sir-roundbelly` | `sacks` |
| 106 | `coin-bowl` | 碗裡的銅幣 | 1×1 | 矮木箱上放著一只裝了水的陶碗，碗底一枚銅幣，旁邊一只小水壺 | `q5-grab-the-coin` | `detail-wash-basin` |
| 107 | `toy-dragon` | 木頭小龍 | 1×1 | 矮凳子上坐著一隻手刻的木頭小龍，面朝外 | `q5-water-looks-back` | `detail-tiny-ox` |
| 108 | `cork-line` | 一串軟木 | 2×1 | 一條麻繩串著二十多塊大小軟木，搭在船舷上 | `q5-cork-and-brag` | `detail-rope-ends` |
| 109 | `three-spoons` | 欄杆上的湯匙 | 1×1 | 木欄杆上並排放著三支擦亮的木湯匙 | `q5-sixteen-years-wages` | `detail-ladle-board` |
| 110 | `double-bow-boat` | 兩頭都是船頭 | 2×1 | 一條小船停在水邊，前後兩端都是一樣尖的船頭，中間一塊坐板 | `q3-two-bows`（大道） | `boat-hull` |
| 111 | `hat-on-thorn` | 抄近路的帽子 | 1×1 | 一頂舊氈帽掛在路邊的刺叢上，帽簷沾著草籽 | `q5-near-and-fast`（大道） | `detail-bandit-hats` |

## 注意

- `flower-sill`、`bunting`、`market-stall` 會重複看到，各多畫一到兩個顏色版本更好（代號後面加 `-2`、`-3`），但不是必要。
- `inn-signs`、`letter-planks` 等本來有圖案或字的，圖案可以畫，字留白。
- 沒有列在這裡的痕跡，現成的圖就合用，不必重畫。
