# Codex 分工單：可以同時進行的工作包

2026-12-25。每一包互不修改對方的檔案，**可以各派一個 subagent**，各用一條分支 `agent/codex/<包名>`。
開工前先讀 `docs/style.md`，畫人物與插圖前請讀 `src/content/story/` 裡對應的劇本（中古世紀奇幻，全作最高風格準則）。交件由 Claude 檢查後合併，請不要直接推 `main`。
Git 名稱與信箱用匿名設定；commit 用繁體中文；圖檔規格見 `docs/art-tasks.md` 的「交件規格」。

**每個場景有哪些人、物件、觸發什麼、還缺哪張圖，看 [`scene-objects.md`](scene-objects.md)**（程式產生，永遠是最新的）。
**整部作品要畫什麼，看 [`production-list.md`](production-list.md)**（怪物、塔主、場景、人物四張總表，分七批）。本檔是目前這一批的細節。

## 交件規則（2026-12-27 起，每一包都照這個）

查過 `assets/` 裡 3 萬行程式後訂的，理由在 [`audit-structure.md`](audit-structure.md)。

**1. 圖交到 `assets/`，畫法改在原來的程式。**
新資料夾只放圖和一份 `sheet.ts`（代號、檔案、占格、腳點、窗光）。夾名寫這是什麼，不加編號。
正例：`assets/map/streets/landmark/`。反例：為了一種新鋪面再開一個帶編號的程式夾。

**2. 程式照性質放。**
能不能走、會發生什麼：`src/engine/`，不碰 Phaser 和瀏覽器。怎麼畫、怎麼動：`src/ui/world/`。給玩家讀的字：`src/content/`。
正例：搭船，規則在 `engine/ferry.ts`，船在 `ui/world/ferry.ts`。
反例：全遊戲共用的字型程式曾經放在 `assets/map/`，已搬到 `src/ui/world/lettering.ts`。

**3. 先找有沒有同樣的東西，用取代，不用疊加。**
先跑 `bun run modules <檔案>` 看誰在用。新做法接上時，同一次交件就刪掉舊做法。
正例：新碼頭取代 `wharf()`。反例：身高表四份並存。

**4. 不要在程式裡寫死某個人或某間房子的代號。** 寫進地圖或任務資料。地區用代號找，不用第幾個。

**5. 數字不要手抄。** 圖的寬高、比例、擺放算式都從共用的那一份取得。

**6. 直接改在分支上，不附 `.patch`。** 會撞到別人的檔案時，在開工單說明，由 Claude 接。

**7. 會重跑的工具放 `scripts/`，只跑一次的放 `assets/ref/`。**
`assets/ref/` 裡的東西不互相依賴，遊戲也不引用。工具要沿用遊戲的規則，不另寫一套。
反例：`scene-check071` 依賴 `art-review070`。

**8. 測試放在同一夾，檔名 `*.smoke.ts`，提交時會自動跑。** 不要測會隨內容增加的總數。`assets/ref/` 的測試不會自動跑。

**9. 每夾說明一段就好：** 這是什麼、誰在用、怎麼重做。

**交件前跑：** `bun run content`、`bun test ./tests/architecture.smoke.ts`、`bun run precommit`。

架構檢查會自動擋下第一條與「遊戲引用 `assets/ref/`」。其餘靠收件時看。

## 0.7.0 北倉鎮：從前很熱鬧的礦城（2026-12-27，主人已核准方向）

- **要讓孩子一眼看出**：後山有礦坑，鎮上有爐子，從前天天有車，現在很安靜。為什麼這樣定，看 [`canon-v5.md`](canon-v5.md)〈存糧為什麼在北方〉。人口 500 不加，靠畫面看起來大。
- 分支 `agent/codex/north-store-070`，圖放 `assets/map/streets/landmark/`，資料寫進同一夾的 `sheet.ts`。規格同 [`street-art-list.md`](street-art-list.md)：透明底 WebP、一格 96 像素、左上來光、門窗關著、腳底平、陰影不畫進圖裡。屋頂和地面有薄雪，筆觸和銀脊的房子一致。
- 先交 `mine-mouth` 和 `granary-row` 兩張看風格。圖放在哪一格由 Claude 決定，請不要改 `src/content/maps/north-store.json`。

| 代號 | 佔地（格） | 畫什麼 | 不可以畫 |
|---|---|---|---|
| `mine-mouth` | 5×4 | 山壁上的礦坑口，粗木頭撐著，前面停一輛空的礦車，旁邊一小堆灰色的礦石 | 紅土、紅色的礦石粉（那是七井的線索）；崩塌、骨頭、受傷的人 |
| `smelter` | 4×4 | 石頭砌的爐子，矮矮胖胖，旁邊有風箱和一堆木炭，爐口有一點暗紅的餘火 | 大火、濃煙、鐵水噴出來；現代的高爐和鐵管 |
| `chimney-a`、`chimney-b` | 各 2×4 | 石頭大煙囪，一高一矮。`a` 還在用，頂上燻黑；`b` 不用了，頂上積雪、有鳥巢 | 把煙畫進圖裡（煙由程式加）；磚造的工廠煙囪 |
| `granary-row` | 8×3 | 一排四間糧倉，牆厚、窗戶很高，門都關著、上了門閂，門前的雪沒有腳印。左右可以接下去 | 門牌、數字、封條；破門破窗。不要做成走得進去的樣子 |
| `empty-stable` | 6×3 | 長長的馬廄，十格都空著，槽裡沒有草，牆上掛著幾副舊挽具，地上掃得很乾淨 | 馬、驢子、人；蜘蛛和蜘蛛網；倒塌的樣子 |

- 全部不可以有字、招牌、刻痕、十字架和鐵軌，也不要畫成可怕的廢墟：這裡還有人住，只是安靜了。
- 坑口在衡塔旁邊那道長稜上，那裡就是北倉的後山（主人 2026-12-27 核准）。礦車下山先經過塔底，再到北倉鎮。北倉鎮留在大地圖原來的位置 (587,337)，不要搬。圖照畫，不必等地形。
- 銅鍋鎮不要畫進來。衡塔和北倉鎮現有的圖不用改。

## 0.7.0 街景（2026-12-27，最新，請先做第一批）

- **城鎮要看起來真的住了人**：154 張不能進去的房子、圍牆、田地和人群。圖單、規格、先後順序在 [`street-art-list.md`](street-art-list.md)，為什麼這樣定在 [`world-scale.md`](world-scale.md)。分支 `agent/codex/streets-070`。
- 先交長明城、銀脊山脈和路人，共 52 張。位置資料和程式由 Claude 接，不必附補丁。

## 0.7.0 都城與海港的地標（2026-12-27，最新）

- **長明城加三個城區、三燈港加兩個城區**：24 張地標，圖單在 [`town-renewal.md`](town-renewal.md) 第六節。分支 `agent/codex/city-harbor-070`，先交六張看風格。
- **街景的後兩批照常畫**，順序改成 `bay`（三燈港要用）先，再 `ridge` 雪天版、`river`、`wood`、`wind`。全部 27 張地圖各放幾間，看同一份的第四節。

## 0.7.0 野外痕跡（2026-12-27，可以跟街景同時做）

- **大路旁邊要看得出以前住過很多人**：16 張，圖單和原則在 [`wild-traces-list.md`](wild-traces-list.md)。分支 `agent/codex/wild-traces-070`。先交六張看風格。
- 每一張都有「以前的東西」和「現在活著的東西」，不可怕，也不解釋。

## 0.6.14 物品圖（2026-12-27，可以另派一個 subagent 長期做）

四、六年級與國一的物品已經在遊戲裡，現在用墨線圖示頂著。圖單照章排好，每章 26 件，一章一包：

- 四年級 104 件：[`art-goods-g4.md`](art-goods-g4.md)
- 六年級 104 件：[`art-goods-g6.md`](art-goods-g6.md)
- 國一 104 件：[`art-goods-g7.md`](art-goods-g7.md)

規格和三、五年級的物品圖相同。先畫食物和擺設（玩家最常拿出來看），再畫裝備。穿在身上的部位請沿用 `assets/battle/worn/` 的做法，並登記材質。

## 0.6.13 國一支線（2026-12-27，街景第一批之後做）

66 條支線全部在遊戲裡，現在都借用別人的圖。請照這個順序：

1. **人物**：[`npc-list.md`](npc-list.md) 的「國一支線的新人物」各節。先畫出場最多的，每人立繪一張、地圖立牌正面、側面、背面。
2. **插圖**：[`scene-list.md`](scene-list.md) 的國一各節。每條支線先畫第一張，再回頭補其餘的。
3. **物件與痕跡**：[`side7-art.md`](side7-art.md)，以及 [`trace-art-list.md`](trace-art-list.md) 的「第五批：國一」60 張。
4. **補一張章末圖**：`q4-oar-goes-west--x01`。這一條升格成主線，少了章末圖，`assets/ref/farewell069/audit.ts` 會停在這裡。
5. **重畫一張**：`q5-steady-shepherd--k09`。故事是中午，地上還有雪。

國一的圖有三件事不可以先畫出來：高椅子的椅背刻字（國一下第九幕才看得到）、旁白是誰、希爾薇後來怎麼了。

## 0.6.5（2026-12-27）

- **名字石兩張圖**：[`word-stones.md`](word-stones.md)〈要畫的圖〉。圖上不要有字。

## 0.6.0（2026-12-27）

- **已收下，請不要再套補丁**：#160 到 #168 全部進主線，季節接線、塔門刻痕都套好了。〈紅繩後面的路〉的雪牆改成通用規則（事情不到三件的小地方，正在做的那件算半件），原補丁沒有套用。
- **六年級支線 83 條到齊**，請依序畫：
  1. **人物**在 [`npc-list.md`](npc-list.md) 的「六年級支線」各節，立繪一張、地圖立牌三面。黑山羊優先。
  2. **插圖**在 [`scene-list.md`](scene-list.md) 的「六年級支線」。這一版新加的 35 條一張都還沒有，請先各畫第一張。
  3. **做完以後留下的東西 94 張**在 [`trace-art-list.md`](trace-art-list.md) 最後兩節（星塔 25 張，書塔、衡塔、潮塔、路塔 69 張）。
- `assets/map/props055/props.smoke.ts` 改成三區的圖包任一個找得到就算過：四年級的小圖變多，合包超過上限，會照規則留在原區。
- **還不能收**：#149 手札第一頁的補丁，等主人決定那行字是誰寫的。

## 0.5.7 以後（2026-12-27）

- **已收下，請不要再套補丁**：#158 試衣間、#160 菜圃與收成圖示、#159 與 #161 四年級插圖。菜圃八種作物遠遠就認得出來，正是要的樣子。剩下八種作物的田照同樣畫法接著交。
- **六年級支線上線 48 條**，都在書塔、星塔、衡塔、潮塔、路塔：
  1. **新人物**在 [`npc-list.md`](npc-list.md) 的「六年級支線」各節：先畫出場最多的，現在都借用別人的立繪。每人要立繪一張，地圖立牌要正面、側面、背面。
  2. **劇情插圖**在 [`scene-list.md`](scene-list.md) 的「六年級支線」。
  3. **做完以後留下的東西 88 張**在 [`trace-art-list.md`](trace-art-list.md) 最後兩節。
- **黑山羊**目前借綿羊的立牌，劇情一直在說牠是黑的，請優先畫。
- **順手幫忙、招呼、雙語牌子**（[`folk.md`](folk.md)）用現有的人和物件，不必新畫。

## 0.5.5 以後（2026-12-27）

- **已收下，請不要再套補丁**：#154 劇情物證與小站插圖 140 張、#155 戰前換裝。畫得很好，選的物證都很準。
- **四年級支線第二批 60 條上線了**：新人物 28 位在 [`npc-list.md`](npc-list.md)，地圖物件 128 件在 [`side4-art.md`](side4-art.md)，插圖列在 [`scene-list.md`](scene-list.md)。
- **0.5.6 有兩種新圖，可以開工了**（目前都先借用現成的圖，畫好放進去就會換上）：
  1. **慢慢長出來的東西 154 張**：[`trace-art-list.md`](trace-art-list.md) 的「第四批」，用很多地方的排在前面。分支 `agent/codex/traces-<批次>`，一批約 40 張。
  2. **孩子自己種的地 48 張**：[`plots.md`](plots.md)〈要畫的圖〉。六種作物、每種一階一階長大；現在這 48 張是把舊圖拼起來的暫代圖，請照同一個檔名覆蓋。希望孩子遠遠看就知道自己種的是什麼、長到哪裡了。
- **0.5.6 還有「碰一下會回應」**（[`react.md`](react.md)）：羊會跳、井會起水紋、鐘會晃，用程式讓現有的單張圖動，不用另外畫。要是想替常見的動物（羊、貓、雞、鵝）各畫兩三格動作，會更好，但不急。
- **沒有試玩頁的檔案上限了**：主人定以 GitHub 頁面為主，claude.ai 試玩頁不再更新。插圖、手稿圖、地圖物件照原來的尺寸與品質交，不必縮圖、不必併包、不必數檔案。整站上限 1 GB，目前 310 MB。

## 0.5.3 以後（2026-12-27）

- **已收下**：#145 聚落繞到門前、#146 第五題、#147 長明城布告板、#148 王國全圖縮放。補丁都已套用，**請不要再套一次**。
- **四年級支線第一批 32 條上線了**：新人物 12 位在 [`npc-list.md`](npc-list.md) 的「四年級支線」，地圖物件 48 件在 [`side4-art.md`](side4-art.md)（先畫標「必要」的），插圖 81 張在 [`scene-list.md`](scene-list.md) 的「四年級支線」（Muse）。圖沒交以前都借用現有的圖，遊戲照樣能玩。
- **手札小註的手稿圖，可以開工了**：336 張。規格在 [`notes.md`](notes.md)〈手稿圖〉，逐張的畫面、標示與英文提示在 [`notes-art.md`](notes-art.md)。分支 `agent/codex/notes-<批次>`，**第一批先交 6 張**看風格和標示位置，之後一批約 40 張。順序：東西的道理 100 → 山海鳥獸 59 → 地方與從前 54 → 過日子 66 → 字與話 57。畫質優先，不必壓小。
- **已收下，請不要再套補丁**：#153 劇情插圖盤點與石磨鎮兩張物證（`story055`，`clues.patch` 已套；之後請先畫 README 的「建議先做的六段」）、#150 長路接到橋頭與岸邊（`banks054`）、水車回訪與路上小景（`wheel055`）、四年級必要物件與百塘田（`props055`）。

## 0.4.8 以後（2026-12-26 晚上）

- **已收下**：#133 生活小景、#134／#135 安心顯示、#136／#137 逐格走路。補丁都已套用，**請不要再套一次**；介面接線現在以 `main` 為準。
- **0.5.0 出版了**，`living-towns-049`（#139）已在 0.5.1 收下，`everlight-depth-050`（#140）、`roadside-051`（#141）已進 main、下一版上線；三份補丁都不要再套。`ImageQueue` 一次抓的圖已從 6 張改成 24 張（6 張時進鎮會慢一倍），請不要改回去。
- **0.4.10 已收下**：#138 二十七個城鎮與七十四間室內的重整，補丁已套用，請不要再套。撞名的 `dirk`、`gus` 已拆開：國一的迪爾克改用 `dierk`、葛斯改用 `guss`，立繪請照新代號交。
- **戰鬥程式已經拆開**，`duel-040`（五、六年級戰鬥加強）可以開工了。要改哪個檔，看 `docs/battle.md`「要改什麼就去哪個檔」。
- **請補**：九張安心替身圖（`assets/foes/gentle-*.webp`）在 `assets/MANIFEST.md` 的製圖來源。
- **新插圖要先看過安心版**：沒看過的新插圖，安心版會先只放文字。交圖時請一起更新 `assets/gentle/reviewed.ts`。
- 圖片照原本的品質交，不用為了容量壓小。容量測試的檔數已接近上限，新圖請優先放進現有的圖包。

## 0.4.0 的圖（2026-12-26 主人定：照這張表畫）

0.4.0 放進三年級到國一五個年級的完整主線。四、六年級與國一的支線出版以後才寫，現在不用畫。
每一包互不衝突，一包一條分支 `agent/codex/<包名>`，可以各派一個 subagent 同時做。畫完一批就先交一批，不必等整包完成。

### 第一批：出版前一定要有

| 順序 | 分支 | 內容 | 清單在哪裡 |
|---|---|---|---|
| ✅ 已收 | `old-city-040` | **長明城整座翻新成舊城**：十二件城堡與遺跡、龍塔、空蕩大廳與王座、遇見希爾薇的插圖，之後換街屋、地面和遠景。遊戲已經用暫代圖接好 | [`everlight-old-city.md`](everlight-old-city.md) 第四節 |
| ✅ 已收 | `lords-040` | 三位塔主的立繪：`elaine`、`maree`、`rhodes` 各三張 `neutral`、`weary`、`exposed`，`maree` 加一張提燈點亮的 `lit`；再加地圖立牌三面。`exposed` 是停下來想起一件事，不要畫成害怕或認罪：伊蓮舉著一隻手指，數到一半；羅德拿著一張紙，皺眉，真的想不起來 | [`npc-list.md`](npc-list.md) 三人的條目，伊蓮另看 `assets/ref/npc-elaine.webp` |
| ✅ 已收 | `prologue-040` | 主角的家人：`william`（爸爸，燭匠）、`mona`（媽媽）、`lulu`（妹妹，四歲），各一張 `neutral` 立繪和地圖立牌；爸爸另要一張舉著長桿點街燈的立牌。插圖一張 `ch-g0-last-line--t01`（騎士坐在小凳子上切洋蔥） | `npc-list.md` 三人的條目，`scene-list.md` 序章 |
| ✅ 已收 | `foes-040-g4` | 四年級五隻新對手，每隻三張（`blank`、`charge`、`restored`）加紋章：`beam-giant`、`lamp-moth`、`scraped-sheep`、`river-serpent`、`waiting-boots`。另畫灰白老馬 `lost-courier-horse` 一套，檔名加 `-grey`，不改原圖 | [`monster-list.md`](monster-list.md) |
| ✅ 已收 | `foes-040-g6` | 六年級五隻：`scale-sentinel`、`star-hound`、`quill-harpy`、`tide-choir`、`last-footprint` | `monster-list.md` |
| ✅ 已收 | `foes-040-g7` | 國一五隻：`pass-latch`、`absent-slip`、`door-keeper`、`nodding-gavel`、`leaning-wall` | `src/content/foes.json` 的描述與 `monster-list.md` |
| ✅ 已收 | `stage-040-g4` | 戰鬥背景五張：`seven-wells`、`evening-bell`、`parchment-mill`、`cloud-pasture`、`old-ferry` | 檔名 `assets/battle/<地點>.webp`，規格同 `thunder-cliff.webp`；樣子看 `src/content/maps/<地點>.json` |
| ✅ 已收 | `stage-040-g6` | 戰鬥背景六張：`north-store`、`scale-tower`、`star-tower`、`book-tower`、`tide-tower`、`road-tower` | 同上 |
| ✅ 已收 | `stage-040-g7` | 國一戰鬥背景四張：`pear-pass`（梨坡關的木門與白霧）、`late-pear`（梨樹與石板街）、`everlight-tower`（塔裡的圓桌）、`tower-square`（塔門前的廣場，半夜，棚子和大鍋的火光，東邊一片白） | 同上 |
| 3 | `duel-040` | 五、六年級的戰鬥：關鍵時刻停下來問、首領破綻用讀過的證據、自選難題 | [`battle-depth.md`](battle-depth.md) |
| ✅ 已收 | `lulu-040` | 長大的露露 `lulu-grown`（六年級和國一，七歲到九歲）：一張 `neutral` 立繪、三面立牌 `npc-lulu-grown`。四歲那張只用在三到五年級 | `npc-list.md`「長大的露露」 |

### 0.4.0 已出版，接下來先做這兩包

| 分支 | 內容 | 清單 |
|---|---|---|
| ✅ `crest-041` | 小龍認名以後浮出來的紋路：已換成正式的圖（0.4.2） | [`dragon-lineage.md`](dragon-lineage.md) 9.1 |
| ✅ `route-{land,town,water,depth}` | 長明城→石磨鎮→三燈港的 2.5D 戶外路線：已接線收下（0.4.3）。真機數據出來以前，先不要鋪到其他路線 | `assets/map/route-depth/README.md` |
| `duel-040` | 五、六年級的戰鬥加強（上表第 3 列），做好就排進下一版。**開工前先拉最新 main**：`BattlePanel.tsx` 已拆成幾個檔案，對照表在 [`battle.md`](battle.md)「要改什麼就去哪個檔」 | [`battle-depth.md`](battle-depth.md) |

**圖不必再壓小了**（2026-12-26 主人：「維持高品質」）。原圖版改放 GitHub Pages（<https://u9401066.github.io/muse-dragon-pet-adventure-saga/>），每張圖都直接用 repo 裡的原檔，走到才下載。請照原來的品質交圖，不要為了 120 KB 而降尺寸或降畫質；劇情插圖一張 150～300 KB 都可以，一批 20 到 40 張。整站上限 1 GB，現在約 305 MB。claude.ai 試玩頁仍有 256 MB 的上限，縮圖由打包程式自己處理，不用替它準備小檔。

### 第二批：主線插圖，畫多少收多少

| 分支 | 內容 | 清單 |
|---|---|---|
| `pages-g4` | 四年級主線，缺 86 張 | [`scene-list.md`](scene-list.md) 裡 `ch-g4`、`m4` 開頭 |
| `pages-g6` | 六年級主線四章，缺 105 張 | `ch-g6`、`m6` 開頭 |
| `pages-g7` | 國一主線四章，缺 143 張（暑假與尾聲的 25 張已加進清單） | `ch-g7`、`m7` 開頭 |
| `pages-main-g5` | 五年級改寫後的新插圖，缺 53 張（含〈最冷的一夜〉預防線的 `t01s`、`t03s`、`k17`） | `ch-g5`、`m5` 開頭 |
| ✅ `pages-g7-guest` | 第六題〈灰渡的客人〉四張插圖：`m7-beds-and-boats--r12`、`m7-before-daybreak--v40`、`m7-open-granary--x08`、`m7-last-shift--z02`；立牌一張 `rope-saro`（薩羅，現在借用 `sailor`） | 描述在 `scene-list.md`、`npc-list.md` |

三年級主線的新插圖由 Muse 畫（`agent/muse/pages-main-g3`），不要重複。每一幕先畫 `t01`，讓每一幕至少有一張，再回頭補其他節點。

#### 尾聲 `coda-040`（國一最後三幕，全書的收尾，請當成一組畫）

| 檔案 | 畫什麼 |
|---|---|
| `assets/map/old-dragon.webp` | 一百歲的大龍，蜷著身體睡在院子裡：尾巴繞過水井，左前爪旁邊留一塊鋪著厚草的陰影，爪子底下壓著一本書。去背，寬約兩間房子。現在借用古龍的戰鬥姿勢。蛋、第二條龍都不要畫 |
| `assets/portraits/old-dragon-*.webp` | 同一條龍的對話頭像：neutral、smile、sad、surprised。毛色與眼睛要認得出是小龍長大的 |
| `assets/map/year531-pupil*.webp` | 一百年後的學生，正面、側面、背面。和原來的主角要分得出來，看不出男生或女生，背著書包，鞋帶鬆一邊 |
| `assets/map/ever-door-*.webp` | 塔門三種樣子：關著，門把綁一條紅緞帶、三個看不清的刻痕；關著，門板有粉筆字痕、刻痕被描得很光滑、門前一個空碗；開著，緞帶少一條。都不要寫出名字 |
| `assets/map/duty-chart.webp` | 牆上一張很大的輪值表，三百六十五個小格，遠看密密麻麻，只有一格空白 |

劇情看 `m7-close-from-outside`、`m7-last-shift`、`m7-pick-up-the-pen`，注意事項看 [`ending-program.md`](ending-program.md) 第 6 項與第三節。**這一組會說破結局，檔名、分支名、提交說明都只寫「尾聲」，不要寫出是誰念的書、誰關的門；圖也不要拿去當封面或前面年級的插圖。**

### 第三批：人物與物件

| 分支 | 內容 | 清單 |
|---|---|---|
| `cast-040` | 還沒有立牌或立繪的人物，共 137 位。先畫主線出現兩幕以上的；代號寫「—」的，用 `npc-list.md` 同名條目的代號 | [`scene-objects.md`](scene-objects.md)「要畫的人物」 |
| `props-040` | 借用中的地圖物件。先畫七井的秤（粗麻繩吊著，秤桿中間綁鈴鐺）、三號坑口、伙房、晚鐘號的船艙、羊皮紙坊、牧舍，再畫十二個風鈴、軍旗、藍門、小燈臺 | `scene-objects.md`「要畫的物件」 |
| `straw-pile` | 麥稈堆由 16 捆改成 14 捆 | `assets/map` 的麥稈堆 |

### 可以等到 0.4.0 以後

支線插圖 `quest-pages-<地點>`、路邊故事與小站插圖 `station-pages-2`、大道旁觀察牌的近景 `wayside-near`。

### 畫之前請注意

- 葛蘭在四年級沒有出場，四年級任何一張都不要畫他。門後的女人只畫門縫透出來的光，不畫臉。
- 三到六年級的圖都不要畫出椅背後面的字、灰渡、刮頁。國一寒假的灰渡和下學期〈高椅子〉照劇本畫，但不要拿去當封面、宣傳圖或前面年級的插圖。
- 希爾薇在六年級下學期〈急信摺角上的名字〉走後不在隊伍裡，直到暑假最後一幕才回來。中間的插圖不要畫她。
- 圖上不寫字，文字由程式排。檔名用節點代號，畫之前看最新的劇本。
- 三年級故事改成十四年前，四張還沒畫的圖，數量照新的說明：`m3-eleventh-ring--c03` 十三條布條、`q3-leaf-says--c06` 十一顆豆子和十四本、`q3-sixteen-soles--a01` 十四片、`q3-east-on-top--t01` 十四張。
- 要知道還缺哪幾張，執行 `bun assets/runtime/capacity/audit.ts --list`。圖放進對應資料夾再跑 `bun run content` 就會自動換上。

## 0.3.1 的工作包（已由上面取代，留作紀錄）

0.3.0 已出版。`traces-shared`、`traces-main`、`summer-foes`、`summer-objects`、`station-fixes`、`station-pages`、`dialogue-latency`、`magic-ward-fx`、`kingdom-ground` 都已收下並接進遊戲，謝謝。接著做這些，互不衝突，可以各派一個 subagent：

| 順序 | 分支 | 內容 | 清單在哪裡 |
|---|---|---|---|
| ✅ | `walk-ui` | 走路介面：浮動搖桿、底部列、頁籤與圖示的正式美術。遊戲已照這個版面運作，現在用的是暫代圖 | 本檔「C18 走路介面」 |
| ✅ | `spells` | 技能圖示 30 張與五種法術特效。目前圖示是一個字 | 本檔「C16 技能圖示與五種法術」 |
| 3 | `summer-pages` | 主線插圖還缺 58 張，先畫每一幕的章回頁（`t01` 到 `t03`） | [`scene-list.md`](scene-list.md) 裡 `ch-`、`m` 開頭 |
| 4 | `cast-031` | 新故事的人物，還沒有頭像與立牌：托比、瑪露、溫蒂、山姆、諾亞、桃樂、提歐、敏蒂、彼得、約瑟、蘇菲，以及東橋寇爾的三面 | [`npc-list.md`](npc-list.md) 搜尋名字 |
| 5 | `station-pages-2` | 路邊故事與小站的插圖還缺 62 張 | `scene-list.md` 裡 `w`、`s` 開頭 |
| 6 | `traces-side` | 支線留下的痕跡，可以再拆成幾條分支 | [`trace-art-list.md`](trace-art-list.md) 第三批 |
| 7 | `wayside-near` | 大道旁觀察牌的近景版：蝶、蛙、鳥、蟹 | [`map-art-list.md`](map-art-list.md) |

- 圖放進對應資料夾再跑 `bun run content` 就會自動換上，不必改程式。圖上不寫字，文字由程式排。
- `everlight-terrain`（立體地形試走）先不併進 0.3.0。1：1 走完要五小時，和「每區約五分鐘」的目標不同，等主人看過試作再決定方向。
- 對手與介面之外，`docs/ui-kit.md` 第三批元件有空再做。

人物的姓名、代號以 `npc-list.md` 為準；`src/ui/art-list.ts` 由程式產生，合併時我會重產，不必手動解衝突。

## 全部工作包

| 包 | 內容 | 可以改的檔案 | 優先 |
|---|---|---|---|
| ~~C1 戰鬥主角動作~~ | ✅ 已收下並接進遊戲：希爾薇 4 動作、幼龍 3、少年龍 3 | — | 完成 |
| **C2 失名者（長期）** | 十九種 ✅ 已收下，已寫好的章節全部到齊。雁歸驛三種 ✅ 已收下，接著畫暑假的 `windless-griffin`、`barnacle-knight` | `assets/foes/**`、`foes.json`、`bestiary.md` | 3 |
| ~~C3 小地圖補件~~ | ✅ 七地 147 件物件與建築全部收下，任務前後造型也已接上。之後只補新章節，缺哪些以 [`scene-objects.md`](scene-objects.md) 為準 | `assets/map/**` | 完成 |
| **C4 戰鬥手感與換裝** | 營火夜談 ✅ 由 Claude 完成。**接著做兩件事**，見 C4 小節：①四種新怪的破綻與大招 ✅ ②把換裝補齊（討債的劍、穀窖守衛劍 ✅）。**血量、傷害、週期改由 Muse 調**，請不要動 | `src/engine/{duel,battle}.ts`、`src/ui/BattlePanel.tsx`、`src/ui/battle.css`、`src/ui/battle-art.ts`、`src/ui/world/BattleScene.ts`、`tests/duel.smoke.ts`、`assets/battle/worn/**` | 1 |
| ~~C5 裝備與用品圖~~ | ✅ 12 件已收下並接進遊戲。只剩重畫 2 件，見 C5 小節 | `assets/items/**` | 3 |
| **C10 人物設定圖** | 前 27 人 ✅。第 7 節 33 人的立牌與立繪已先畫好，不必補設定圖。**新增的人**見 [`npc-list.md`](npc-list.md) 第 8 節，可以直接畫立牌與立繪。奧弗只在插圖出現；尼爾、皮貨商人、歐格、諾雅只在對話出現，不必畫立牌 | `assets/ref/npc-*.webp` | 2 |
| **C6 人物立繪與立牌** | 77 人的三面立牌與平常表情 ✅ 全部收下，圖包與轉身補丁已套用。接著只剩新人物，名單見 [`scene-objects.md`](scene-objects.md)「要畫的人物」 | `assets/portraits/**`、`assets/map/npc-*` | 2 |
| ~~C7 戰鬥背景~~ | ✅ 12 張已收下，`crossroads-inn` 雨夜版也已換上。其餘等後面章節的劇本 | `assets/battle/*.webp` | 完成 |
| **C8 劇情插圖** | 只畫**主線**（`ch-`、`m` 開頭），支線（`q`）的上學期四地由 Muse 畫。先畫序章三張與 `ch-g3-millstone-wall--t01`，再畫 `m3-growing-granary--t03`、`m3-line-46--t02`、`m5-snowbound--t03`、`m5-count-together--c08`。有新人物的，等設定圖通過。見 [`scene-list.md`](scene-list.md) | `assets/scenes/ch-*`、`assets/scenes/m*` | 1 |
| **C15 行囊與選單外觀** | ✅ 已接進遊戲：行囊用你的石廳版面（`src/ui/Bag.tsx`、`pack.css`），選單、受擊碎屑、五塔印記照 `gear-room` 分支收下。少年龍用戰鬥掛點。`Dressing.tsx` 沒有另外掛上。**想請你補**：希爾薇立繪的頭盔、鎧甲、手套、靴子、腰帶分層，以及幼龍立繪專用的額飾 | `assets/items/pack/**` | 3 |
| **C18 走路介面** | 底部列、旅伴頭像框、浮動搖桿、圖示、分頁標籤、紅點換皮，見下面 C18 小節 | `assets/ui/walk/**`、`assets/ui/controls.css` | 1 |
| ~~C16 心石試煉~~ | ✅ 五顆心石、五道門、塔底戰場全部收下，已接進龍巢與戰鬥 | — | 完成 |
| **C9 裝備與物品（長期）** | `g3-1`、`g3-2` 文字與圖 ✅ 全部通過。接著往下做，一次最多同時交四包。見 [`item-plan.md`](item-plan.md) | `src/content/goods/**`、`assets/items/**`、`src/ui/art-list.ts`（自動產生） | 1 |
| **C11 龍的外觀** | 五種單氣息 ✅ 已接進戰鬥、龍巢與進化圖鑑（圖鑑小卡由你的進化圖裁成）。青年龍以後等內容接近時再畫。`assets/battle/looks/claude.patch` 已套用，請自行移除 | — | 暫停 |
| **C17 介面元件** | 第一批七種 ✅ 已接進遊戲（`src/ui/Reward.tsx`）。第二批七種 ✅ 已收進元件庫，路砧的外框與槌子動畫已接上（`src/ui/Forge.tsx`）；比較箭頭、狀態小圖、連對、章節卡、等待畫面由 Claude 之後接 | `assets/ui/**` | 2 |
| ~~C12 大地圖圖章~~ | ✅ 49 張全部收下，已畫進全圖與行走圖 | — | 完成 |
| ~~C13 地圖圖示與會動的東西~~ | ✅ 30 張全部收下。任務標記、小船、海鷗、烏鴉、羊群、炊煙、鯨尾已接進遊戲 | — | 完成 |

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
| `prop-boat-hull.webp`、`prop-net.webp`、`prop-fishrack.webp`、`prop-anchor.webp` | 港口：架在木墩上的小船、晾著的漁網、晒魚架、舊船錨 |
| `in-shelf-jars.webp`、`in-table-bread.webp`、`in-candles.webp`、`in-tally.webp`、`in-spindle.webp`、`in-brushes.webp`、`in-measure-box.webp` | 室內：陶罐架、擺了麵包和蠟燭的矮桌、三叉燭臺、刻滿記號的石板（**不可有可讀的字**）、紡錘、一罐刷子、量糧的方斗 |
| `npc-<代號>.webp` | 三燈港、雷痕崖的鎮民，等 C10 設定圖通過後畫；另交湯瑪、蘿絲、小布的 `-side`、`-back`（**改看 C14 的逐人清單**） |

## C14 地圖上的人物立牌 ✅ 74 人三面已收下

逐人清單、規格與順序在 [`map-figures.md`](map-figures.md)。先交 `npc-martha`、`npc-tilly` 各三面當樣圖。取代 C3 補件表最後一列。

## C4 補破綻與換裝

**破綻：** 十九種全部到齊 ✅。以後每加一種對手都要有一句看得懂的線索；`bun run balance` 的表會列出「待補」。

**換裝現況：** 戰鬥時會畫在身上的有 13 件（劍 2、盾 2、飾品 5、披風 2、鈴 2）。之後補上討債的劍與穀窖守衛劍，其餘 `goods/` 裡的裝備穿上只有能力，看不到外觀。

1. 先補**看得見的部位**：劍、盾、頭盔、鎧甲、披風、額飾。手套、靴子、腰帶、戒指太小，戰鬥中不畫，只在行囊顯示。
2. 頭盔與鎧甲不要一件一件疊圖對位，改成**每套一組完整姿勢**：`assets/battle/worn/<套裝代號>-<idle|windup|attack|guard|hurt>.webp`。先做三年級的一套給我看，通過再往下。
3. 登記改成資料驅動：圖放進資料夾、執行 `bun run content` 就會出現，不要每件手寫 import。
4. 地圖上的希爾薇先不換裝。

## 長明城的新場景（C3，序章用）

`src/content/maps/everlight.json` 現在有兩件是程式畫的：`prop-tower`（長明塔，720 × 990，塔頂有燈火、正門半開）、`prop-bell`（早課的木鐘架，256 × 368）。另外請畫學徒庭 `bldg-school`（576 × 640，尖窗、門上有書本木牌，不可有文字）。放進 `assets/map/`。

## C5 重畫兩件

- `item-wheat-nest.webp`（麥稈軟窩）：拿掉東方龍紋與流蘇，改成麥稈編的圓窩、鋪羊毛氈。
- `item-wind-chime.webp`（哨塔風鈴）：現在像日式風鈴。改成鍛鐵圓環下掛五根長短不一的銅管與一片藍玻璃。

- 新增兩件詛咒物品圖，都要能看出「好像有點不對勁，但不可怕」：`item-clinging-ring.webp`（舊銀戒，內側有刮痕，一縷墨纏在上面）、`item-debt-sword.webp`（劍柄纏滿欠條的長劍，朝向與構圖照 `item-mill-blade.webp`）。
- 新對手「墨影」目前借用 `ink-wraith`，不必另外畫。

## C18 走路介面

主人要求：搖桿不固定在角落，狀態列移到最底下，選單減少層數。程式已經做好可以玩的版本，用現有的圖暫代。**版面座標已定，這一包只換皮。** 位置與大小在 `src/ui/walk.css`，請不要改；顏色、材質、圖示位置在 `assets/ui/controls.css`，可以改。畫面上有什麼、點了會去哪，見 [`ui-kit.md`](ui-kit.md)「走路介面」。

圖都放在新資料夾 `assets/ui/walk/`。尺寸是 @2x 的像素，畫面上顯示一半大。

| 檔名 | 內容 | @2x 尺寸 | 現在用什麼暫代 |
|---|---|---|---|
| `dock-frame.webp` | 底部列外框，九宮格：左右各 48、上 24、下 16 不伸縮，中間可以左右拉長。羊皮紙底、黃銅上緣，兩端有收邊。螢幕寬 320–430 時都要好看，橫拿時會拉到 900 | 384×132 | `controls.css` 的漸層與鉚釘 |
| `pal-ring.webp` | 旅伴頭像框，中間透明，右下有一塊放等級的小牌。牌面留空，「21 級」由程式寫字 | 124×88：圓框直徑 84、靠左上置中；等級牌 72×32、右下 | 一圈細線與紅棕色小底 |
| `stick-base.webp` | 浮動搖桿底盤，半透明。深淺兩圈邊線，雪地、草地、夜路上都看得清楚，也看得到腳下的路 | 232×232 | CSS 漸層圓圈 |
| `stick-knob.webp` | 搖桿握把，不透明度約九成 | 100×100 | CSS 漸層皮革圓鈕 |
| `icons.webp` | 五個圖示橫排，順序：行囊、手札、地圖、離開、齒輪。縮到 34 px 仍分得出來，外形差異要大 | 480×96，每格 96×96，物件留 6 px 空 | `travel-kit.webp` 的行囊、手札、地圖、門、齒輪格 |
| `tab.webp` | 分頁標籤，九宮格四邊各 16。左右排列兩格：沒選、選中。選中的要像翻開的那一頁，不能只差顏色 | 256×88，每格 128×88 | CSS 漸層按鈕 |
| `heed.webp` | 提醒小紅點，火漆印的樣子。左右兩格：小圓點、放得下「餓」或數字的大圓。字由程式寫 | 80×40，每格 40×40 | CSS 紅色圓點 |

做法：

1. 只改 `assets/ui/controls.css` 裡走路介面的規則：`.dock`、`.pal`、`.heed`、`.cog`、`.gem-*`、`.ribbon`、`.stick`。引用新圖以後，舊的漸層要一起刪掉。
2. 圖網址照 `assets/ui/controls.ts` 的寫法接進來，開場就要用到，整包不超過 150 KB。登記在 `assets/MANIFEST.md`。
3. 圖上不可以有字。圖示下的小字、等級、紅點裡的字都由程式寫。
4. 皮革、黃銅、羊皮紙的做法照現有選單。不要亮色塑膠感，也不要現代手機圖示。

驗收：

- 360×640、390×760、412×915 三種直拿與 812×375 橫拿各截一張：石磨鎮、王國大道、搖桿拖動中、旅伴面板。底部列仍是 66 px 高加安全區，按鈕沒有移位，字沒有被圖蓋住。
- 搖桿放在白天的雪地、黃昏的草地、夜裡的港口，三處都看得清楚外圈與握把。
- 關掉圖片時，按鈕名稱仍然讀得到。
- 按下、開著面板、紅點亮起三種狀態都看得出差別，而且不只靠顏色。

## C8 劇情插圖

**還缺的張數與逐張的畫面、出場人物與規格見 [`scene-list.md`](scene-list.md) 第 2 節。**
人物先照 [`npc-list.md`](npc-list.md) 定設定圖，再畫有配角的插圖。先交 `ch-g5-silent-granary--t01`（沒有配角）確認方向。

## C11 龍的外觀

- 造型照 `assets/ref/dragon-subject-lineages.webp`，體型、腳底與姿勢照現有少年龍三張（`assets/battle/actors/juvenile-*.webp`），只換鱗色、角與翼，動作與裝備掛點才能共用。
- 檔名 `assets/battle/looks/<外觀>-<姿勢>.webp`，姿勢 `idle`、`breath`、`hurt`；規格同戰鬥主角。
- 緋紅披巾要保留。不要畫吐出來的火或冰，由程式加。
- 進戰鬥時依 `save.dragon.look` 換圖，沒有圖就用銀白本色；`BattleInit` 需要多傳一個外觀欄位。

## C16 技能圖示與五種法術

規則見 [`growth.md`](growth.md)。遊戲現在用文字方塊和程式畫的粒子，圖放進去就會換上。

**一、技能圖示 30 張**：`assets/ui/skills/<代號>.webp`，128 × 128，透明底，墨線加淡彩，像羊皮紙上的木刻章。縮到 32 像素仍要認得出來。圖裡不要有字和數字。放好後執行 `bun run content` 就會登記。

| 代號 | 畫什麼 |
|---|---|
| `fire-1`、`fire-2`、`fire-3` | 草尖上往前跑的火；添進火裡的木柴；整片天邊的火光 |
| `wood-1`、`wood-2`、`wood-3` | 風裡的一片新葉；石縫冒出的芽；一棵大樹的樹蔭 |
| `ice-1`、`ice-2`、`ice-3` | 腳邊的一圈霜；冰上的裂紋；封起來的河面 |
| `wind-1`、`wind-2`、`wind-3` | 推著人的一陣風；張開的龍翼；捲成一圈的羽毛 |
| `earth-1`、`earth-2`、`earth-3` | 立起的石壁；落下的小石頭；連成一線的山 |
| `dawn-drill`、`first-step`、`slant-moon`、`breathe-together`、`full-moon` | 晨光裡的劍；往前跨的一步；斜斜一道月牙劍光；劍與龍的吐息；劍光畫成的圓月 |
| `stand-firm`、`look-first`、`no-retreat`、`look-twice`、`shield-wall` | 站穩的靴子；一隻眼睛；插在地上的盾；回頭看的兩隻眼睛；並排的盾 |
| `lead-way`、`count-beats`、`sharp-eyes`、`far-gaze`、`try-again` | 指路的手；打拍子的木棒；葉子後的莓果；高處遠望的人；擦掉重寫的一行 |

**二、五種法術的特效**：`assets/battle/spells/<fire|wood|ice|wind|earth>.webp`，一排六格，每格 256 × 256，透明底。火＝貼地燒過去；木＝嫩葉繞著主角一圈；冰＝從對手腳邊結起來；風＝弧形的風帶著羽毛；土＝石塊從地面立起。先交 `fire` 一張確認方向，接線由 Claude 做。

不要照抄其他遊戲的技能圖示。
