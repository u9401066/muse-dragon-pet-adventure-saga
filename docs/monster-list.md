# 失名者繪製清單

給 Codex 開工用。全劇怪物一次列齊：外觀、三個姿勢、招式與數值範圍都在這裡，不必另外問劇情。
來歷與語氣見 [`bestiary.md`](bestiary.md)，風格見 [`style.md`](style.md)，畫布與腳底位置見 [`art-tasks.md`](art-tasks.md)。含少量劇情，不放進遊戲。

## 怎麼交

1. **順序：批次由小到大**。批次 1、2 正在做的章節會先用到，請先畫；同一批可以各派一個 subagent。
2. 每隻三張：`assets/foes/<代號>-blank.webp`（失名）、`-charge.webp`（蓄力）、`-restored.webp`（復名）。畫布、比例、腳底完全一致，面向左，透明背景，單張 150 KB 以內。
3. 一批先交**一隻的 `-blank`** 確認方向，再畫其餘。
4. 圖合格後，把該隻加進 `src/content/foes.json`（格式照現有的，真名、招式、身高照下表，血量在範圍內自訂並用測試驗證），`docs/bestiary.md` 補一段來歷。**還沒有劇本的批次先只交圖。**
5. 推到 `agent/codex/monsters-<批次>`，不要直接推 `main`。

共用前綴：

> semi-realistic medieval fantasy illustration, hand-inked manuscript feel, muted parchment palette, facing left, full body, transparent background, no text

共同規則：

- **失名**：身體有一部分褪成只剩墨線的空白羊皮紙。是「忘了自己」，不是受傷；不流血、不腐爛、不恐怖。
- **復名**：墨線與顏色長回來，神情安定。牠不是被打敗，是想起來了。
- 石頭、紙、水、布都要看得出材質；剪影縮到 90 像素高也認得出來。
- 不畫影子、刀光、火焰、文字。人形一律衣著完整、端莊。
- 除了雁歸驛的石龜、墨鯉、銅雁（與舊圖紙鳶、石獅），其餘都不可有東方元素。

## 總覽

已完成的十四隻：`chest-mimic`、`old-treant`、`ink-wraith`、`fog-bell`、`prow-siren`、`hollow-armor`、`stone-ox`、`parchment-wyvern`、`straw-guard`、`gate-gargoyle`、`grain-measure`、`loose-page`，以及雁歸驛沿用的 `paper-kite`、`gate-lion`。

| 批次 | 地點 | 要畫的 | 張數 |
|---|---|---|---|
| ~~1~~ | 石磨鎮、無聲穀窖 | ✅ 已收下 | 0 |
| **2** | 三燈港、雷痕崖 | `net-crab`、`half-thunderbird`、`cairn-hound`（另三隻 ✅） | 9 |
| **3** | 岔路旅店、封印書庫、雁歸驛 | `lost-courier-horse`、`tankard-imp`、`bookworm`、`chained-tome`、`stele-turtle`、`ink-carp`、`lost-goose` | 21 |
| **4** | 風鈴哨塔、東境哨站、回頭礁、東橋遺址 | `windless-griffin`、`torn-banner`、`bridge-colossus`、`barnacle-knight` | 12 |
| **5** | 四年級四章 | `beam-giant`、`lamp-moth`、`scraped-sheep`、`river-serpent` | 12 |
| **6** | 六年級四章（五塔） | `scale-sentinel`、`star-hound`、`quill-harpy`、`tide-choir`、`last-footprint` | 15 |
| **7** | 國一四章 | `door-keeper`、`nameless-crowd`（場景） | 4 |

還要畫 24 種、73 張。

## 批次 1、2 的前六隻

`chest-mimic`、`old-treant`、`ink-wraith`、`fog-bell`、`prow-siren`、`hollow-armor` 的三個姿勢見 [`codex-tasks.md`](codex-tasks.md) 的 C2，來歷與英文外觀見 [`bestiary.md`](bestiary.md)。資料已經在 `foes.json`，圖一到就能換上。

## 批次 2：三燈港、雷痕崖

### 解不開結的補網蟹 `net-crab`

海上（`sea`）・程度 3・1.0 公尺・三燈港碼頭

牠替漁村補網，結越打越多，最後把自己也綁進去。脾氣急，其實只是不好意思開口請人幫忙。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 背上扛著一大團打死結的漁網，右半邊的殼與腳只剩墨線 | 兩隻大鉗高舉，把網繩繃成一張弓 | 網摺得整整齊齊披在背上，鉗尖夾著一枚木梭 |

- 真名：一結一扣補好漁網　大招：每 4 回合　血量：95–135
- 招式：鉗尖夾擊／蓄力「收緊漁網」／大招「撒網罩頂」
- 外觀：`a large harbor crab carrying a tangled knot of fishing nets and cork floats on its shell, a wooden netting shuttle caught in the ropes, wet slate-blue and rust shell, 1.0 m tall`

### 只剩一半的雷鳥 `half-thunderbird`

山野（`wild`）・程度 5・2.1 公尺・雷痕崖（劇情戰）

先閃一下，停一會兒，再叫一聲。牠怕的不是暴風，是閃了又閃，沒有人抬頭。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 左翼是深藍羽毛與電光，右翼只剩斷續墨線，鉤喙張開卻沒有聲音 | 收攏雙翼，胸口聚起一團白光 | 右翼長回深藍羽毛，翼尖有淡淡的聲紋 |

- 真名、大招與血量：已寫在 `foes.json`（隨雷痕崖一章合併）
- 招式：電羽橫掃／蓄力「無聲聚光」／大招「白光落崖」
- 外觀：`a storm-blue thunderbird perched on a charred tree stump, wings spread like a heraldic eagle, the left wing bright with a jagged bolt of light, golden hooked beak open, 2.1 m tall`

### 守錯山頭的石堆犬 `cairn-hound`

石造（`stone`）・程度 5・1.3 公尺・雷痕崖

牧羊人在每個岔路疊石頭，石頭疊久了，就學會等人。牠守得很認真，只是守錯了山頭。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 由疊石路標組成的大狗，後半身的石塊浮著，只有墨線相連 | 前腳壓低，背上的石塊一顆顆豎起 | 坐得端正，頭頂多了一顆小孩放的小石子 |

- 真名：疊石為記引人下山　大招：每 3 回合　血量：130–210
- 招式：石顎咬擊／蓄力「抖落碎石」／大招「崩石奔襲」
- 外觀：`a big loyal hound built from stacked trail-marker stones, flat grey slabs for ribs, lichen on the shoulders, pebble eyes, held together by balance alone, 1.3 m tall`

## 批次 3：岔路旅店、封印書庫、雁歸驛

### 忘記路的信使馬 `lost-courier-horse`

舊物（`relic`）・程度 3・1.8 公尺・岔路旅店（劇情戰）

牠駝過三十年的信，閉著眼也會走。現在每個岔路都停下來，回頭等騎士說話。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 木鞍上長著會轉的路標，路牌全是空白，後半身只剩墨線，韁繩拖地 | 人立而起，路牌轉成一片影子 | 路標停住，信袋扣好，低頭讓人摸鼻子 |

- 真名：認得每條回家的路　大招：每 4 回合　血量：95–135
- 招式：前蹄踢擊／蓄力「原地打轉」／大招「旋牌衝撞」
- 外觀：`a tired chestnut courier horse with a worn leather saddle, a wooden multi-arm signpost growing from the saddle, blank sign boards, dragging reins, empty mail satchels, 1.8 m tall`

### 數不清帳的酒杯小妖 `tankard-imp`

舊物（`relic`）・程度 3・0.8 公尺・岔路旅店

三隻錫杯疊成的小人，愛湊熱鬧，欠帳都記在杯底。牠最怕打烊，因為一打烊就沒人叫牠的名字。杯裡裝的是熱蘋果汁。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 三隻錫杯疊成歪斜的小人，最上面一隻只剩墨線，沒有臉的地方是杯口 | 往後仰到快要倒下，杯裡的熱氣衝出來 | 三隻杯子擦亮，疊得筆直，杯耳插腰 |

- 真名：誰喝幾杯都記在心　大招：每 3 回合　血量：95–135
- 招式：杯口撞擊／蓄力「搖搖晃晃」／大招「三杯齊倒」
- 外觀：`a comical little creature made of three stacked pewter tankards with handle arms, steaming apple cider inside, dented rims, stubby legs of bent spoons, 0.8 m tall`

### 吃字的書蠹 `bookworm`

羊皮紙（`paper`）・程度 5・1.6 公尺・封印書庫（劇情戰）

牠從不咬紙，只舔走灰塵。字變淡以後牠餓壞了，才開始吃字，吃進去的每個字都在肚子裡發亮。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 披著裝訂皮革的巨大書蠹，肚裡透出散亂的光點，尾段只剩墨線 | 縮成一圈，肚裡的光聚到喉嚨 | 身體變回一條書籤絲帶般柔軟，伏在合好的書上打盹（不可怕、不黏膩） |

- 真名：字字嚼過不傷紙頁　大招：每 4 回合　血量：130–210
- 招式：皮脊頂撞／蓄力「吞下一行」／大招「吐字成雨」
- 外觀：`a giant but gentle bookworm wearing cracked leather book bindings like armor plates, brass corner fittings, soft glowing specks inside a translucent belly, 1.6 m tall`

### 不肯被讀的鎖鏈書 `chained-tome`

羊皮紙（`paper`）・程度 5・1.1 公尺・封印書庫

從前誰都可以借牠。有一次被人撕走一頁，牠就給自己上了鎖。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 會咬人的厚書，鎖扣像牙，書頁半邊空白，斷鏈拖在地上 | 書脊拱起，鎖鏈全部拉直 | 鎖打開掛在書背，攤在讀書架上，一條紅絲帶夾在中間 |

- 真名：願借所有愛書之人　大招：每 3 回合　血量：130–210
- 招式：書頁拍擊／蓄力「鎖鏈繃直」／大招「闔頁一咬」
- 外觀：`a thick medieval chained library book standing on its covers, iron clasps like teeth, dragging broken chain, vellum pages fanned out, no readable text, 1.1 m tall`

### 背錯碑的石龜 `stele-turtle`

羊皮紙（`paper`）・程度 5・1.4 公尺・雁歸驛

牠背著別人的碑走了三百年，走到一半才發現上面缺了一行。牠不敢放下，也不敢回去問。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 石龜背上立著直碑，碑面有一行只剩刮痕，後腳是墨線 | 四腳撐高，石碑向前傾 | 安穩趴著，碑面完整，一隻銅雁停在碑頂 |

- 真名：負碑千里不改一字　大招：每 5 回合　血量：130–210
- 招式：碑角撞擊／蓄力「縮進殼裡」／大招「立碑壓頂」
- 外觀：`a weathered stone tortoise bearing an upright memorial stele on its back, blank worn inscription panel with one scraped column, desert sand in the carving, eastern style allowed, 1.4 m tall`

### 游出畫的墨鯉 `ink-carp`

羊皮紙（`paper`）・程度 3・1.2 公尺・雁歸驛

畫牠的人只差眼睛沒有點，牠等不及，自己游了出來。離開紙以後，每游一尺就淡一分。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 水墨鯉魚懸在半空，尾巴暈開成墨線，拖著一截捲軸 | 身體彎成滿月，墨色濃到發亮 | 游回捲軸裡，眼睛點上了，水面有一圈漣漪 |

- 真名：自畫中來歸畫中去　大招：每 3 回合　血量：95–135
- 招式：尾鰭潑墨／蓄力「繞圈聚墨」／大招「躍過龍門」
- 外觀：`an ink-wash carp swimming through the air out of an unrolled hanging scroll, loose brush strokes, tail dissolving into ink, a single pale red scale, eastern ink style, 1.2 m tall`

### 忘了送信的銅雁 `lost-goose`

羊皮紙（`paper`）・程度 5・1.0 公尺・雁歸驛

驛站屋脊上的銅雁，腳上綁著一封信。牠一直以為春天還沒到。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 青銅雁，一翼生綠鏽，一翼只剩墨線，腳上綁著信卷 | 雙翼全張，銅羽豎起 | 展翅朝東，信卷不見了，只剩一截繩子 |

- 真名：秋去春來信必送達　大招：每 4 回合　血量：130–210
- 招式：銅翼拍擊／蓄力「引頸長鳴」／大招「掠簷俯衝」
- 外觀：`a bronze roof-ridge wild goose come alive, verdigris on one wing, a small rolled letter tied to its leg, desert dust, eastern architectural ornament style, 1.0 m tall`

## 批次 4：風鈴哨塔、東境哨站、回頭礁、東橋遺址

### 找不到風的獅鷲 `windless-griffin`

山野（`wild`）・程度 3・1.7 公尺・風鈴哨塔（劇情戰）

年輕的獅鷲，還在學飛，風就停了。牠現在走路，走得很不甘心。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 收著翅膀走路，羽尖全是墨線，獅身毛色溫暖 | 雙翼張到最大，頸羽倒豎 | 迎著風站在塔頂，羽尖長回金褐色 |

- 真名：聽風而起逆風而歸　大招：每 4 回合　血量：95–135
- 招式：前爪撲擊／蓄力「張翼等風」／大招「迎風俯衝」
- 外觀：`a young griffin with folded wings walking on the ground, warm tawny fur, half-grown flight feathers, slightly too large paws, proud but embarrassed look, 1.7 m tall`

### 沒有軍隊的戰旗 `torn-banner`

舊物（`relic`）・程度 3・1.9 公尺・東境哨站

軍隊回家了，忘了把旗子帶走。牠每天早上自己升起來，等人點名。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 旗桿為身、破旗為袍的瘦長人影，旗面徽記的位置是一塊空白，衣角是墨線 | 旗面被風鼓滿，像吸了一大口氣 | 旗子縫補好，立在哨站門邊，影子站得很直 |

- 真名：旗在人在旗倒人扶　大招：每 3 回合　血量：95–135
- 招式：旗桿橫掃／蓄力「旗面鼓起」／大招「千軍一喝」
- 外觀：`a tall figure formed by a wooden banner pole and a torn wool war banner worn like a robe, no emblem, frayed crimson cloth faded to dusty rose, bent iron finial, 1.9 m tall`

### 撐著斷橋的守橋石巨人 `bridge-colossus`

石造（`stone`）・程度 5・3.2 公尺・東橋遺址（劇情戰）

橋斷的那一夜，牠用肩膀頂著剩下的半座。沒有人告訴牠可以放下了。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 雙肩扛著半座拱橋，膝蓋沒入河床，一條手臂只剩墨線 | 單手舉起橋欄石 | 坐在河邊歇息，新的木橋從牠腳邊架過去 |

- 真名：我肩為橋人車皆渡　大招：每 5 回合　血量：130–210
- 招式：石掌拍落／蓄力「雙膝沉河」／大招「斷橋橫掃」
- 外觀：`a colossal bridge-guardian made of mossy river masonry, half of a broken stone arch bridge resting on its shoulders, kneeling in a dry riverbed, patient face worn smooth, 3.2 m tall`

### 潮水裡的藤壺騎士 `barnacle-knight`

海上（`sea`）・程度 5・1.9 公尺・回頭礁

沉船裡站起來的盔甲，裡面是空的，只有海水。牠每次退潮都往岸上走，走到一半又漲潮了。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 滿身藤壺與海草的舊盔甲，盔裡是海水的微光，左臂是墨線 | 劍插進地裡，海水從甲縫噴出 | 盔甲晒乾，掛在漁家屋簷下，裡面住了一窩燕子 |

- 真名：潮退之前必返家門　大招：每 4 回合　血量：130–210
- 招式：鏽劍劈砍／蓄力「盔中湧水」／大招「大潮推進」
- 外觀：`an empty suit of plain medieval armor crusted with barnacles and seaweed, faint sea-green glow of water inside the helm, a rusted broad sword, no gore, no body, 1.9 m tall`

## 批次 5：四年級四章

### 忘了自己是梁的石巨人 `beam-giant`

石造（`stone`）・程度 4・2.8 公尺・七井礦場（劇情戰）

礦坑裡最老的一根石柱，有一天站起來走掉了。牠想看看外面，沒想到頭頂的山會跟著往下坐。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 方柱形的石巨人，肩上卡著斷木梁和一盞熄掉的礦燈，腿部只剩墨線 | 雙臂撐天，石縫掉下粉塵 | 站回坑道，肩上那盞燈亮著 |

- 真名：撐住這裡燈就不滅　大招：每 4 回合　血量：120–165
- 招式：石拳敲地／蓄力「頂住坑頂」／大招「落石如雨」
- 外觀：`a giant shaped like a squared mine pillar, broken timber beams wedged on its shoulders, an unlit miner lamp hanging from one, chisel marks, coal dust, 2.8 m tall`

### 追著舊燈的船燈蛾 `lamp-moth`

海上（`sea`）・程度 4・1.3 公尺・晚鐘號

牠的翅膀記得每一種燈語，卻忘了哪一種是「平安」。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 大蛾，翼上是一格一格亮暗的燈語圖樣，右翼褪成墨線 | 翅膀完全攤平，圖樣依序亮起 | 停在船燈旁，雙翼圖樣柔和一致 |

- 真名：三長兩短平安入港　大招：每 3 回合　血量：120–165
- 招式：鱗粉拂面／蓄力「翅紋閃爍」／大招「撲燈狂舞」
- 外觀：`a large soft-furred moth with wings patterned like shuttered ship-lantern signals in amber and indigo squares, feathery antennae, warm lantern glow, 1.3 m tall`

### 被刮乾淨的羊皮羊 `scraped-sheep`

羊皮紙（`paper`）・程度 4・0.9 公尺・羊皮紙坊（劇情戰）

用重複刮寫的羊皮紙縫成的羊，每被刮一次就忘一件事，所以每件事都要別人講三遍，聽完很高興。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 空白羊皮紙縫成的胖羊，縫線外露，後半身只剩墨線，表情茫然 | 身體鼓成一顆球，縫線繃緊 | 紙面隱約浮出一層層舊筆痕，戴著一朵小花 |

- 真名：刮去舊字還留筆痕　大招：每 4 回合　血量：120–165
- 招式：軟綿頂撞／蓄力「氣鼓鼓」／大招「滾成一團」
- 外觀：`a plump sheep stitched together from blank scraped parchment sheets, visible thread seams, curled paper wool, comically puzzled face, faint ghost ink strokes, 0.9 m tall`

### 找不到河的水蛇 `river-serpent`

山野（`wild`）・程度 4・2.4 公尺・舊渡口（劇情戰）

河換了一條路，沒有跟牠說。牠還在乾掉的河床上來回游，游得很有禮貌。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 半透明的大水蛇浮在乾裂河床上，體內有細沙流動，後半段是墨線 | 身體盤成漩渦，頭抬高 | 潛進新的河道，只露出頭和一圈水波 |

- 真名：河往哪走我往哪游　大招：每 5 回合　血量：120–165
- 招式：水尾掃擊／蓄力「盤身蓄流」／大招「乾河起浪」
- 外觀：`a large translucent river serpent made of slow clear water swimming above a cracked dry riverbed, sand and small pebbles drifting inside, gentle fish-like face, 2.4 m tall`

## 批次 6：六年級四章（五塔）

### 兩邊都不肯放的天平衛士 `scale-sentinel`

石造（`stone`）・程度 6・2.2 公尺・衡塔

牠量過王國每一袋麥，從沒算錯，只是沒有人教牠：有些東西不能放上秤盤。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 石造衛士，兩臂是銅秤盤，一盤滿石頭一盤空，空的那側是墨線 | 兩盤高舉過頭 | 兩盤都放下，盤裡各坐著一隻麻雀 |

- 真名：輕重分明先問人命　大招：每 4 回合　血量：170–240
- 招式：秤盤揮擊／蓄力「兩盤齊沉」／大招「千斤一落」
- 外觀：`a stone sentinel whose arms are a bronze balance scale, one pan heaped with stones and the other empty, knotwork belt, square jaw, tower guard bearing, 2.2 m tall`

### 走錯星座的星犬 `star-hound`

山野（`wild`）・程度 6・1.5 公尺・星塔

夜空裡的獵犬，有一條連線斷了，牠就掉了下來。牠一直抬頭，找自己空出來的位置。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 夜空做成的獵犬，星點連線斷了一段，斷開的後腿只有墨線 | 仰頭，全身星點亮起 | 坐在塔頂，頭上的天空多了一個星座 |

- 真名：守在北方從不移位　大招：每 3 回合　血量：170–240
- 招式：星牙撲咬／蓄力「仰頭無聲」／大招「流星奔躍」
- 外觀：`a lean hunting hound made of deep night sky, silver constellation lines tracing its body, one line broken, astrolabe-brass collar, 1.5 m tall`

### 只會抄寫的羽筆鷹女 `quill-harpy`

羊皮紙（`paper`）・程度 6・1.7 公尺・書塔

她抄過一萬頁，沒有一句是自己的。牠說話永遠重複別人的最後一句。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 羽翼是鵝毛筆的鷹女，**穿著完整的高領抄寫長袍**，一側羽筆褪成墨線 | 雙翼全張，每支羽筆尖都凝著一滴墨 | 收攏羽翼，手上拿著一張只寫了一行的紙（字不可讀） |

- 真名：我寫我見不只照抄　大招：每 3 回合　血量：170–240
- 招式：羽筆疾刺／蓄力「蘸滿濃墨」／大招「萬筆齊落」
- 外觀：`a dignified harpy scribe with wings of white goose quills, fully clothed in a high-collared long dark scribe robe, ink-stained talons, spectacles, calm severe face, 1.7 m tall`

### 錯一拍的潮聲合唱 `tide-choir`

海上（`sea`）・程度 6・1.8 公尺・潮塔

三個人影，本來唱同一首歌，有一個慢了半拍，從此誰也不肯先停。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 三個海螺頭的水影並肩站立，中間那個只剩墨線 | 三個螺口同時朝前，水面升起 | 三個人影圍成一圈，海面平靜 |

- 真名：三聲相和潮水自退　大招：每 4 回合　血量：170–240
- 招式：浪聲拍岸／蓄力「三口同吸」／大招「滿潮和聲」
- 外觀：`three robed figures of dark sea water with large spiral seashells for heads, standing shoulder to shoulder in a choir, foam hems, one out of step, 1.8 m tall`

### 沒有人的腳印 `last-footprint`

舊物（`relic`）・程度 6・1.7 公尺・路塔

一雙舊軍靴自己走路，走到路的盡頭就轉身。牠替主人走完了每一步，只差最後一步不敢踏。

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 一雙磨破的舊軍靴，上方的身體只有淡淡墨線披風輪廓 | 抬起一腳，泥地裂出一串腳印 | 並排放在門口的草墊上，鞋帶綁好 |

- 真名：走過的路總有人記　大招：每 3 回合　血量：170–240
- 招式：靴尖踢擊／蓄力「來回踱步」／大招「急行千里」
- 外觀：`a pair of worn-through old marching boots walking by themselves, above them only a faint ink outline of a cloaked traveler, a trail of footprints, dusty road, 1.7 m tall`

## 批次 7：國一四章

### 不知道自己守著誰的門 `door-keeper`

舊物（`relic`）・程度 7・2.3 公尺・灰渡外緣（劇情戰）

房子不見了，家人也不見了，只剩這扇門。有人敲，牠就問一句：「你是我家的人嗎？」

| 失名 `-blank` | 蓄力 `-charge` | 復名 `-restored` |
|---|---|---|
| 獨自站在空白裡的一扇木造家門，門環是眼睛，門框一側只剩墨線，門檻上有一雙小孩的鞋 | 門縫透出強光，門環敲響 | 門半開，裡面是暖黃的燈光，門邊掛著一件斗篷 |

- 真名：燈還亮著請進來坐　大招：每 5 回合　血量：200–260
- 招式：門板拍擊／蓄力「門縫透光」／大招「門戶大開」
- 外觀：`a single wooden cottage door standing alone in empty parchment whiteness, two iron ring knockers like sad eyes, worn threshold with a pair of small shoes, faded blue paint, 2.3 m tall`

### 等船的人影 `nameless-crowd`（場景，不戰鬥）

國一・灰渡鎮上。孩子在這裡不打仗，只把名字一個一個念出來。
只要一張橫幅：`assets/scenes/nameless-crowd.webp`。二十來個只剩墨線的人影提著燈，站在河岸等船；老人、孩子、抱著羊的人、揹著行李的人，姿勢各不相同，臉是空白但不可怕。人物之間留出空隙，程式會一個一個替他們上色。
外觀：`a quiet crowd of about twenty ink-outline townsfolk holding lanterns on a riverbank at dusk, waiting for a ferry, varied ages and postures, blank gentle faces, wide spacing between figures`

## 種類的作用

種類（`kind`）決定戰鬥時從哪裡抽題，也決定牠缺哪一種氣息（見 [`elements.md`](elements.md)）。畫面與臺詞都不說破，但**剪影要能分辨材質**，讓孩子玩久了自己看出規律。

## 補充：0.4.0 新加的五隻

真名、招式、數值都在 `src/content/foes.json`。圖還沒有以前，先借老朋友的圖上場（`src/ui/battle-art.ts` 的 `STAND_IN`），畫好登記進 `FOES` 就會自動換掉。三態檔名照舊：`-blank`、`-charge`、`-restored`。

| 代號 | 失名 | 蓄力 | 復名 | 外觀 |
|---|---|---|---|---|
| `waiting-boots` | 一雙大靴子自己走路，鞋帶拖在地上，靴筒上方只有一點墨線 | 兩隻靴子輪流用力踏地 | 並排站在草墊上，鞋帶綁好 | `a pair of sturdy shepherd's winter boots walking by themselves, laces trailing, wool lining, a faint ink outline of legs above, 0.6 m tall` |
| `pass-latch` | 粗木門閂站起來，兩端抓著一小段門框，一側鐵環只剩墨線 | 整根往後仰，鐵環全部繃緊 | 靠牆站好，鐵環垂下，身後的門縫透進光 | `a massive oak door bar covered in iron rings, its two ends like gripping hands holding broken bits of door frame, weathered wood grain face, 1.9 m tall` |
| `absent-slip` | 一疊單子摺成的高個子，臉是一格空格，手上舉著大印 | 印舉過頭，單子一張張飛起 | 大印收進抽屜，手上拿著一枝筆 | `a tall thin figure folded from stacks of parchment forms, a blank square where the face should be, holding a huge wooden seal stamp, 2.0 m tall` |
| `nodding-gavel` | 木槌長了兩隻短腳，槌頭有一張一直點頭的臉 | 整個跳起來，槌頭向後 | 躺在桌邊，安靜聽人說話 | `a small wooden meeting gavel with two stubby legs, brass band, an over-eager nodding face on the hammer head, 0.8 m tall` |
| `leaning-wall` | 三塊磚歪掉的矮牆，左右兩面各有一張臉，都不高興 | 整面牆往一邊斜 | 站直，牆腳兩邊各放一張椅子 | `a low crooked garden wall of old stones with two grumpy faces, one on each side, three bricks out of place, moss and a creeping vine, 1.4 m tall` |
