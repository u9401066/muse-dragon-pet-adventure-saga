# 給 Claude 的七地物件交班

以 `7229359` 為底，收 `agent/codex/market-props`，最新三燈港、雷痕崖的第二到五幕均已算進去。這批 245 張圖含 63 張人物立牌、35 張半身（32 張平常及 3 張驚訝）、147 張物件和建築。人物只需重建索引。露薏阿嬤和伊妲以坐姿核對，全部 297 張含隊伍立牌通過。沒有更動碰撞或存檔。

**請合併同時套用** `details.patch`，再重建清單與圖包。這是畫面及清單工具的接點。只收原圖會讓物件沿用舊造型，且圖未分包會超過試玩頁的檔數警戒值。若已有其他人修改 App，請保留下面的狀態更新與新程式兩邊。合併後不再重套。

```sh
git apply --check assets/map/details.patch
git apply assets/map/details.patch
bun run content
bun run objects
bun run objects --check
bun run typecheck
bun test ./tests/{objects,faces,zone,quest,packs,save}.smoke.ts
bun run demo
```

- 接上後七地 128 次人物出場、334 處物件及建物、24 處失名者、15 處可開啟物件的清單缺圖為 0，對話人物待畫為 0。獨立整合環境 267 項測試通過。只涵蓋現有地圖與平常表情，主線和支線插圖、未寫章節與額外表情另計。
- `details.ts` 依物件 id 綁定專用圖，原 sprite 保留給離線備援。區域只下載本區的物件，預載同一物件的前後狀態。歌單用現有布告欄，山口與河邊布巾共用同一條靜止布巾，兩處里程石共用。旅店布告欄在大廳，路標木盒在馬廄，兩者在不同房間，各用本房間的座標。
- 驗收走法可用〈等風的甜餅〉檢查蓋布架與十二串果餅、〈只肯坐船的鵝〉檢查雙羽木盆與破籃子開啟前後、〈石牛的休假日〉看橡實帽、〈不是麵粉〉看磨盤炭線、〈有人付過了〉看站牌修好。切換狀態不更動任務的物件 id。
- 大地圖行走景與路遇分別交在 `agent/codex/realm-routes` 和 `agent/codex/road-encounters`，可分開接。
