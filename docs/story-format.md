# 劇本格式：主線、支線、地圖

給寫劇本的人與 agent。欄位定義以 `src/content/schema.ts` 為準；文筆見 `style.md`，篇幅與題目見 `WORLD.md` §6，劇情規劃見 `story-plan.md`、`chapters.md`。

## 檔案

| 內容 | 位置 | 檢查 |
|---|---|---|
| 主線一章 | `src/content/story/<chapterId>.json` | `bun run scripts/validate-content.ts <檔>` |
| 支線一條 | `src/content/quests/<questId>.json` | 同上，另有 `bun test ./tests/quest.smoke.ts` |
| 地區地圖 | `src/content/maps/<zoneId>.json`，欄位見 `small-map.md` | `bun test ./tests/zone.smoke.ts` |

新增或刪除檔案後執行 `bun run content`，載入清單會自動更新，**不必改程式**。`status: "draft"` 不會進遊戲。

## 節點

| `type` | 用途 | 欄位 |
|---|---|---|
| `narration` | 旁白，一格 40–90 字 | `text`、`en?`、`listen?`、`next` |
| `line` | 台詞，一格 40 字內，同一人一次最多 4 格 | `speaker`、`expr?`、`text`、`en?`、`listen?`、`next` |
| `tale` | 小說頁：三年級 300–400 字、五年級 600–900 字 | `title`、`text`、`glossary?`、`next` |
| `passage` | 殘卷與 3–5 題閱讀題 | `title`、`text`、`glossary?`、`questions`、`next` |
| `battle` | 劇情戰 | `foe`、`next` |
| `choice` | 選擇；`effects` 可以立旗標 `{ "kind": "flag", "flag": "…" }` | `prompt`、`options`（`text`、`next`、`effects?`） |
| `branch` | 分岔 | `if: { flag }`、`then`、`else` |
| `testify` | 對證：從證物選出與某句話矛盾的一份 | `speaker`、`prompt`、`claims`、`evidence`、`next` |
| `order` | 把事情排出先後；`items` 照正確順序寫，畫面會打亂 | `prompt`、`items`（3–6 項）、`explanation`、`next` |
| `ending` | 結局，至少一個 | `endingId`、`title`、`rewards?` |

- 旗標還可以寫 `done:<章節或支線 id>`、`done:<id>:<endingId>`，代表那一段已經完成（或以哪個結局完成）。
- `testify` 的 `claims` 裡，站得住腳的話只寫 `text`；有破綻的加 `evidence`（證物 `id`）與 `reply`（被指出後他說的話）。`evidence` 的 `quote` 必須逐字出自先前讀過的殘卷。
- `rewards` 用 `{ "kind": "coins", "amount": 10 }` 或 `{ "kind": "item", "id": "…" }`，物品 id 必須已存在。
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
- `adds` 的物件在支線出現之後才擺上；`when: "before"／"after"` 以這條支線是否完成為準。
- `changes`：完成後至少改變一個人或物件說的話，要**看得見事情不一樣了**。
- `greywater` 必填 `remembers`。名字會寫進手札「想起來的人」，國一終章會用到。

## 立牌與人物代號

- 人物：`thomas`、`rose`、`boy`、`glenn`、`mira`、`bart`、`finn`、`clerk`，以及通用外貌 `innkeeper`（旅店老闆娘）、`shipwright`（船匠）、`sailor`、`shepherd`、`elder`（老婦）、`man`、`woman`、`girl`、`messenger`。雷痕崖另有 `copyist`（席恩）、`ruben`（魯本）、`ike`（艾克）、`nisha`（妮莎）、`cairn-man`（阿石），葛妲用 `shepherd`。
- 戶外擺設：`sign`、`stone`、`chest`、`desk`、`ledger`、`boat-hull`（3 格寬）、`net`（2）、`fishrack`（2）、`fence`（2）、`stone-wall`（2）、`crate`、`anchor`、`well`、`cairn`、`sheep`、`dead-tree`、`barrel`。
- 建築：`house`（3×2）、`mill`、`bin`。`granary` 的牆上寫著「一百二十日」，只給石磨鎮用。
- 室內：`sacks`、`ladder`、`table`、`table-bread`、`brushes`、`measure-box`、`barrel`、`shelf`、`hearth`、`bed`、`spindle`、`tally`、`candles`。

地圖上的 `sprite` 與劇本的 `speaker` 用同一個代號，立繪與小人才會一致。

## 閱讀題

- 四層次、解析、誘答的規則見 `WORLD.md` §6.3 與 `reading.md`。每題四個選項，**正解位置平均分散，正解不要每次都最長**。
- 題目 `id` 全作不可重複：`<chapterId 或 questId>-<節點>-<題序>`。
- 新稿必須由沒參與寫作的人不看答案重新作答，全部一致才能改成 `published`。
