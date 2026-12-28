# 劇本格式：主線、支線、地圖

給寫劇本的人與 agent。欄位定義以 `src/content/schema.ts` 為準；文筆見 `style.md`，篇幅與題目見 `WORLD.md` §6，劇情規劃見 `story-plan.md`、`chapters.md`。

## 檔案

| 內容 | 位置 | 檢查 |
|---|---|---|
| 主線一章 | `src/content/story/<chapterId>.json` | `bun run scripts/validate-content.ts <檔>` |
| 支線一條 | `src/content/quests/<questId>.json` | 同上，另有 `bun run t ./tests/quest.smoke.ts` |
| 主線第二幕以後 | `src/content/quests/<questId>.json`，編號用 `m` 開頭 | 同支線 |
| 路邊故事 | `src/content/roads/<taleId>.json`，寫法見 [`long-roads.md`](long-roads.md) | 同上 |
| 地區地圖 | `src/content/maps/<zoneId>.json`，欄位見 `small-map.md` | `bun run t ./tests/zone.smoke.ts` |

新增或刪除檔案後執行 `bun run content`，載入清單會自動更新，**不必改程式**。`status: "draft"` 不會進遊戲。

## 節點

| `type` | 用途 | 欄位 |
|---|---|---|
| `narration` | 旁白，一格 40–90 字 | `text`、`en?`、`listen?`、`next` |
| `line` | 臺詞，一格 40 字內，同一人一次最多 4 格 | `speaker`、`expr?`、`text`、`en?`、`listen?`、`next` |
| `tale` | 小說頁：三年級 300–400 字、五年級 600–900 字 | `title`、`text`、`glossary?`、`next` |
| `passage` | 殘卷與 3–5 題閱讀題 | `title`、`text`、`glossary?`、`questions`、`next` |
| `battle` | 劇情戰 | `foe`、`next` |
| `choice` | 選擇；`effects` 可以立旗標 `{ "kind": "flag", "flag": "…" }`；`{ "kind": "grade", "grade": 3 }` 改讀到第幾卷，舊序章用過，現在沒有劇本用 | `prompt`、`options`（`text`、`next`、`effects?`） |
| `branch` | 分岔；出版以後才加的寫 `late: true`，舊存檔往回看時走 `else` | `if: { flag }`、`then`、`else`、`late?` |
| `close` | 可以在這裡把書闔上，也可以翻下去；不算走完這一幕。目前只有國一暑假桌邊用 | `road`、`title`、`entry`（40–150 字）、`page?`（借哪一頁的插圖）、`next` |
| `testify` | 對證：從證物選出與某句話矛盾的一份 | `speaker`、`prompt`、`claims`、`evidence`、`next` |
| `order` | 把事情排出先後；`items` 照正確順序寫，畫面會打亂。`hint` 可換掉「依照發生的先後點選」那句，例如照圖紙的步驟修東西 | `prompt`、`items`（3–6 項）、`hint?`、`explanation`、`next` |
| `mend` | 把撕碎的信拼回去；`pieces` 照正確位置寫（由左到右、由上到下），畫面會打散 | `prompt`、`title`、`cols`（1 或 2）、`pieces`（3–8 片，每片 28 字內）、`explanation`、`next` |
| `recall` | 把缺的名字填回去：點字卡填進空格，填錯沒有懲罰。`almost` 是另一個說得通的答案，填了有人回話，再填一次 | `prompt`、`answer`（2–6 字）、`tiles`（4–14 張單字卡，要湊得出答案和 `almost`）、`notes?`（旁邊看的紀錄：`title`、`quote`）、`almost?`（`text`、`reply`）、`miss`（填別的字時說的話）、`explanation`、`next` |
| `write` | 自己寫。`keep: "name"` 是孩子的名字，之後旁白和台詞裡的 `{name}` 會換成它，**全書只准用在尾聲那一格**；加 `first: true` 是第一次報名字，已經有自己的名字就不改。`keep: "dragon"` 是他給龍取的名字，換掉 `{dragon}`，沒取就是「小龍」，所以句子要什麼名字都讀得通；什麼時候用，見 [`dragon-name.md`](dragon-name.md)。`en` 裡寫了 `{name}`、`{dragon}` 的格子不配音；只寫在 `text` 裡的照樣配音，`en` 寫 little dragon 這類叫法就好。旁白加 `show: "dragon"`，文字上面會放冒險的龍現在的樣子，帶著認名的紋路；現在只有認名那一格用。`show: "lookout"` 會放小山丘上的望海鏡，已經除霧，可以對準、放大；`recall` 也能加，畫面先看見起霧的鏡片，按「喚名」才填字，填對霧才散。只給〈不靠岸的船〉用。`keep: "margin"` 是寫在書頁邊的一句話，只留在這臺裝置，可以空著 | `prompt`、`hint?`、`keep`、`first?`、`next` |
| `ending` | 結局，至少一個 | `endingId`、`title`、`rewards?` |

- 旗標還可以寫 `done:<章節或支線 id>`、`done:<id>:<endingId>`，代表那一段已經完成（或以哪個結局完成）。
- `testify` 的 `claims` 裡，站得住腳的話只寫 `text`；有破綻的加 `evidence`（證物 `id`）與 `reply`（被指出後他說的話）。`evidence` 的 `quote` 必須逐字出自先前讀過的殘卷。
- `testify` 加 `"unmoved": true`：問完了，對方還是不改主意。畫面不說「說錯了」，也不換成讓步的樣子。`reply` 照樣要寫。
- `battle` 可加 `tune`，只改這一場：`level` 換題目的年級、`share`（0.1–1）縮短戰鬥、`verse` 換掉要喊的真名（八個字或十六個字）。一個名字分三次念時，接三個 `battle`，每場 `share` 寫 0.35 左右，`verse` 各寫一段。沿用五年級以前的老朋友，在四、六年級和國一出場時寫 `level`。
- `rewards` 用 `{ "kind": "coins", "amount": 10 }` 或 `{ "kind": "item", "id": "…" }`，物品 id 必須已存在。
- **重演**往事時，`narration`、`line`、`choice`、`testify` 可加 `mark`：`"tried"` 是我們現在試排的，`"record"` 是有紀錄或親身經歷的人說的。畫面會標「我們試排的」（虛線）與「當年真的發生過」（實線）。重演裡的選擇不可以改寫史實用的旗標。
- `cast`：這份劇本新登場的人物，`{ "代號": "名字" }`。代號只用小寫英文與連字號。
- `en`／`listen`：英文配音與聽寫字，寫法見 `english-voice.md`。`tale`、`passage` 不寫。

## 支線

```json
{
  "questId": "q3-three-lines", "title": "三句歌", "grade": 3, "thread": "greywater", "status": "published",
  "zone": "millstone", "giver": "小布", "note": "小布的母親每年冬天唱三句就停。她在哪裡學會這首歌？",
  "needs": ["done:ch-g3-millstone-wall"],
  "beats": [
    { "object": "bram", "at": "a01", "until": "b01", "objective": "聽小布把話說完" },
    { "object": "loom", "at": "b01", "objective": "看看織布機上的那條布邊" }
  ],
  "adds": [{ "id": "loom", "kind": "clue", "sprite": "spindle", "name": "舊紡車", "at": [3, 11], "room": "rose-home" }],
  "changes": [{ "object": "bram", "talk": ["……"] }],
  "remembers": { "name": "……", "note": "……" },
  "nodes": {}
}
```

- 每一段 `beats` 從碰到 `object` 開始，走到 `until` 停下；最後一段走到 `ending`。`until` 就是下一段的 `at`。
- **第一段是託付人把事情說給你聽**，說完手札自動多一條。不要寫「接受／拒絕」。
- `needs` 省略代表一到這裡就能接。與主線結局有關的支線才需要寫。
- 同一條支線的段落不要和主線段落同時停在同一個物件上；主線會優先。
- `adds` 的物件在支線出現之後才擺上；`when: "before"／"after"` 以這條支線是否完成為準。加 `"flag"` 的，孩子做過那件事才擺上去，用來留下選擇的影響。
- `changes`：完成後至少改變一個人或物件說的話，要**看得見事情不一樣了**。結局不同、說的話也該不同時，同一個物件寫兩筆，各加 `"ending": "<endingId>"`；沒寫 `ending` 的是共用版。
- `remark` 選填，讀完在結尾出現的手札小註：`title`、`text`、`sources`（政府或學術來源的網址）。寫法和路邊故事相同。
- `greywater` 必填 `remembers`。名字會寫進手札「想起來的人」，國一終章會用到。

### 主線第二幕以後

同一個地點的故事接著往下走時，用支線的格式，差別只有：編號 `m3-…`、`"thread": "main"`、`"act": 2`（到 6），`needs` 寫明接在哪一幕之後（`done:ch-g3-millstone-wall` 或 `done:m3-…`）。

- 標記是紅色火漆印，一解鎖就會指路，手札排在主線那一段；`giver` 寫這一幕的主角，`note` 寫這一幕追的問題。
- 第一幕結束後，地點已經恢復顏色。新房間、新出口寫進該地點的地圖檔；只在這一幕出現的人與物件寫在 `adds`。
- 每一幕的 `ending` 要留一個還沒回答的問題，接到下一幕。

## 讓孩子動手：跟線索、挖東西、拼回去

示範：`src/content/quests/q3-ink-trap.json` 三種都有。

**跟著線索走**：在 `beats` 的一段加 `trail`。這一段不會在地圖上標出目標，孩子要自己看腳印找過去；三格半以外看不見。

```json
"trail": { "mark": "pad", "way": [[10, 17], [9, 18], [9, 20], [10, 22]],
  "others": [{ "mark": "paw", "way": [[11, 17], [14, 17], [14, 18]], "note": "腳印前面都有小點。鎮長的狗來這裡聞過小石牛。" }] }
```

- `mark`：`boot` 鞋印、`hoof` 蹄印、`paw` 有爪痕的獸足、`pad` 沒有爪痕的圓腳印、`bell` 鐘聲（越近越響，身邊會朝那個方向畫出聲波，聽不見的孩子也看得到）。
- `way` 從前一段的物件旁邊開始，**終點離目標兩格以內**；每個點都要能站，目標要在戶外。
- `others` 是別人留下的假路，最多三條。走到底會說 `note`（40 字內）：要告訴孩子**為什麼不是這一條**，走錯也有收穫，不要只說「找錯了」。
- 先在一篇文字裡教會分辨的方法，再讓孩子去跟。`objective` 要寫清楚跟哪一種、往哪裡走。

**小龍聞到東西**：`chest` 加 `"buried": true`，並且一定要有 `loot`。地上看不出來，走近三格半以內，小龍會跑過去嗅，按鈕變成「跟小龍一起挖」。可以單獨放在地圖上當祕密，也可以當作一段的 `object`，挖開後直接接著說故事；`objective` 要說出大概的方位。

**拼回去**：`mend` 的每一片都要**斷在句子中間**，靠語意才接得起來。寫完把每一片互換試試看，若有第二種也通順的排法就重寫。`explanation` 用文中的話說明為什麼這樣接。

## 連讀頁：一段要寫多長

連著的 `narration` 和 `line` 會排在同一頁（`src/ui/Novel.tsx`），到下一個選擇、殘卷、推理關、戰鬥、`tale`、結局，或這一段 `until` 為止。`branch` 不會打斷。

- **一段大約 300–800 個中文字，之後有一件事要孩子想或做。** 看字數，不看句數。不要為了好按拆成小段，也不要兩三句就問一題。
- `bun run stretches` 會量每一段，寫進 [`long-reading.md`](long-reading.md)：超過 1,200 字和不到 100 字就被打斷的都列出來。只是提醒，不會擋提交。
- 同一個人接連說好幾格，名字只寫一次；換人或插了旁白才再寫。每一格是一個自然段，照小說分段的習慣斷句。
- 「一句一句」時，說話的人用立繪站在紙頁上方；「整段展開」時改成名字旁的小頭像，用的是那個人這一輪第一句的 `expr`。插圖跟著文字，放在那一格上面。
- `en` 在「一句一句」時出現一句念一句；「整段展開」不自動念，每一句旁邊有播放鈕。
- 存檔記的是讀到哪一格（`onAt`）。整段展開時，捲到哪一格就記到哪一格，兩種讀法可以隨時互換。

## 往回看與重讀

- 對話、選擇、殘卷的題目、排順序、拼信與對證的畫面都有「往回看」，會翻出這份劇本到目前為止讀過的內容。手札「任務」和「見聞」裡每一篇都有「從頭重讀」，沒讀完的只到讀過的地方。
- 不必為它多寫任何東西。存檔的 `progress.story[id].turns` 只記岔路，內容由 `src/engine/retell.ts` 照 `nodes` 重新排出來。
- 做完的委託還有「再走一次」，可以重新選；走完才換上新的結果（`docs/dragon-lineage.md` 第 10 節）。支線的選擇要立旗標，就用自己這一篇專用的名字，不要和別篇共用。
- **已經出版的劇本，節點代號和選項順序不要改**，改了舊存檔的重讀會停在那個岔路口。改錯字、改句子沒有關係。萬一讀到一半的那一格不見了，會退回那一段的開頭（`placeOf`），不會當掉；孩子得重讀一次，所以還是不要改。

## 立牌與人物代號

- 人物：`hunter`（石磨鎮獵人沃恩）、`thomas`、`rose`、`boy`、`glenn`、`mira`、`bart`、`finn`、`clerk`，以及通用外貌 `innkeeper`（旅店老闆娘）、`shipwright`（船匠）、`sailor`、`shepherd`、`elder`（老婦）、`man`、`woman`、`girl`、`messenger`。雷痕崖另有 `copyist`（席恩）、`ruben`（魯本）、`ike`（艾克）、`nisha`（妮莎）、`cairn-man`（阿石），葛妲用 `shepherd`。
- 戶外擺設：`sign`、`stone`、`chest`、`desk`、`ledger`、`boat-hull`（3 格寬）、`net`（2）、`fishrack`（2）、`fence`（2）、`stone-wall`（2）、`crate`、`anchor`、`well`、`cairn`、`sheep`、`dead-tree`、`barrel`。
- 建築：`house`（3×2）、`mill`、`bin`。`granary` 的牆上寫著「一百二十日」，只給石磨鎮用。
- 室內：`sacks`、`ladder`、`table`、`table-bread`、`brushes`、`measure-box`、`barrel`、`shelf`、`hearth`、`bed`、`spindle`、`tally`、`candles`。

地圖上的 `sprite` 與劇本的 `speaker` 用同一個代號，立繪與小人才會一致。

## 閱讀題

- 四層次、解析、誘答的規則見 `WORLD.md` §6.3 與 `reading.md`。每題四個選項，**正解位置平均分散，正解不要每次都最長**。
- 題目 `id` 全作不可重複：`<chapterId 或 questId>-<節點>-<題序>`。
- 新稿必須由沒參與寫作的人不看答案重新作答，全部一致才能改成 `published`。

## 大量編寫：領任務到交件

1. 在 [`quest-progress.md`](quest-progress.md) 的「還沒寫的大綱」領任務，內容看 `quests-g3.md`、`quests-g5.md`。
2. 劇本檔寫上 `curriculum`（照抄大綱的課綱條目，例如 `["數 N-3-4", "英 Ac-II-3"]`）。條目不顯示給孩子。
3. `bun run quests`：把**所有**任務放在一起檢查，幾秒完成。會抓前置條件、走不到結尾的分支、擋門、擋路、疊在一起、目標旁邊按不到。擺放錯誤會建議空位；建議只看走不走得通，合不合劇情要自己判斷。
4. subagent 寫手只 `git add`，不提交；總表、錄音清單、插圖清單、字型由維護 `main` 的人合併時產生，所以寫手那邊這幾項測試失敗是正常的。
5. 沒看過答案的 subagent 盲測：逐題作答、找矛盾、找危險動作（火、水、繩子、野生動物、吊掛物），改好才 `published`。
6. 合併後把產生檔全部重做一次：`bun run content`、`voice`、`objects`、`progress`、`stats`、`stretches`、`pace`，不要手動解這些檔的衝突。再實際走一遍。

同一個地方最多同時進行 4 條支線，同一個人身上一次只有一件事（`onOffer()`，`src/engine/quest.ts`）。前置條件少的先出現，做完一條才補下一條，所以同一章寫再多支線，地圖也不會滿是問號。

擺東西的規矩：

- 戶外空地快滿了（無聲穀窖的院子尤其擠）。新任務優先放進房間，每份最多在戶外加兩件會擋路的東西。
- 門口前一格、線索經過的格子、只有一格寬的路，不要放東西。
- 做完任務就用不到的道具，加 `"when": "before"`。
- 同一個人不要同時出現兩次；地圖上已經有的人，直接用他當目標。
