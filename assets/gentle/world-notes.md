# 安心顯示的場景交接

以 `bf493265` 為準。在已接妥 `battle-art.ts` 的版本執行 `git apply --check assets/gentle/world.patch`，再套用同一份補丁。只動 `src/ui/world/ZoneScene.ts` 與 `src/ui/world/foe-map.ts`。請一起保留 `assets/gentle/world.ts`。

## 交給 Claude 的驗收路線

1. 在城鎮靠近一名還沒復名的對手，打開選單切換安心顯示，關閉後停在原位。立牌和名字應一起變，原本顯示「困難」的仍要提醒難度。復名後不應恢復敵對名牌。
2. 讓一位借用對手圖的角色靠近、轉身、巡路。檢查任務線索和特殊立繪，例如 `duck-treant`、`duck-treant-awake`、`boot-armor`。開啟時不應閃回舊圖，關閉後要保留專用原圖比例。
3. 在下載途中來回切換、進屋或完成任務。安心圖共用縮圖，與一般圖使用不同的鍵。遲到的圖片不得蓋住新模樣。離開場景或換下立牌後，原先的訂閱也要解除。
4. 介面側另查 `App.tsx` 附近物件、邀戰、影子、重溫提示，`RoadEncounter.tsx` 的預覽，`FoeBook.tsx` 和 `Retelling.tsx` 的真名、線索與回憶，以及 `Face.tsx` 經由 `avatars.ts` 取得的對話頭像。地圖補丁不會替換這些 React 介面。

`bun test ./assets/gentle/world.smoke.ts ./tests/zone.smoke.ts ./tests/architecture.smoke.ts`

## 敘事裡的蜘蛛

`src/content` 有 8 份 JSON，共 19 處「蛛」或英文 spider，含對話、英譯、手札和知識短文。以下是安心版顯示建議，原文、題目、正解及存檔維持原樣。

| 檔案與行號 | 要留住的意思與可用說法 |
|---|---|
| `maps/north-store.json` 119 | 「鞭子上都積灰了。」 |
| `traces/thunder-cliff.json` 27 | 「蓋子上都積了一層灰。」 |
| `quests/q3-next-borrower.json` 867 | 假裝對屋頂很感興趣。「假裝那裡有一隻很有意思的壁虎。」 |
| `quests/q5-one-knot.json` 433–449、496、828 | 槳沒動過才是關鍵。「兩支槳中間牽著一根細絲」「細絲沒斷」「我以為是根多出來的線！」手札也要一致。英文可用 A fine thread still joins the two oars. |
| `quests/q5-upside-down-boat.json` 217–218 | 「旁邊那幾個箱子都積了灰，只有船沒有。」英文可用 The boxes are dusty, but your boat is clean. |
| `quests/m7-open-granary.json` 912–913 | 「你把那幾筆縫成了一團亂線。」英文可用 The last letters look like a tangle of thread. |
| `quests/m7-two-sheets.json` 389 | 「只有一隻壁虎，牠叫牠走開了。」 |
| `roads/w5-bitten-tea.json` 68、238、261 | 茶樹會吸引小綠葉蟬的天敵。阿嬤可說「牠會幫妳抓蟲」，手札用「一種會捕食小綠葉蟬的天敵」。避免誤寫成昆蟲或會捕食的物件。 |

若將來連題庫也要避開特定生物，請在出題階段篩選完整題組。國語、英語、自然配對等十個引擎檔含相關字詞，顯示時直接改字可能讓題目和正解失去對應。
