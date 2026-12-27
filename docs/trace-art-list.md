# 世界的痕跡：要畫的圖

[`traces.md`](traces.md) 的圖。給 Codex，共 **265 張**，一張一檔，路徑 `assets/map/traces/<代號>.webp`；放進去再跑 `bun run content` 就會自動換上，還沒交的先用「現在借用」那一欄。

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
| 5 | `evening-bench` | 乘涼的長凳 | 2×1 | 靠牆的木長凳，上面放一個坐墊和一個喝到一半的木杯 | 石磨鎮第 2 階、三燈港第 3 階、長明城第 3 階、雷痕崖第 3 階、`q5-you-are-late`、東橋遺址第 2 階 | `detail-door-bench` |
| 6 | `chalk-game` | 地上的格子 | 1×1 | 石板地上用粉筆畫的跳格子，旁邊放一顆扁石頭（貼地，不擋視線） | 石磨鎮第 2 階、長明城第 1 階、封印書庫第 1 階、無聲穀窖第 1 階、回頭礁第 1 階、`ch-g0-last-line`（大道） | `detail-floor-marks`、`detail-rose-slate` |
| 7 | `flower-sill` | 窗臺的花 | 1×1 | 一條長木盒架在窗下，種著紅白小花，葉子垂下來一點 | 石磨鎮第 1 階、岔路旅店第 1 階、東境哨站第 2 階、封印書庫第 1 階、回頭礁第 1 階 | `detail-window-pot` |
| 8 | `market-stall` | 小布棚攤子 | 2×1 | 單柱小布棚，下面一張矮桌擺著籃子，籃裡是蔬果或麵包 | 三燈港第 2 階、岔路旅店第 2 階、封印書庫第 2 階、雷痕崖第 2 階、東橋遺址第 3 階 | `stall`、`detail-th-joan` |
| 9 | `bread-basket` | 蓋布的餅籃 | 1×1 | 編枝籃裡疊著麥餅，布掀開一角，看得見最上面一塊 | `q3-eight-homes`、`q3-slip-soup`、`q5-worst-dish`、`q5-worst-dish`（大道） | `detail-basket` |
| 10 | `shoe-row` | 一排綁緊的鞋 | 2×1 | 六雙大小不同的鞋排成一排，鞋帶打著很緊的結 | `q3-backward-knot`、`q5-upside-down-guests`、東橋遺址第 1 階、`q5-tie-your-shoe`（大道） | `detail-spare-boots` |
| 11 | `warm-bowl` | 留著的熱湯 | 1×1 | 一個冒煙的木碗，碗底壓著一張摺起的字條 | `m3-sign-gone`、`q5-kole-went-east`、`q5-steady-shepherd`、`m5-same-winter` | `detail-soup-table` |
| 12 | `bird-nest` | 空巢 | 1×1 | 拳頭大的草編鳥巢，擱在橫枝上，沾著一片花瓣 | `q3-held-hand`、`q5-quiet-contest`、`q5-armor-goes-home` | `straw` |
| 13 | `flower-pots` | 門邊的花盆 | 1×1 | 兩個陶盆，一高一矮，開著小黃花 | 風鈴哨塔第 1 階、東境哨站第 1 階、長明城第 3 階 | `detail-window-pot` |
| 14 | `chime-free` | 鬆開布條的風鈴 | 1×1 | 塔頂的銅風鈴，鈴舌空空的，微微晃著（可做兩格動畫） | `m3-eleventh-ring`、`ch-g3-eleventh-chime`（大道） | `bell` |
| 15 | `two-pots` | 兩個小鍋 | 1×1 | 兩個小鐵鍋並排放著，一個冒煙 | `q3-pot-pupil`、`q5-two-pots` | `detail-pot-beans`、`detail-soup-stall` |

## 第二批：主線留下的痕跡（19 張）

| # | 代號 | 名稱 | 格數 | 畫什麼 | 用在哪裡 | 現在借用 |
|---|---|---|---|---|---|---|
| 16 | `open-notebook` | 攤開的簿子 | 1×1 | 攤開的手縫小簿子，頁上只有墨線和小圖，夾著一截炭筆 | `m3-ship-that-waits`、`q5-endless-list` | `ledger`、`detail-look-book` |
| 17 | `shoe-rack` | 矮鞋架 | 1×1 | 兩層木架放四雙大小不同的鞋，鞋尖朝裡，最小的一雙歪著 | `m3-black-white` | `detail-spare-boots` |
| 18 | `plank-table` | 門板長桌 | 1×1 | 舊門板架在兩個木箱上，擺著幾個碗和一鍋湯，倒過來的桶子當凳子 | `m3-growing-granary` | `table-bread` |
| 19 | `cat-hole-bucket` | 掛著碗的木桶 | 1×1 | 矮木桶，蓋子上掛一個碗，桶邊釘一塊小木牌（空白） | `m3-growing-granary` | `barrel` |
| 20 | `mill-post-notches` | 新刻的門柱 | 1×1 | 門柱下半截新刻的短痕，木色較白，兩道兩道成對，最底下一朵小花 | `m3-line-46` | `tally` |
| 21 | `eggshell` | 門縫下的蛋殼 | 1×1 | 一小片銀白的龍蛋殼，巴掌大，內側泛著微光，旁邊用小石子圍了一圈 | `ch-g0-last-line` | `detail-loft-pebbles` |
| 22 | `name-roll` | 寫滿名字的長紙 | 1×1 | 從牆上垂下來的長羊皮紙，一行一行都是不同筆跡的短墨線，紙尾還捲著 | `ch-g0-last-line` | `detail-name-list` |
| 23 | `crate-bowl` | 木箱上的一個碗 | 1×1 | 木箱當桌子，靠海那一角擺一個冒煙的木碗 | `ch-g3-harbor-bowl` | `crate` |
| 24 | `tag-line` | 掛成一排的船牌 | 1×1 | 兩根木樁間拉一條繩，掛著十來塊巴掌大的木牌，被風吹得斜斜的 | `m3-blank-column` | `detail-air-rack` |
| 25 | `chime-two-rounds` | 包著兩圈布的風鈴 | 1×1 | 同一個銅風鈴，鈴舌上鬆鬆包著兩圈褪色的布 | `m3-eleventh-ring` | `bell` |
| 26 | `stools-teapot` | 三張小凳子和茶壺 | 2×1 | 草地上三張小木凳圍著一個冒煙的茶壺，旁邊一塊摺起來的舊床單 | `m3-walking-griffin` | `detail-door-bench` |
| 27 | `edge-bell` | 邊界的小鈴 | 1×1 | 大石頭上伸出一支鐵鉤，掛著一個擦亮的小銅鈴 | `m3-four-small-things` | `bell` |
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
| 38 | `stool-bowl` | 椅子上的空碗 | 1×1 | 矮椅子上放一個乾淨的空碗，風吹得椅背的布帶飄起來 | `q3-wind-cakes`、`q3-wind-cakes`（大道） | `detail-dish-prize` |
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
| 57 | `note-pouch` | 飛龍的小布袋 | 1×1 | 窗框邊掛一個扁布袋，露出兩張摺好的字條，窗子開一條縫 | `q3-sill-guest` | `detail-mail-bag` |
| 58 | `knots-stone` | 綁滿繩結的石頭 | 1×1 | 灰石上纏著十幾個大小不同的繩結，最底下一個特別粗 | `q3-teaching-knots` | `stone` |
| 59 | `ferry-picture` | 畫著船的木板 | 1×1 | 長方木板，用墨畫一條河、一條橫過河的繩子、一艘很寬的平底船 | `q3-three-lines` | `detail-relay-roster` |
| 60 | `boots-door` | 門邊的靴子 | 1×1 | 一雙舊靴子並排立在門邊，鞋尖朝外，鞋口塞著一雙厚襪 | `q3-sea-on-which-side` | `detail-spare-boots` |
| 61 | `letter-planks` | 半圈船板座位 | 2×1 | 六塊舊船板排成半圈，板上各刻一個大寫字母 A 到 F | `q3-crab-school` | `detail-stable-planks` |
| 62 | `step-board` | 三個步驟的木片 | 1×1 | 釘在木樁上的小木片，由上往下畫著水盆、太陽、剪刀 | `q3-cheap-rope` | `detail-relay-roster` |
| 63 | `pie-slice` | 烤焦邊的派 | 1×1 | 小盤子上一塊魚派，一邊烤成深褐色，旁邊放一支湯匙 | `q3-five-fifths` | `detail-dish-prize` |
| 64 | `red-buoys` | 紅色浮桶 | 2×1 | 海面上一排六個紅漆木桶，由近到遠漸小，最遠的一個停著海鷗 | `q3-fourth-bell` | `barrel` |
| 65 | `poem-box` | 魚架上的詩盒 | 1×1 | 用魚線綁在架子上的小木盒，盒縫露出一角折起的紙 | `q3-half-poem` | `detail-nail-box` |
| 66 | `window-hat` | 亮著的窗與帽子 | 1×1 | 一扇亮著燭光的窗，裡面看得見兩把椅背，一把掛著草帽 | `q3-hat-not-lost` | `detail-bandit-hats` |
| 67 | `basket-boat` | 籃子船 | 1×1 | 六個倒扣的魚籃排成兩排當座位，旁邊靠著一根磨亮的長篙 | `q3-last-boat` | `detail-basket` |
| 68 | `jar-red-yarn` | 綁紅毛線的罐子 | 1×1 | 寬口陶罐，罐口磨得發亮，一條紅毛線綁著一截炭筆垂在外面 | `q3-next-borrower` | `detail-jar-notes` |
| 69 | `broom-sign` | 退回來的掃帚 | 1×1 | 一塊木牌（空白）立在地上，旁邊靠著三把蘆花掃帚，地上一點白絮 | `q3-reed-broom` | `detail-harbor-sign` |
| 70 | `broom-pair` | 一大一小的掃帚 | 1×1 | 麥稈大掃帚和蘆花小掃帚靠在一起，小的那把飄著白絮 | `q3-reed-broom` | `detail-boots-broom` |
| 71 | `castle-together` | 圓城疊方城 | 1×1 | 沙堆成的城，下面是方的城牆，上面站著一座圓塔 | `q3-sand-castle` | `detail-q310-sylvie` |
| 72 | `waving-figure` | 揮手的小木人 | 1×1 | 巴掌大的木刻小人，一隻手舉得很高，站在短木樁上 | `q3-two-bows` | `detail-guard` |
| 73 | `soup-mark` | 船尾的碗 | 1×1 | 船尾木板上用炭筆畫的一個冒煙的碗，線條歪歪的 | `q3-unsold-boat` | `tally` |
| 74 | `cat-on-shift` | 值班的花貓 | 1×1 | 花貓蹲坐，一隻眼睜著一隻眼閉著，前面排著一列魚尾巴 | `q3-wet-prints` | `town-leopard-cat` |
| 75 | `two-cups` | 兩個杯子 | 1×1 | 兩個陶杯靠在一起，都冒著一點熱氣 | `q3-honey-at-bottom` | `detail-vote-jar` |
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
| 98 | `box-under-eaves` | 屋簷下聽雨的箱子 | 1×1 | 屋簷下一個木箱，旁邊並排兩張矮凳 | `q5-rainy-shoes` | `crate` |
| 99 | `filled-hole` | 填平的樹坑 | 1×1 | 泥地上一圈新填的土，冒出圓圓一圈細草（貼地） | `q5-second-bend` | `detail-glow-grass` |
| 100 | `jar-open` | 沒有蓋子的陶罐 | 1×1 | 寬口陶罐，罐底有幾枚銅幣，罐口露出半塊乾酪 | `q5-already-paid` | `detail-vote-jar` |
| 101 | `sprout-cup` | 杯子裡的麥苗 | 1×1 | 木杯裝著土，冒出一片細細的淺綠葉子 | `q5-first-grain` | `detail-floor-sprout` |
| 102 | `hoist-lamp` | 掛在絞盤旁的小燈 | 1×1 | 木架釘子上掛著一盞沒有點的礦工小提燈，底下一張矮凳 | `q5-rope-cutter` | `lamp` |
| 103 | `thunder-chick` | 小嗝 | 1×1 | 巴掌大的小雷鳥，羽毛蓬蓬的，嘴邊冒一點淡黃色的小閃光 | `q5-hiccup-thunder` | `npc-hawk` |
| 104 | `two-way-sign` | 近路和快路 | 1×1 | 石堆旁立著木牌，兩支箭頭指向不同方向（字由程式排），牌腳堆著小石頭 | `q5-near-and-fast` | `detail-post-hung` |
| 105 | `belly-bag` | 圓肚爵士 | 1×1 | 舊羊皮水囊掛在木柵上，肚子鼓得圓圓的 | `q5-sir-roundbelly` | `sacks` |
| 106 | `coin-bowl` | 碗裡的銅幣 | 1×1 | 矮木箱上放著一個裝了水的陶碗，碗底一枚銅幣，旁邊一個小水壺 | `q5-grab-the-coin` | `detail-wash-basin` |
| 107 | `toy-dragon` | 木頭小龍 | 1×1 | 矮凳子上坐著一隻手刻的木頭小龍，面朝外 | `q5-water-looks-back` | `detail-tiny-ox` |
| 108 | `cork-line` | 一串軟木 | 2×1 | 一條麻繩串著二十多塊大小軟木，搭在船舷上 | `q5-cork-and-brag` | `detail-rope-ends` |
| 109 | `three-spoons` | 欄杆上的湯匙 | 1×1 | 木欄杆上並排放著三支擦亮的木湯匙 | `q5-sixteen-years-wages` | `detail-ladle-board` |
| 110 | `double-bow-boat` | 兩頭都是船頭 | 2×1 | 一條小船停在水邊，前後兩端都是一樣尖的船頭，中間一塊坐板 | `q3-two-bows`（大道） | `boat-hull` |
| 111 | `hat-on-thorn` | 抄近路的帽子 | 1×1 | 一頂舊氈帽掛在路邊的刺叢上，帽簷沾著草籽 | `q5-near-and-fast`（大道） | `detail-bandit-hats` |

## 第四批：慢慢長出來的東西（154 張，0.5.6）

每個地方在做完幾件事以後，會一階一階多出新的小東西：發芽、修好、有人回來。用很多地方的排前面。

| # | 代號 | 名稱 | 格數 | 畫什麼 | 用在哪裡 | 現在借用 |
|---|---|---|---|---|---|---|
| 112 | `crumbs-sill` | 窗臺的麵包屑 | 1×1 | 窗臺外撒著麵包屑，一隻小褐鳥低頭在啄 | 書塔 | `detail-basket` |
| 113 | `narrow-prints` | 路口的靴印 | 1×1 | 草地上一排窄窄的靴印走得很直，旁邊一排小爪印走到一半就停（貼地） | 書塔 | `detail-floor-marks` |
| 114 | `two-sticks` | 兩根小樹枝 | 1×1 | 草地上直直插著兩根小樹枝，中間隔一條龍的寬度，其中一根有牙印 | 書塔 | `detail-pass-cloth` |
| 115 | `question-jar` | 問問題的罐子 | 1×1 | 寬口陶罐裝滿摺起來的小紙條，罐口還插著一枝筆 | 書塔 | `detail-jar-notes` |
| 116 | `hen-nest` | 不肯起來的母雞 | 1×1 | 一隻褐色母雞坐在新稻草窩裡，眼睛瞪著前面 | 書塔 | `straw` |
| 117 | `chicks-three` | 剛出殼的小雞 | 1×1 | 稻草窩裡三隻溼溼的小雞和裂開的蛋殼，母雞站在旁邊 | 書塔 | `straw` |
| 118 | `chicks-line` | 母雞和小雞 | 1×1 | 母雞後面跟著三隻半大的小雞，最後一隻腳上沾著墨，踩出一排腳印 | 書塔 | `straw` |
| 119 | `ink-flowers` | 洗筆井邊的花 | 1×1 | 黑石頭縫裡一叢小野花，花瓣邊是灰黑色 | 書塔 | `detail-window-pot` |
| 120 | `strawberry-basket` | 紙車上的草莓 | 1×1 | 編籃裡裝著紅草莓，幾顆壓扁了，底下墊著白紙 | 書塔 | `detail-basket` |
| 121 | `blanket-loom-1` | 剛起頭的毯子 | 1×1 | 立著的木織架，底下只織了手掌寬的一條，旁邊放七球不同顏色的羊毛線 | 雲上牧場 | `spindle` |
| 122 | `blanket-loom-2` | 織到一半的毯子 | 1×1 | 同一個織架，毯子織到一半，四種花樣一段一段接起來 | 雲上牧場 | `detail-pass-cloth` |
| 123 | `blanket-loom-3` | 七戶的毯子 | 1×1 | 織好的毯子攤在木架上，七段不同的花樣，中間躺著一隻小羊 | 雲上牧場 | `detail-pass-cloth` |
| 124 | `hoof-flowers` | 蹄印裡的小白花 | 1×1 | 草地上三個羊蹄印，印子裡開滿細小的白花（貼地） | 雲上牧場 | `detail-breathing-grass` |
| 125 | `green-cape` | 門邊的深綠色斗篷 | 1×1 | 牆上的木釘掛著一件深綠色斗篷，領口兩顆木釦子 | 岔路旅店 | `detail-river-cloth` |
| 126 | `cough-sheet` | 有嘴巴的歌譜 | 1×1 | 釘在井邊的歌譜，中間畫著一張張開的嘴巴和一個豬鼻子 | 岔路旅店 | `detail-song-sheet` |
| 127 | `quiet-sheet` | 空兩拍的歌譜 | 1×1 | 釘在井邊的歌譜，中間空兩格，格子裡有兩個小手印 | 岔路旅店 | `detail-song-sheet` |
| 128 | `donkey-clinic` | 釘在柱子上的木板 | 1×1 | 路邊拴驢子的矮木柱，釘一塊空白小木板，地上半根紅蘿蔔（不畫字，1×1 格） | 東橋遺址 | `detail-donkey-rail` |
| 129 | `smithy-wooden-horse` | 爐子邊的小木馬 | 1×1 | 舊木箱上站著一匹手掌大的木刻小馬 | 東境哨站 | `crate` |
| 130 | `deck-potato-1` | 破桶裡的馬鈴薯 | 1×1 | 破桶裡的葉子：裂開的矮木桶裝滿土，長出一叢綠葉，桶邊插著一圈舊叉子 | 晚鐘號 | `detail-window-pot` |
| 131 | `rock-flower` | 石縫裡的黃花 | 1×1 | 石縫的黃花：兩塊灰石頭中間開一朵小黃花，外面用貝殼圍一圈 | 晚鐘號 | `detail-glow-grass` |
| 132 | `shell-game` | 貝殼棋 | 1×1 | 貝殼棋：木板上畫著圓圈，散著十來個貝殼，有的開口朝上，有的蓋著 | 晚鐘號 | `detail-floor-marks` |
| 133 | `deck-potato-2` | 開花的破桶子 | 1×1 | 開花的破桶：同一個矮木桶，葉子長高了，頂上開三朵小白花，桶邊一圈舊叉子 | 晚鐘號 | `detail-window-pot` |
| 134 | `deck-potato-3` | 挖馬鈴薯的日子 | 1×1 | 挖出來的馬鈴薯：同一個矮木桶，土翻開了，桶前面一小堆馬鈴薯，最小的只有釦子大 | 晚鐘號 | `detail-window-pot` |
| 135 | `rope-ring` | 等船的繩圈 | 1×1 | 等船的繩圈：甲板上一捲粗麻繩圍成一圈，中間空著，剛好坐一個人 | 晚鐘號 | `detail-rope-ends` |
| 136 | `little-moths` | 三隻小蛾 | 1×1 | 三隻小蛾：燈座邊停著三隻灰白色小蛾，由大到小排一排 | 晚鐘號 | `detail-lamp-stand` |
| 137 | `fog-bottle` | 裝霧的瓶子 | 1×1 | 裝霧的瓶子：橫躺的玻璃瓶，瓶口探出一個小螺，旁邊一個軟木塞 | 晚鐘號 | `detail-vote-jar` |
| 138 | `horn-spoons` | 借來的角 | 1×1 | 借來的角：矮箱子上排著三支湯匙和三根胡蘿蔔，各綁一條細繩 | 晚鐘號 | `detail-ladle-board` |
| 139 | `nightcap` | 船首像的睡帽 | 1×1 | 船首像的睡帽：毛線織的尖帽子，藍白相間，尖端垂下來一個毛球 | 晚鐘號 | `detail-bandit-hats` |
| 140 | `shark-bread` | 軟軟的鯊魚麵包 | 1×1 | 鯊魚麵包：盤子上一條鯊魚形狀的小麵包，兩顆豆子當眼睛，尾巴少一口 | 晚鐘號 | `table-bread` |
| 141 | `paper-wings` | 小龍的代班翅膀 | 1×1 | 厚紙做的翅膀：一對厚紙剪的大蛾翅膀，中間綁著兩條背帶，靠在石頭上 | 晚鐘號 | `detail-air-rack` |
| 142 | `patched-net` | 小水手補的網 | 1×1 | 格子大小不一的網：一小張攤開的漁網，格子有大有小，角落別著一張紙 | 晚鐘號 | `detail-relay-ropes` |
| 143 | `ladder-step` | 讀紙用的小梯子 | 1×1 | 梯子每一階都纏著繩子，最下面多一階很矮的 | 長明塔 | `ladder` |
| 144 | `chopstick-pot` | 筆筒裡的筷子 | 1×1 | 筆筒裡插著幾枝筆和一根前端全黑的筷子 | 長明塔 | `brushes` |
| 145 | `foot-prints-line` | 排隊的腳印 | 1×1 | 石板上用粉筆畫的一排腳印，有大有小（貼地） | 長明塔 | `detail-floor-marks` |
| 146 | `small-bell-board` | 黑板旁的小鈴鐺 | 1×1 | 小木架上掛一個手指大的鈴鐺，垂著一條拉繩 | 長明塔 | `bell` |
| 147 | `dragon-cushion` | 牆角的舊坐墊 | 1×1 | 木地板上一個舊坐墊，中間壓出一個圓圓的凹洞 | 長明塔 | `bed` |
| 148 | `rice-cake-wall` | 牆上的米糕 | 1×1 | 矮牆上放著一盤切成菱形的白米糕 | 長明塔 | `detail-dish-prize` |
| 149 | `drag-marks` | 拖椅子的印子 | 1×1 | 木地板上兩道椅腳拖過的長印子（貼地） | 長明塔 | `detail-ruts` |
| 150 | `swallow-mud` | 屋簷下的泥巴 | 1×1 | 石牆屋簷下一小團溼泥，一隻燕子貼在旁邊 | 長明塔 | `straw` |
| 151 | `swallow-nest` | 燕子的窩 | 1×1 | 屋簷下像半個碗的泥巴窩，底下釘一塊小木板 | 長明塔 | `straw` |
| 152 | `swallow-chicks` | 四張黃嘴巴 | 1×1 | 泥巴窩裡四張黃黃的嘴巴張開，燕子停在窩邊 | 長明塔 | `straw` |
| 153 | `bean-cups` | 窗臺的豆苗 | 1×1 | 窗臺上一排小木杯，每杯一棵高矮不同的豆苗 | 長明塔 | `detail-floor-sprout` |
| 154 | `queue-goose` | 排隊的鵝 | 1×1 | 一隻白鵝站得很直，脖子伸得長長的 | 長明塔 | `npc-goose` |
| 155 | `dipped-candles` | 剛浸好的蠟燭 | 1×1 | 橫桿上兩根兩根掛著剛浸好的白蠟燭 | 長明塔 | `candles` |
| 156 | `six-stones` | 開會的遊戲 | 1×1 | 草地上五塊大石頭圍一圈，中間一塊特別矮 | 長明塔 | `stone` |
| 157 | `dragon-rolls` | 龍形麵包 | 1×1 | 籃子裡裝著捏成小龍的麵包，翅膀黏在一起 | 長明塔 | `detail-basket` |
| 158 | `crumb-mouse` | 給老鼠的麵包屑 | 1×1 | 木板底下放一小塊麵包屑，木板上畫著一隻小老鼠 | 灰渡 | `detail-look-book` |
| 159 | `kneel-board` | 門前的矮木板 | 1×1 | 門前地上一塊矮木板，旁邊一圈提燈放過的圓印 | 灰渡 | `detail-stable-planks` |
| 160 | `trim-grass` | 石階邊的草 | 1×1 | 石階邊剪短的草，中間留一圈高的（貼地） | 灰渡 | `detail-glow-grass` |
| 161 | `rope-knot` | 柱子上的新繩結 | 1×1 | 木柱上繞著三圈新繩子，打著很緊的結 | 灰渡 | `town-rope` |
| 162 | `lamp-rings` | 木板上的圓印 | 1×1 | 碼頭木板上一圈一圈的小圓印，周圍結著白霜（貼地） | 灰渡 | `detail-floor-marks` |
| 163 | `magpie-one` | 枯樹上的喜鵲 | 1×1 | 一棵矮枯樹，頂上停著一隻黑白喜鵲 | 灰渡 | `dead-tree` |
| 164 | `magpie-twigs` | 樹上的細樹枝 | 1×1 | 同一棵枯樹，樹枝上架著幾根亂亂的細枝，喜鵲叼著一根 | 灰渡 | `dead-tree` |
| 165 | `magpie-two` | 搭到一半的窩 | 1×1 | 同一棵枯樹，樹枝上半個樹枝窩，兩隻喜鵲面對面 | 灰渡 | `dead-tree` |
| 166 | `dandelion` | 石頭縫裡的蒲公英 | 1×1 | 石頭縫裡一朵很矮的蒲公英，絨毛是完整的圓球 | 灰渡 | `detail-glow-grass` |
| 167 | `dandelion-bare` | 蒲公英的桿子 | 1×1 | 石頭縫裡一根蒲公英的空桿子，旁邊飄著兩根絨毛 | 灰渡 | `detail-glow-grass` |
| 168 | `puddle-prints` | 水窪旁的腳印 | 1×1 | 水窪旁一圈大鞋印，水窪裡一圈小爪印（貼地） | 灰渡 | `detail-floor-marks` |
| 169 | `pear-peel` | 一整條梨皮 | 1×1 | 一條長長彎彎的梨皮掛在釘子上，沒有斷 | 晚梨村 | `detail-rope-ends` |
| 170 | `egg-barrel` | 裝了蛋的小木桶 | 1×1 | 手掌大的小木桶裡放著一顆蛋，剛剛好 | 晚梨村 | `barrel` |
| 171 | `borrowed-chairs` | 借來的椅子 | 2×1 | 矮凳、搖椅和倒扣的木桶排成一排，椅背綁著布條 | 晚梨村 | `detail-door-bench` |
| 172 | `crust-dish` | 留給小龍的麵包邊 | 1×1 | 小盤子裝著烤焦的麵包邊，蓋著布，布上壓一顆石頭 | 晚梨村 | `detail-dish-prize` |
| 173 | `milepost-gift` | 路樁旁的梨 | 1×1 | 路樁腳下一小把乾草，上面放一顆梨 | 晚梨村 | `detail-basket` |
| 174 | `pear-twig` | 插著樹枝的土 | 1×1 | 翻過的泥土上插著一根小樹枝，旁邊落著一片梨葉 | 晚梨村 | `detail-pass-cloth` |
| 175 | `pear-blanket` | 蓋著稻草的土 | 1×1 | 一圈小石頭圍著鋪平的稻草，中間插一根小樹枝 | 晚梨村 | `straw` |
| 176 | `pear-sprout` | 冒芽的梨籽 | 1×1 | 稻草縫裡冒出一點綠芽，旁邊一個缺了口的歪碗 | 晚梨村 | `detail-floor-sprout` |
| 177 | `rabbit-gate` | 羊圈裡的兔子 | 1×1 | 一隻灰兔直直坐在木柵門中間，周圍的草吃成一個圓 | 晚梨村 | `detail-basket` |
| 178 | `dyed-yarn` | 梨葉染的毛線 | 1×1 | 繩子上晾著一束束黃綠色的毛線 | 晚梨村 | `detail-q37-line` |
| 179 | `pear-strings` | 屋簷下的梨乾 | 1×1 | 屋簷下掛著一串串梨乾，底下一個歪碗接著糖水 | 晚梨村 | `detail-rope-ends` |
| 180 | `smoke-stool` | 看煙的凳子 | 1×1 | 靠窗的小凳子，窗框上畫著一排彎彎的煙 | 石磨鎮 | `detail-door-bench` |
| 181 | `whose-turn` | 今天輪到誰家 | 1×1 | 門邊的木牌，掛著五片小木片，最前面一片畫著湯鍋 | 石磨鎮 | `detail-notice` |
| 182 | `snow-bricks` | 排好的雪磚 | 1×1 | 雪地上六塊方方的雪磚排成半圈，旁邊一隻毛線手套 | 北倉鎮 | `stone` |
| 183 | `snow-ring` | 圍起來的雪牆 | 1×1 | 齊腰高的雪磚牆圍成一圈，留一個矮矮的小門，門口鋪稻草 | 北倉鎮 | `stone` |
| 184 | `snow-house` | 蓋好的雪屋 | 1×1 | 圓頂小雪屋，屋頂插一把小掃帚，門口透出暖光 | 北倉鎮 | `haystack` |
| 185 | `luffa-1` | 牆腳的絲瓜苗 | 1×1 | 木屋牆腳冒出一棵絲瓜苗，兩片大葉子，旁邊插一根細樹枝 | 舊渡口 | `detail-floor-sprout` |
| 186 | `luffa-2` | 開花的絲瓜 | 1×1 | 絲瓜藤沿著木架往上爬，開著幾朵大黃花，一隻蜜蜂停在花上 | 舊渡口 | `detail-window-pot` |
| 187 | `luffa-3` | 垂下來的絲瓜 | 1×1 | 木架上垂下三條長短不同的絲瓜，藤上綁著一張空白紙條 | 舊渡口 | `detail-window-pot` |
| 188 | `boat-shoes` | 放鞋子的小船 | 1×1 | 巴掌寬的小木船擺在門邊，裡面塞著五、六隻大小不同的鞋 | 舊渡口 | `boat-hull` |
| 189 | `hen-on-eggs` | 坐在石頭上的雞 | 1×1 | 石頭上鋪著乾草，坐著一隻小小的白母雞，肚子底下露出三顆蛋 | 舊渡口 | `straw` |
| 190 | `pea-barrel-1` | 破木桶裡的豆苗 | 1×1 | 矮木桶裝著土，冒出四棵兩片葉子的豆苗，桶板裂了一條縫 | 羊皮紙坊 | `detail-sprout-pot` |
| 191 | `pea-barrel-2` | 開花的豌豆 | 1×1 | 同一個矮木桶，豌豆藤爬上插在桶裡的細木架，開著七朵小白花 | 羊皮紙坊 | `detail-window-pot` |
| 192 | `pea-barrel-3` | 結了豆莢的豌豆 | 1×1 | 同一個矮木桶和木架，藤上掛滿鼓鼓的綠豆莢，桶邊夾著一張空白紙條 | 羊皮紙坊 | `detail-window-pot` |
| 193 | `ear-cap` | 羊耳朵帽 | 1×1 | 碎皮縫的小帽子掛在木釘上，頭頂兩隻垂下來的羊耳朵，拼布深淺不一 | 羊皮紙坊 | `detail-bandit-hats` |
| 194 | `paper-wyverns` | 邊角摺的小飛龍 | 1×1 | 一條細線掛著六、七隻羊皮紙邊角摺的小飛龍，高高低低，有一隻翅膀一大一小 | 羊皮紙坊 | `detail-air-rack` |
| 195 | `path-bent` | 草地上的靴印 | 1×1 | 草地上一排靴印，草只是彎下去（貼地） | 梨坡關 | `detail-ruts` |
| 196 | `path-narrow` | 窄窄的路 | 1×1 | 草地上一條窄窄的土路，鞋印疊著鞋印（貼地） | 梨坡關 | `detail-ruts` |
| 197 | `path-wide` | 踩寬的路 | 1×1 | 草地上一條可以兩人並排的土路，路邊堆著撿出來的小石頭（貼地） | 梨坡關 | `detail-ruts` |
| 198 | `robin-stake` | 木樁上的小鳥 | 1×1 | 一隻紅胸口的小鳥停在木樁頂上 | 梨坡關 | `npc-hawk` |
| 199 | `berry-dish` | 一碟野莓 | 1×1 | 淺木碟裡裝著紫色野莓 | 梨坡關 | `detail-dish-prize` |
| 200 | `patch-curtain` | 拼布門簾 | 1×1 | 門口掛著一塊厚門簾，用六塊不同顏色的舊斗篷拼成 | 梨坡關 | `detail-pass-cloth` |
| 201 | `shout-line` | 比誰喊得遠 | 1×1 | 草地上一條白粉線，線後面有幾對小腳印（貼地） | 梨坡關 | `detail-floor-marks` |
| 202 | `small-broom-flowers` | 石頭堆前的小掃帚 | 1×1 | 地上一把小掃帚，旁邊排著十四朵不一樣的小野花 | 路塔 | `detail-boots-broom` |
| 203 | `staff-rack` | 門邊的手杖 | 1×1 | 木架上插著十來支削好的木手杖，其中一支底下沾著泥 | 路塔 | `detail-ladle-board` |
| 204 | `melon-seedling` | 長了瓜苗的車 | 2×1 | 拆了輪子的舊車，車板小草裡冒出一棵兩片圓葉的瓜苗 | 路塔 | `cart` |
| 205 | `melon-flower` | 開黃花的車 | 2×1 | 同一臺舊車，瓜藤爬過車輪，開三朵黃花，一隻蜜蜂 | 路塔 | `cart` |
| 206 | `melon-fruit` | 結了瓜的車 | 2×1 | 同一臺舊車，藤蔓中間躺著一顆圓瓜，底下墊著稻草 | 路塔 | `cart` |
| 207 | `sour-apples` | 井邊的小蘋果 | 1×1 | 小籃子裝著小顆的青蘋果，旁邊一塊空白木牌 | 路塔 | `detail-basket` |
| 208 | `stove-cat` | 進來的貓 | 1×1 | 一隻灰貓蜷在爐子前面睡覺 | 路塔 | `town-leopard-cat` |
| 209 | `stone-path` | 石頭排的小路 | 1×1 | 草地上小石頭一顆一顆排成一條路，往右邊延伸（貼地） | 路塔 | `detail-loft-pebbles` |
| 210 | `rope-mat` | 紅繩腳墊 | 1×1 | 門口一塊用舊紅繩編的長方腳墊 | 路塔 | `detail-rope-ends` |
| 211 | `crawl-crab` | 粉筆線的尾巴 | 1×1 | 石板地上一條粉筆線，繞兩個彎，最後變成一隻螃蟹（貼地） | 衡塔 | `detail-floor-marks` |
| 212 | `crutch` | 當馬騎的拐杖 | 1×1 | 一支新削的木拐杖靠在木柱旁，握把纏著布 | 衡塔 | `detail-ladle-board` |
| 213 | `fire-ring` | 燒黑的圓圈 | 1×1 | 石板上一圈燒黑的印子，旁邊兩塊當椅子的石頭（貼地） | 衡塔 | `detail-floor-marks` |
| 214 | `barrow` | 洗好的獨輪車 | 1×1 | 空的木頭獨輪車，兩邊把手各晾一隻小手套 | 衡塔 | `crate` |
| 215 | `wheat-seed` | 車輪印裡的麥粒 | 1×1 | 泥地的車輪印裡卡著一排麥粒，冒出白白的短根（貼地） | 衡塔 | `detail-ruts` |
| 216 | `wheat-short` | 車輪印裡的麥苗 | 1×1 | 車輪印裡一排手指高的麥苗，三根樹枝斜斜圍著 | 衡塔 | `detail-floor-sprout` |
| 217 | `wheat-ankle` | 結霜的麥苗 | 1×1 | 一排腳踝高的深綠麥苗，葉尖結著白霜，樹枝圍欄多綁一條布 | 衡塔 | `detail-floor-sprout` |
| 218 | `board-beans` | 豆子棋 | 1×1 | 石板地上用炭筆畫的方格棋盤，散著深淺兩色的豆子（貼地） | 衡塔 | `detail-floor-marks` |
| 219 | `yellow-dog` | 排隊的黃狗 | 1×1 | 一隻黃狗坐得很直，前面放一個木碗 | 衡塔 | `npc-king-dog-rest` |
| 220 | `onion-strings` | 梁上的洋蔥 | 1×1 | 橫梁上垂下三串洋蔥，繩頭各打不同的結 | 衡塔 | `detail-rope-ends` |
| 221 | `potato-cup` | 冒芽的番薯 | 1×1 | 破杯子裡的番薯：缺了口的陶杯裝著水，一顆番薯卡在杯口，冒出三片心形的小葉子 | 七井礦場 | `detail-window-pot` |
| 222 | `stone-chime` | 石頭琴 | 1×1 | 石頭琴：矮木架上用麻繩吊著七塊由大到小的石頭，旁邊靠一支小木槌 | 七井礦場 | `detail-loft-pebbles` |
| 223 | `potato-vine` | 爬上窗框的番薯藤 | 1×1 | 爬上窗框的番薯藤：同一個破陶杯，藤蔓沿著麻繩往上爬，掛滿心形的葉子 | 七井礦場 | `detail-window-pot` |
| 224 | `potato-cuttings` | 分出去的番薯枝 | 1×1 | 一排番薯枝：矮木架上排著五個不一樣的舊杯子，各插一截帶葉子的番薯枝 | 七井礦場 | `detail-window-pot` |
| 225 | `snow-well` | 雪堆的井 | 1×1 | 雪堆的井：用水桶倒出來的雪磚圍成一圈小井，井口放一個冒煙的陶壺 | 七井礦場 | `stone` |
| 226 | `stone-sun` | 畫在石壁上的太陽 | 1×1 | 石壁上的太陽：深灰色石壁上用白粉筆畫的太陽和一朵雲，線條粗粗的 | 七井礦場 | `detail-floor-marks` |
| 227 | `padded-pole` | 墊了布的扁擔 | 1×1 | 墊布的扁擔：靠牆的扁擔，中間裹著厚布，兩頭各一個空水桶 | 七井礦場 | `detail-post` |
| 228 | `bark-ramp` | 箱子走的斜板 | 1×1 | 門檻的斜板：一塊短木板斜斜靠在石門檻上，板面有一排小方印 | 七井礦場 | `detail-stable-planks` |
| 229 | `half-feather-hat` | 只剩半根的羽毛 | 1×1 | 剩半根羽毛的帽子：寬邊舊帽子掛在木柵上，帽帶插著一根只剩半截的黃褐色羽毛 | 七井礦場 | `detail-bandit-hats` |
| 230 | `bean-chess` | 豆子棋 | 1×1 | 豆子棋：木板上用炭筆畫的棋盤格，一邊放豆子，一邊放小石頭 | 七井礦場 | `detail-dish-prize` |
| 231 | `cup-flower` | 破杯子裡的花苗 | 1×1 | 破杯子裡的花苗：缺口的木杯裝著紅土，冒出兩片圓圓的嫩葉 | 七井礦場 | `detail-floor-sprout` |
| 232 | `net-hammock` | 掛在樹中間的網 | 1×1 | 樹中間的繩網：兩根矮木樁中間掛著一張舊麻繩打成的吊網，往下彎成小船的樣子 | 七井礦場 | `net` |
| 233 | `boot-bed` | 娃娃的靴子床 | 1×1 | 靴子床：一隻舊的大靴子橫躺著，鞋口鋪一條摺好的格子手帕，露出布娃娃的頭 | 七井礦場 | `detail-boots-broom` |
| 234 | `iron-face` | 會長鬍子的臉 | 1×1 | 會長鬍子的臉：木盤底畫著一張圓臉，黑色鐵沙堆成鬍子和頭髮，盤邊放一塊黑石頭 | 七井礦場 | `detail-bread-board` |
| 235 | `cup-stack` | 疊起來的杯子 | 1×1 | 一排木杯疊成小塔，最邊邊那個杯口缺一角 | 星塔 | `detail-vote-jar` |
| 236 | `bent-nails` | 一罐彎釘子 | 1×1 | 寬口陶罐裝滿彎彎的鐵釘，旁邊一塊扁石頭 | 星塔 | `detail-nail-box` |
| 237 | `brass-tube` | 窗邊的銅筒子 | 1×1 | 擦亮的銅筒子架在窗臺的木座上，底下多墊一塊木頭 | 星塔 | `detail-look-book` |
| 238 | `snowdrop-tip` | 雪裡的綠尖尖 | 1×1 | 雪地裡冒出三個綠色的小尖，周圍一圈小石頭 | 星塔 | `detail-glow-grass` |
| 239 | `snowdrop-bud` | 低頭的花苞 | 1×1 | 雪裡一小叢細長的綠葉，垂著一個白色花苞，旁邊一個倒扣的鍋子 | 星塔 | `detail-glow-grass` |
| 240 | `snowdrop-bloom` | 五朵雪滴花 | 1×1 | 雪裡五朵低著頭的白色雪滴花，旁邊一圈小石頭 | 星塔 | `detail-window-pot` |
| 241 | `goat-on-table` | 桌上的羊 | 1×1 | 一隻山羊站在晒太陽的木桌上，桌角放著一個杯子 | 星塔 | `sheep` |
| 242 | `snowmen-line` | 排隊的雪人 | 1×1 | 四個小雪人排成一直排，頭上都戴著木桶蓋 | 星塔 | `stone` |
| 243 | `barrel-sled` | 木桶片雪橇 | 1×1 | 用桶子木片做的小雪橇，兩頭翹起，繫一條繩子 | 星塔 | `detail-stable-planks` |
| 244 | `fourth-rule` | 新刻的規矩 | 1×1 | 港口的木牌底下多一片新木板，纏著三圈黃蠟線 | 三燈港 | `detail-harbor-sign` |
| 245 | `happy-mackerel` | 兩條小鯖魚 | 1×1 | 刻著水痕的石頭上有兩條小鯖魚，一條頭朝下，一條頭朝上 | 三燈港 | `stone` |
| 246 | `boat-tags` | 一串船的木牌 | 1×1 | 一條繩子串著十來塊小木牌，每塊畫著不一樣的小船記號 | 潮塔 | `detail-air-rack` |
| 247 | `gull-eggs` | 草堆裡的三顆蛋 | 1×1 | 草堆裡三顆灰綠色帶黑點的蛋，旁邊插一塊空白小木片 | 潮塔 | `straw` |
| 248 | `gull-chicks` | 三隻小海鷗 | 1×1 | 三隻灰色絨毛亂翹的小海鷗，張著嘴 | 潮塔 | `straw` |
| 249 | `gull-hop` | 學飛的小海鷗 | 1×1 | 三隻半大的小海鷗排在木箱上，第一隻張開翅膀 | 潮塔 | `crate` |
| 250 | `tiny-boats` | 手指長的船 | 1×1 | 木板上排著五艘手指長的木刻小船 | 潮塔 | `detail-bday-boats` |
| 251 | `kettles-row` | 排隊的水壺 | 1×1 | 井邊排著五個大小不同的水壺，壺嘴同一邊，最小的蓋著菜葉 | 塔前廣場 | `detail-dou-bucket` |
| 252 | `bowls-helmet` | 倒扣的碗 | 1×1 | 一排倒扣的碗，最後一個是舊頭盔 | 塔前廣場 | `detail-dish-prize` |
| 253 | `sparrow-bath` | 爪印裡的水 | 1×1 | 石板上一個深深的龍爪印積著水，兩隻麻雀在洗澡（貼地） | 塔前廣場 | `detail-wash-basin` |
| 254 | `cloth-strips` | 包手指的布條 | 1×1 | 一捲白布條和幾截剪好的短布條 | 塔前廣場 | `detail-river-cloth` |
| 255 | `clean-stone` | 乾淨的石板 | 1×1 | 石板地中間有一小塊特別乾淨的圓（貼地） | 塔前廣場 | `detail-floor-marks` |
| 256 | `duty-box` | 值日的小木盒 | 1×1 | 小木盒裡放著一截粉筆、一條圍巾和兩顆糖 | 塔前廣場 | `detail-nail-box` |
| 257 | `big-hat` | 太大的帽子 | 1×1 | 釘子上掛著一頂太大的帽子，帽裡塞了一圈羊毛 | 塔前廣場 | `detail-bandit-hats` |
| 258 | `pear-tub` | 水桶裡的梨樹苗 | 1×1 | 破木桶裡種著一棵細細的梨樹苗，三片葉子 | 塔前廣場 | `detail-sprout-pot` |
| 259 | `pear-tub-quilt` | 圍著棉被的樹苗 | 1×1 | 同一個木桶，外面圍著一條棉被，三片葉子露在上面 | 塔前廣場 | `detail-sprout-pot` |
| 260 | `pear-old` | 很老的梨樹 | 1×1 | 一棵老梨樹，樹幹卡著一圈生鏽的桶箍，樹下一籃梨 | 塔前廣場 | `tree-oak-1` |
| 261 | `map-chalk` | 跳地圖 | 1×1 | 石板地上一張粉筆畫的大地圖，每個鎮一個圓圈（貼地） | 塔前廣場 | `detail-floor-marks` |
| 262 | `map-carved` | 刻在地上的地圖 | 1×1 | 石板上刻著一張大地圖，圓圈的邊被鞋子磨平（貼地） | 塔前廣場 | `detail-floor-marks` |
| 263 | `roasted-apples` | 爐邊的蘋果 | 1×1 | 爐邊一排烤到皺皮的蘋果 | 塔前廣場 | `detail-basket` |
| 264 | `patch-blanket` | 拼起來的毯子 | 1×1 | 用條紋、格子和麵粉袋拼成的毯子 | 塔前廣場 | `detail-sewing-basket` |
| 265 | `swallow-row` | 一整排燕子窩 | 2×1 | 石牆屋簷下一排新舊不同的燕子泥窩 | 塔前廣場 | `straw` |

### 六年級支線〈星塔〉加的（25 張，都是 1×1 格；不在上面 265 張的編號裡）

| 代號 | 名稱 | 畫什麼 | 用在哪裡 | 現在借用 |
|---|---|---|---|---|
| `paw-towel` | 擦腳布 | 掛在木釘上的粗布，上面印著好幾個圓圓的灰色爪印 | `q6-bronze-rim` | `detail-soldier-blanket` |
| `chestnut-root` | 破碗裡的栗子 | 缺角的陶碗裝著沙子，一顆裂開的栗子伸出短短的白根 | `q6-jumping-chestnuts` | `detail-sprout-pot` |
| `anvil-needles` | 砧子上的三根針 | 黑色鐵砧的側面吸著三根細針，頭尾相接往下垂 | `q6-north-is-finn` | `detail-rope-ends` |
| `window-chip` | 窗縫的木片 | 木窗留著一條縫，縫裡卡一片刻著小羊的木片 | `q6-six-headaches` | `detail-name-slips` |
| `snow-ruler` | 量雪的木棍 | 插在雪堆上的木棍，刻著一格一格的線，最上面一條旁邊刻著小小的龍角 | `q6-snow-stall` | `detail-post` |
| `iron-fish` | 會響的鐵魚 | 用細繩掛在門把上的小鐵魚，磨得發亮 | `q6-two-suppers` | `detail-rope-ends` |
| `shared-pillow` | 兩個名字的枕頭 | 鼓鼓的麻布枕頭，正中間縫著一條紅線 | `q6-star-shift` | `detail-roll-beds` |
| `dough-bucket` | 長大的麵團 | 木桶的蓋子被發起來的白麵團頂開，麵團鼓出桶口 | `q6-soup-round` | `detail-dou-bucket` |
| `snow-parcel` | 包起來的雪 | 用羊毛氈裹了好幾層、拿繩子綁緊的大包，底下滲出一點點水 | `q6-snowman-coat` | `detail-goods` |
| `sock-bird` | 襪子裡的鳥 | 雪地竹竿上綁著一隻舊毛線襪，襪口探出一隻小鳥的頭 | `q6-walk-straight` | `detail-post` |
| `wood-chime` | 木片串成的風鈴 | 一串小木片用細繩掛著，跟銅鈴並排 | `q6-six-headaches` | `detail-name-slips` |
| `bell-hourglass` | 綁鈴鐺的沙漏 | 木架沙漏，中間綁著一個小銅鈴 | `q6-star-shift` | `detail-eb-hourglass` |
| `foot-outline` | 地上的腳印 | 地板上用白粉描出一雙腳印，外面再描一圈大的 | `q6-star-shift` | `detail-floor-marks` |
| `shoulder-pads` | 一排肩墊 | 牆上一排木釘，掛著幾塊縫了不同圖案的布墊 | `q6-soup-round` | `detail-sewing-basket` |
| `straw-knights` | 稻草小盔甲 | 窗臺上站著一排稻草編的小盔甲人，其中一個沒有頭 | `q6-snowman-coat` | `detail-straw` |
| `snowball-board` | 雪球的木板 | 木板上用墨線畫著大小不同的雪球，前面擺著一顆真的雪球 | `q6-snowman-coat` | `detail-vote-jar` |
| `candle-chess` | 蠟燭頭棋子 | 石頭上的棋盤，棋子是短短的蠟燭頭，一胖一瘦兩個國王 | `q6-fat-candles` | `detail-jar-notes` |
| `red-thread` | 一長條紅線 | 木欄杆上繞了好幾圈的紅線，線頭垂下來 | `q6-fat-candles` | `detail-rope-ends` |
| `lid-queue` | 排隊的桶蓋 | 三個靠牆立著的圓木桶蓋，大小不一 | `q6-whose-snow` | `detail-stable-planks` |
| `bitten-lid` | 咬過的桶蓋 | 圓木桶蓋，邊緣缺了一口，留著一排齒印 | `q6-whose-snow` | `detail-stable-planks` |
| `goose-notice` | 找鵝的紙條 | 釘在木板上的小紙條，畫著一隻用虛線描出來的鵝 | `q6-every-voice` | `detail-name-slips` |
| `apron-peg` | 出借的圍裙 | 木釘上掛著一條舊圍裙，別著一張小紙條 | `q6-every-voice` | `trace-mittens-nail` |
| `walk-riddle` | 猜腳印 | 雪地上一排腳印，兩個近，一個遠 | `q6-every-voice` | `detail-floor-marks` |
| `green-ring` | 留著綠葉的碗 | 空的陶碗，碗底黏著一小片扁扁的綠葉子 | `q6-garlic-sprout` | `trace-warm-bowl` |
| `garlic-rope` | 編到一半的草繩 | 掛在釘子上的草編繩，歪歪扭扭，中間留著三個圈 | `q6-garlic-sprout` | `detail-rope-ends` |

### 六年級支線〈書塔〉〈衡塔〉〈潮塔〉〈路塔〉加的（69 張待畫，已收下的 45 張不列；不在上面 265 張的編號裡）

| 代號 | 名稱 | 格數 | 畫什麼 | 用在哪裡 | 現在借用 |
|---|---|---|---|---|---|
| `broom-pan-stall` | 老木和老木的攤子 | 1×1 | 小木攤，左邊插著三把掃帚，右邊疊著三個竹畚箕，上面一塊空白木招牌 | 衡塔 | `stall` |
| `wheat-corner` | 牆角的小麥田 | 1×1 | 牆角一小塊翻鬆的土，三條淺溝冒出短短的麥苗，最旁邊放一顆白石子 | 衡塔 | `detail-floor-sprout` |
| `wait-chair` | 等很久的人坐的椅子 | 1×1 | 舊木椅，椅腳鋸得有點不平，其中一腳墊著瓦片，椅背有一塊空白木板 | 衡塔 | `detail-door-bench` |
| `eight-knots` | 打了八個結的繩子 | 1×1 | 一條粗麻繩掛在木釘上，由上往下八個歪歪扭扭的大結 | 衡塔 | `detail-rope-ends` |
| `snore-band` | 打呼樂隊的樂器 | 1×1 | 空木箱上放著一把舊鋸子和一個沒有蓋子的鐵水壺，旁邊一根小木棒 | 衡塔 | `crate` |
| `wood-slip` | 「六十」木片 | 1×1 | 一片薄木片插在燒黑的火堆旁，木片空白，底下壓著幾顆排成一列的石子 | 衡塔 | `detail-post` |
| `bowl-two-stools` | 裝石子的碗 | 1×1 | 兩張矮小的木凳，中間一個裝滿小石子的陶碗，最上面一顆是蠶豆 | 衡塔 | `detail-loft-pebbles` |
| `two-goat-kids` | 一袋和兩袋 | 1×1 | 兩隻黑白小山羊擠在一起，大的趴著，小的站在大的背上 | 衡塔 | `sheep` |
| `short-post` | 綁動物的矮木樁 | 1×1 | 一根矮木樁，上面釘一塊空白小木牌，綁著一條空的細繩圈 | 衡塔 | `detail-post` |
| `spare-laces` | 寇爾的備用鞋帶 | 1×1 | 小木盒釘在桌腳上，垂著三條棕色鞋帶，最低的一條咬斷了一截 | 衡塔 | `detail-rope-ends` |
| `apple-barrel` | 漏水的蘋果桶 | 1×1 | 裝滿黑土的舊木桶，桶縫滲出一點水，桶身用紅漆畫一個圓圓的東西，沒有字 | 衡塔 | `barrel` |
| `charcoal-fingers` | 借來的手指頭 | 1×1 | 石板地上用木炭畫的一排手指和腳趾，最後面接著一根龍爪和一條貓尾巴（貼地） | 衡塔 | `detail-floor-marks` |
| `cushion-row` | 晒太陽的坐墊 | 2×1 | 牆邊靠著五個厚薄不一的舊坐墊，最厚的那個上面睡著一隻貓 | 潮塔 | `sacks` |
| `sock-and-slate` | 等人領的襪子 | 1×1 | 短繩上夾著一隻條紋襪子，旁邊掛一塊小黑板，黑板留白 | 潮塔 | `detail-q37-line` |
| `lidded-buckets` | 「龍請走這邊」 | 1×1 | 三個木桶都蓋著蓋子，蓋子上各壓一塊石頭 | 潮塔 | `detail-boat-tag` |
| `high-chair` | 看水的高腳椅 | 1×1 | 一張像梯子的高腳木椅，旁邊靠著一張矮凳子 | 潮塔 | `ladder` |
| `shoe-crab` | 排隊的鞋子 | 1×1 | 沙地邊一排六隻舊鞋，有一隻鞋裡露出小螃蟹的鉗子 | 潮塔 | `detail-spare-boots` |
| `melon-vine-patch` | 船塢後面的菜圃 | 1×1 | 一小塊黑土菜圃，藤上結著三顆黃底白條紋的小瓜 | 潮塔 | `detail-cabbage-patch` |
| `palm-board` | 畫著手掌的木牌 | 1×1 | 木架上掛著一塊小木牌，畫著一隻手掌朝外、五指張開的手 | 潮塔 | `detail-boat-tag` |
| `plate-in-path` | 倒扣的盤子 | 1×1 | 石板路邊嵌著一個倒扣的白盤子，藍花紋，缺一角（貼地） | 路塔 | `detail-dish-prize` |
| `sapling-frame` | 八片葉子的小樹 | 1×1 | 木架撐著一棵細細的小樹，八片葉子，影子裡縮著一隻貓 | 路塔 | `detail-floor-sprout` |
| `ring-of-grass` | 洗杯水澆的草 | 1×1 | 石板縫裡長出一圈特別綠的短草，圍成圓圈（貼地） | 路塔 | `detail-floor-sprout` |
| `egg-basket-crack` | 收船費的籃子 | 1×1 | 鋪著乾草的籃子，裡面有五顆蛋，其中一顆裂了一條縫 | 路塔 | `detail-basket` |
| `boot-beanstalk` | 種在靴子裡的豆苗 | 1×1 | 一隻舊皮靴裝著土，長出一棵豆苗，沿著拉直的鞋帶往上爬 | 路塔 | `detail-sprout-pot` |
| `tiny-footprints` | 來回三趟的鞋印 | 1×1 | 泥地上一排小孩的鞋印，來回交錯（貼地） | 路塔 | `detail-ruts` |
| `two-bells-post` | 掛著兩個鈴的木竿 | 1×1 | 一根木竿掛著一大一小兩個銅鈴 | 路塔 | `bell` |
| `flat-bread-stall` | 壓扁的麵包夾菜 | 1×1 | 小攤子的木板上疊著壓得很扁的麵包，邊邊露出青菜 | 路塔 | `detail-soup-stall` |
| `wobbly-chair` | 四隻腳的椅子 | 1×1 | 四隻腳長短不一的小木椅，底下墊著木屑 | 潮塔 | `detail-hall-bench` |
| `low-workbench` | 矮矮的刨木桌 | 1×1 | 孩子高度的矮木工桌，桌上有捲捲的刨花 | 潮塔 | `table` |
| `small-copper-bell` | 六點敲的小銅鐘 | 1×1 | 木架上的小銅鐘，地上有孩子的鞋印 | 潮塔 | `bell` |
| `hanging-pot` | 掛起來的破鍋子 | 1×1 | 木架上倒掛的破鍋子，旁邊繫著木槌 | 潮塔 | `detail-pot-beans` |
| `red-cloth-roster` | 看紅布的班表 | 1×1 | 綁著紅布條的木牌，上面兩排炭筆勾，每排旁邊一個手套印，不寫字 | 潮塔 | `detail-relay-roster` |
| `painted-toy-boats` | 畫了白線的小船 | 1×1 | 一排油布摺的小船，船身畫著白線 | 潮塔 | `detail-bday-boats` |
| `hermit-crab-boat` | 寄居蟹住的小船 | 1×1 | 油布小船裡探出一隻寄居蟹，門口排著圓石子 | 潮塔 | `boat-hull` |
| `row-of-hand-lamps` | 晚回來的人拿的燈 | 1×1 | 木架上一排有罩子的手提燈 | 潮塔 | `lamp` |
| `sail-curtain-stall` | 窗簾攤 | 1×1 | 掛著舊帆布窗簾的小攤子 | 潮塔 | `stall` |
| `floating-seconds-board` | 拉斯今天幾秒 | 1×1 | 木板上一排長短不一的粉筆線，下面釘著一小塊軟木，不寫字 | 潮塔 | `detail-shift-board` |
| `watering-tags` | 澆蔥的木牌 | 1×1 | 掛在船邊的四塊小木牌 | 潮塔 | `detail-boat-tag` |
| `new-duty-list` | 重新寫過的輪班表 | 1×1 | 木板上一張大紙，畫著一欄一欄的格子，格子裡只有粗細深淺不同的短墨線，不寫字 | 路塔 | `detail-relay-roster` |
| `stand-in-list` | 多了一欄的輪班表 | 1×1 | 一張畫著格子的大紙，右邊多貼了一長條顏色較白的紙，上面只有短墨線，不寫字 | 路塔 | `detail-relay-roster` |
| `twelve-walk-tags` | 十二塊小木片 | 1×1 | 木樁上掛著十二塊小木片，有四塊翻過來 | 路塔 | `detail-post` |
| `burnt-crust-plate` | 刮下來的鍋巴 | 1×1 | 盤子裡黑黑脆脆的鍋底 | 路塔 | `detail-dish-prize` |
| `four-village-map-goose` | 四個村子的大地圖 | 1×1 | 畫著四個村子、大南瓜和大鵝的地圖 | 路塔 | `detail-map-corner` |
| `four-village-map-stone` | 四個村子的大地圖 | 1×1 | 桌上的大地圖，一顆石頭壓在其中一個村子上 | 路塔 | `detail-map-corner` |
| `seven-things-sign` | 守路的人寫的牌子 | 1×1 | 木頭路牌上七行短墨線，每行前面一個小圖（樹、青蛙、水波、橋、魚、棋盤），第一行旁邊畫一張皺起來的臉，不寫字 | 路塔 | `detail-post-hung` |
| `hooks-by-new-door` | 掛溼衣服的鉤子 | 1×1 | 新門邊的一排木鉤，掛著孩子的溼衣服 | 路塔 | `detail-m3gone-cloaks` |
| `carpenter-bench` | 描線用的紅漆筆 | 1×1 | 木工長桌，左邊放一個小方箱，右邊放一個箍了三圈的圓桶，桌上有刨花 | 衡塔 | `detail-sill-toolbox` |
| `box-barrel-cloth` | 蓋著布的箱子和桶子 | 1×1 | 一塊舊布蓋著並排的方箱和圓桶，布底下露出一點方的角和圓的邊 | 衡塔 | `detail-pass-cloth` |
| `cart-flag` | 車尾巴的舊戰旗 | 1×1 | 半面破破的舊旗子靠在車邊，旗桿綁著一小條紅布 | 衡塔 | `detail-post` |
| `number-ring` | 報數的圓圈 | 1×1 | 石板地上一個粉筆大圓圈，圈裡一格一格，其中一格畫著小紅帽，不寫字（貼地） | 衡塔 | `detail-floor-marks` |
| `two-slates` | 兩塊對人數的小黑板 | 1×1 | 兩個木樁凳中間靠著兩塊空白小黑板，旁邊一小截粉筆 | 衡塔 | `detail-rose-slate` |
| `mister-stone` | 石頭先生 | 1×1 | 一顆半人高的圓石頭，用炭筆畫了眼睛、粗眉毛和一撮小鬍子 | 衡塔 | `stone` |
| `note-clip` | 佔位子的紙條 | 1×1 | 木夾子夾著一疊皺皺的小紙條，紙上只畫墨線，不寫字 | 衡塔 | `detail-note-stack` |
| `knock-bucket` | 敲門用的水桶 | 1×1 | 倒放的矮木桶，桶底中間有一塊敲白的痕跡，旁邊靠著一塊小木板（空白） | 衡塔 | `barrel` |
| `two-aprons` | 擋水的圍裙 | 1×1 | 短繩上晾著一大一小兩件圍裙，大的溼了一大片還在滴水，小的是乾的 | 衡塔 | `detail-q37-line` |
| `wall-ducks` | 牆上的鴨子 | 1×1 | 石牆上用炭筆畫的一排小鴨子，第二隻是長了兩隻腳的蘿蔔 | 衡塔 | `detail-charcoal-marks` |
| `chipped-pot` | 叫「還可以」的鍋子 | 1×1 | 邊緣缺了一角的黑鐵湯鍋，把手上綁著一塊空白小木牌 | 衡塔 | `detail-pot-beans` |
| `small-pot-bowls` | 專門煮焦的小鍋 | 1×1 | 矮爐子上一個小鐵鍋，旁邊七個空木碗排成一排 | 衡塔 | `detail-pot-beans` |
| `onion-lid-pot` | 蓋著蓋子的小鍋 | 1×1 | 一個蓋著蓋子的小鐵鍋，蓋子正中間放一顆洋蔥，旁邊一個倒扣的乾淨木碗 | 衡塔 | `detail-pot-beans` |
| `bamboo-jar` | 空的竹筒 | 1×1 | 掛在木釘上的大竹筒，筒口露出一把湯勺、一隻條紋襪子和半截蠟燭 | 衡塔 | `detail-vote-jar` |
| `patch-sacks-line` | 晾空袋子的繩子 | 1×1 | 短繩上晾著幾個空麻袋，補丁朝外，其中一塊灰色補丁像星星也像烏龜 | 衡塔 | `detail-q37-line` |
| `back-to-back-stools` | 守夜的兩張凳子 | 1×1 | 兩張矮木凳背靠背擺著，中間放一盞小油燈和一塊空白小木板 | 衡塔 | `detail-sill-bench` |
| `crutch-rack` | 借拐杖的架子 | 1×1 | 木架上插著五支長短不一的木拐杖，握把包著不同顏色的布，其中一支包藍布 | 衡塔 | `detail-air-rack` |
| `door-blackboard` | 門板黑板 | 1×1 | 刷黑的舊木門板靠牆立著，還留著鐵門把，上面有粉筆擦過的白痕，底下一小截粉筆 | 衡塔 | `detail-rose-slate` |
| `written-lid` | 寫滿字的鍋蓋 | 1×1 | 靠在木箱上的大木鍋蓋，背面有一圈一圈的炭筆細痕（不寫字），旁邊一把大湯勺 | 衡塔 | `detail-soup-stall` |
| `eleven-shelf` | 十一格的架子 | 1×1 | 釘在木架上的十一個小格子，放著蛋、蒜、豆子、小湯匙，最邊邊一格用蓋子和石頭壓著 | 衡塔 | `detail-home-shelf` |
| `loan-logs` | 「先借」的木頭 | 1×1 | 兩塊鋸平的短木頭，一塊正放、一塊翻過來蓋著，側面有兩道炭筆字痕（不寫字） | 衡塔 | `town-logs` |
| `empty-stool` | 約瑟的空凳子 | 1×1 | 一張舊木凳，凳腳擦得很乾淨，凳面有一塊磨亮的地方，旁邊一小袋鹽 | 衡塔 | `detail-door-bench` |
| `sorted-basket` | 挑菜的籃子 | 1×1 | 竹籃裡整齊的菜葉和切小的蘿蔔塊，旁邊單獨放一大塊蘿蔔，插著空白小木片 | 衡塔 | `detail-basket` |

## 第五批：國一（60 張，0.6.13）

規格和前面相同。圖上不寫字。

### 梨坡關（10 張）

| 代號 | 名稱 | 佔地 | 畫什麼 | 現在借用 |
|---|---|---|---|---|
| `tomorrow-board` | 明天吃什麼 | 1×1 | 立在長桌邊的木板，三排小洞上各畫一顆豆子、一片菜葉、一塊餅，插著長短不同的麥稈 | `detail-ladle-board` |
| `two-side-book` | 哈根的新本子 | 1×1 | 攤在石頭上的厚本子，用縫銅扣的彩色線縫起來，中間畫一條直線 | `detail-night-book` |
| `half-ladle` | 第一碗的勺子 | 1×1 | 掛在門邊的長柄木勺，勺子內側一半的地方有一道刻線，旁邊貼一張寫滿小字的紙 | `detail-ladle-board` |
| `weather-ledger` | 對帳的天氣本 | 1×1 | 木箱上攤開的厚簿子，左右兩欄小字，上面壓著一根羽毛 | `detail-forecast-board` |
| `rope-and-ruler` | 屋簷下的量繩 | 1×1 | 石屋屋簷下掛著一捆打了結的麻繩，尾端綁紅布，旁邊牆上釘一根木尺 | `detail-rope-ends` |
| `two-stools` | 兩張小凳子 | 1×1 | 兩張並排的小木凳，一高一矮，椅面上各放一條摺好的毯子 | `trace-stool-bowl` |
| `level-board` | 墊平的木板 | 1×1 | 帳篷邊緣底下墊著一塊厚木板，上面停著一顆梨子 | `detail-stable-planks` |
| `thumb-candy-jar` | 麥芽糖罐 | 1×1 | 裝著紙包麥芽糖的大玻璃罐，木蓋上有一個清楚的指印 | `detail-jar-notes` |
| `side-candle` | 牆邊的蠟燭架 | 1×1 | 貼著石牆放的小鐵燭架，燭光從旁邊照出牆上一條條刻痕的影子 | `detail-charcoal-marks` |
| `cost-board` | 寫著進價的牌子 | 1×1 | 掛在貨架上的木牌，密密寫著進價和路費，旁邊釘著一頁帳本 | `detail-notice-new` |

### 晚梨村（13 張）

| 代號 | 名稱 | 佔地 | 畫什麼 | 現在借用 |
|---|---|---|---|---|
| `chair-by-road` | 最外面的椅子 | 1×1 | 長桌靠路口的一端擺著一張圓面木凳，凳腳旁邊一小塊踩禿的草地，不畫人 | `detail-door-bench` |
| `marble-ring-boots` | 圈子旁邊的靴印 | 1×1 | 泥地上一個圓圈，圈子旁邊一雙很大很深的靴印和一雙小腳印，圖上不要畫彈珠 | `detail-floor-marks` |
| `hatted-pears` | 戴帽子的梨 | 1×1 | 兩顆木刻的梨並排掛在繩子上，各戴一頂大小不同的綠色毛線小帽 | `detail-rope-ends` |
| `two-odd-flowers` | 沒有伴的兩朵花 | 1×1 | 一塊紅花布搭在長竿上，花樣左右對稱，只有左上角和右下角各多出一朵 | `detail-river-cloth` |
| `biggest-dot` | 地圖上的大點 | 1×1 | 貼在界石旁的一小塊方格地圖，一條直路上有一個大得過分的黑點，點上用紅蠟筆畫了一根梨梗，圖上不要有字 | `detail-map-corner` |
| `low-basket` | 可以吃的籃子 | 1×1 | 放在地上的矮藤籃，裡面三顆碰傷或咬過一口的梨，籃邊有一排小爪印 | `detail-basket` |
| `mud-pears` | 泥巴梨子 | 1×1 | 井邊石臺上一排捏得歪歪的泥梨，最外面那顆又扁又裂 | `detail-loft-pebbles` |
| `crooked-bowl` | 屋簷下的歪碗 | 1×1 | 屋簷下掛著一個碗口歪斜的陶碗，碗口有兩個淺坑，一隻麻雀停在上面喝水 | `detail-dish-prize` |
| `day-ruler` | 過了幾天的尺 | 1×1 | 木門框上一長排細細的刻痕，每十條有一條比較長，旁邊釘著一根磨鈍的鐵釘 | `detail-charcoal-marks` |
| `leaky-bucket` | 會漏的舊水桶 | 1×1 | 舊木桶，桶身只剩一圈鐵箍，裝著半桶土，還沒有長東西 | `barrel` |
| `dated-jars` | 貼了日期的罈子 | 1×1 | 一排三個小陶罈，罈身各貼一張紙條（不寫字），蓋子都是平的 | `town-pots` |
| `frog-tub` | 青蛙的新家 | 1×1 | 一個矮矮的破木盆裝著淺水，水中間一塊石頭，石頭上坐著一隻青蛙 | `detail-wash-tub` |
| `salt-bag` | 一小袋粗鹽 | 1×1 | 羊圈門柱旁掛著一小袋粗鹽，袋口打開，一角有被舔溼的痕跡 | `sacks` |

### 灰渡（14 張）

| 代號 | 名稱 | 佔地 | 畫什麼 | 現在借用 |
|---|---|---|---|---|
| `wood-curls` | 地上的刨花 | 1×1 | 地上幾捲淺色的刨花，旁邊一枝短炭筆（貼地） | `detail-floor-marks` |
| `upturned-bowl` | 木板邊的碗 | 1×1 | 地上倒扣的一個粗陶碗，旁邊有幾個小貓腳印 | `detail-wash-basin` |
| `long-sock` | 燈臺邊的長襪子 | 1×1 | 繩子上晾著一隻長長的藍黃條紋襪子 | `detail-river-cloth` |
| `radish-dents` | 一排小坑 | 1×1 | 地上排成直線的淺坑，其中一個長出兩片小綠葉（貼地） | `detail-floor-marks` |
| `blue-pails` | 兩桶藍漆 | 1×1 | 兩個蓋緊的小木桶，桶邊滴著藍漆，蓋子上壓著石頭 | `detail-wash-basin` |
| `lid-hook` | 掛蓋子的釘子 | 1×1 | 牆上一根粗釘子，掛著黑色圓鍋蓋 | `detail-stable-planks` |
| `flat-stones` | 疊好的扁石頭 | 1×1 | 石階邊疊好的三疊扁石頭，一疊矮矮歪歪的 | `detail-floor-marks` |
| `ferry-kit` | 渡口的布包 | 1×1 | 木柱上掛著一個乾淨的布包，露出一角摺好的白布 | `detail-pass-cloth` |
| `dry-blankets` | 燈臺下的毛毯箱 | 1×1 | 沒有鎖的木箱，蓋子半開，裡面疊著毛毯 | `crate` |
| `step-crab` | 炭筆畫的螃蟹 | 1×1 | 灰石門階，上面一個扇形貝殼化石，旁邊炭筆畫的七腳螃蟹 | `detail-charcoal-marks` |
| `listen-stool` | 白線外的矮凳 | 1×1 | 一張矮木凳，前面地上一條白線 | `detail-sill-bench` |
| `loaf-price` | 磨坊的新價錢牌 | 1×1 | 木頭價錢牌，最上面畫著一條麵包，底下幾枚銅錢 | `detail-notice` |
| `nest-flash` | 窩上閃亮的鱗片 | 1×1 | 矮枯樹上的樹枝窩，外牆的泥巴裡嵌著一片發亮的鱗片，旁邊兩隻喜鵲 | `dead-tree` |
| `raya-ribbon` | 只有兩個字的布條 | 1×1 | 木桿上一條新的白布條，隨風飄，上面繡著兩個小小的字 | `detail-river-cloth` |

### 長明塔（11 張）

| 代號 | 名稱 | 佔地 | 畫什麼 | 現在借用 |
|---|---|---|---|---|
| `goose-bowl` | 不用排隊的水盆 | 1×1 | 矮矮的木水盆，水面漂著一根白羽毛 | `detail-wash-basin` |
| `bean-rows` | 塔後的豆子田 | 1×1 | 五行豆苗，每棵旁邊一根小樹枝，角落插著一支湯匙 | `detail-cabbage-patch` |
| `swallow-board` | 梁下的木板 | 1×1 | 石梁下斜斜一塊木板，上面有幾點白 | `detail-notice-new` |
| `soup-jar` | 借來的小罐子 | 1×1 | 小陶罐，繩子綁著紙條，裡面一片蘿蔔乾 | `detail-jar-notes` |
| `red-bell-rope` | 鈴鐺的新繩子 | 1×1 | 粗紅繩打三個結，旁邊釘著一小截斷掉的細繩 | `detail-rope-ends` |
| `circled-drafts` | 圈滿圈圈的紙 | 1×1 | 五張皺紙釘在一起，字句上畫滿圓圈 | `trace-paper-pinned` |
| `duty-list-top` | 多了一行的班表 | 1×1 | 木板上一張整齊的班表，最上面一行字擠得歪歪的，旁邊一張椅子 | `detail-shift-board` |
| `crossed-titles` | 櫃臺底下的紙 | 1×1 | 摺過很多次的長紙條，一行一行都劃掉，露出櫃臺底下 | `detail-note-stack` |
| `two-lamp-poles` | 兩支長桿 | 1×1 | 牆邊靠著兩支點燈長桿，一長一短，短的綁著舊圍裙 | `detail-lamp-stand` |
| `paw-pages` | 有腳印的紙 | 1×1 | 一疊紙，最上面一張踩著黑色的狗腳印 | `detail-note-stack` |
| `hook-row` | 一整排鉤子 | 1×1 | 木架上掛著一排彎彎的鐵鉤 | `detail-relay-ropes` |

### 塔前廣場（12 張）

| 代號 | 名稱 | 佔地 | 畫什麼 | 現在借用 |
|---|---|---|---|---|
| `word-wall` | 「怎麼說」的牆 | 1×1 | 白色矮牆，中間一個粉筆畫的冒煙的碗，周圍一圈大小不一的粉筆字 | `detail-notice-new` |
| `cloth-hats` | 借用的帽子 | 1×1 | 牆上一排釘子，掛著四頂舊帽子 | `detail-bandit-hats` |
| `red-scarf` | 紅圍巾棚子 | 1×1 | 木柱上綁著一條長長的紅圍巾，隨風飄 | `detail-river-cloth` |
| `charcoal-sheet` | 畫了臉的床單 | 1×1 | 繩子上晾著白床單，上面一張淡淡的炭筆笑臉 | `detail-river-cloth` |
| `leaf-paper` | 數葉子的紙 | 1×1 | 牆邊用石頭壓著的一張紙，寫了很多行短字 | `detail-notice-new` |
| `shard-flower` | 碗片拼的花 | 1×1 | 檯子側面用藍白碎碗片拼貼的一朵花 | `detail-dish-prize` |
| `arrow-home` | 地上的箭頭 | 1×1 | 石板地上一個粉筆箭頭和一個小圓圈 | `detail-charcoal-marks` |
| `dog-straw` | 狗的草墊 | 1×1 | 一塊草墊，上面壓出三四個圓窩 | `detail-straw` |
| `day-papers` | 一天一張的紙 | 1×1 | 打開的小木盒，裡面疊著摺過的紙條 | `detail-note-stack` |
| `hush-board` | 「請小聲」 | 1×1 | 小木板上畫著一隻閉嘴的鵝，一角被咬掉 | `detail-notice` |
| `hard-pears` | 一籃硬梨 | 1×1 | 竹籃裡裝著青黃色的梨，提把上綁著一張紙條 | `detail-basket` |
| `glove-flower` | 手套裡的花 | 1×1 | 窗內一套銀色舊盔甲，左手鐵手套裡插著一朵小白花 | `armor` |

### 三燈港新城區（11 張）

| 代號 | 名稱 | 佔地 | 畫什麼 | 現在借用 |
|---|---|---|---|---|
| `low-crate` | 葛楚的矮木箱 | 1×1 | 及膝高的舊木箱，上面放一塊縫補過的坐墊 | `crate` |
| `name-cloths` | 寫著名字的布 | 1×1 | 兩根竹竿間拉一條繩，掛著四塊大小不同的白布，布角有龍腳印，不要有字 | `detail-notice-new` |
| `eye-boards` | 漁夫畫的眼睛 | 1×1 | 七塊小木板斜靠著牆，每塊畫一隻不一樣的船眼 | `detail-boat-tag` |
| `tea-barrel` | 等漆乾的人坐的 | 1×1 | 倒扣的木桶當桌子，上面一把陶壺、七個小杯 | `barrel` |
| `sock-rack` | 晒滿襪子的繩子 | 1×1 | 晒魚的木架，上面夾著大大小小的襪子 | `fishrack` |
| `tiny-cabbage` | 保羅種的高麗菜 | 1×1 | 一小格土，中間一棵拳頭大的高麗菜，旁邊插一塊空白小木牌 | `detail-cabbage-patch` |
| `blue-rim-bowls` | 藍邊的湯碗 | 1×1 | 窗臺上兩個木碗，碗邊一圈藍線 | `crate` |
| `nino-stones` | 尼諾練習的石頭 | 1×1 | 五顆由小到大排成一排的灰白石頭 | `stone` |
| `letter-wall` | 寄到北邊的信 | 1×1 | 石牆上貼著一張寫滿的紙，下排是小小的彩色手印，不要有字 | `detail-notice-new` |
| `stair-cushions` | 大家休息的坐墊 | 1×1 | 牆角一疊四個補丁坐墊 | `crate` |
| `odd-step` | 矮了一截的石階 | 1×1 | 不是痕跡，是〈石階街多了一階〉的主角：一塊比較矮的灰石階，中間踩得凹下去，靠牆有一個圓圓的淺洞，不要有字 | `stone` |

## 注意

- `flower-sill`、`bunting`、`market-stall` 會重複看到，各多畫一到兩個顏色版本更好（代號後面加 `-2`、`-3`），但不是必要。
- `inn-signs`、`letter-planks` 等本來有圖案或字的，圖案可以畫，字留白。
- 沒有列在這裡的痕跡，現成的圖就合用，不必重畫。
