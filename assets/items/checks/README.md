# 物品效果交班

這批以 `d3d12634` 為準。請一起收 `item-effects`、#81 步速探路與星莓、#82 套裝與強化、#83 食物與用品。分工範圍內的戰鬥邏輯和素材在分支上，地圖、行囊、資料、存檔和打包程式的變更放在修補檔。請 Claude 在整合分支套用，保留各包的 MANIFEST 新增列。若也要收 #77 和 #78，請先套用鎮民、幼龍的兩份動作補丁。

## 整合

以下在專案根目錄執行一次。每個檔案先檢查再套用，有衝突就停止。前三份各來自上述三個 PR。後兩份都會用到行囊，請保持順序。

```sh
for name in sets consumables exploration compare gear-pack; do
  file="assets/items/checks/$name.patch"
  git apply --check "$file" && git apply "$file" || break
done
```

五份成功後再重建圖庫，跑整合驗證。若稍早已個別套過某一份，只套剩下的。

```sh
bun run content
bun run balance
bun run typecheck
bun test ./tests/{duel,save,stats,finds,wording,zone,trace,quest,content,reading,walk,packs,road}.smoke.ts ./assets/items/checks/*.smoke.ts
bun run demo
```

## 驗收依據

- 對照 [逐件結果](results.md)。`bun assets/items/checks/report.ts` 可用實際內容重算。23 種對手、三種答題策略、每組 150 場，兩邊的每一場都從同樣的亂數種子出發。21 件直接影響傷害、減傷或星星的裝備各試 10,350 場。其餘按功能驗收。答題模式、玩家如何花星與戰術會改變結果，模擬無法預測真實小朋友的答題表現。
- 開場星星兩件分別有 165 場勝過空裝、12 場原本會贏卻輸掉。模擬策略在星星足夠時會改變出招時機，實際玩家仍能留星。維持可自行決定的機制。
- 用 Chromium 驗證 320×568、390×844、430×932 的 6 分頁、468 格，逐格捲動後核對點擊中心。附[套裝](../../ref/item-effects/390-ring.jpg)與[詛咒](../../ref/item-effects/390-curse.jpg)畫面。以實際 BattlePanel 和 useBattle 搭配替代場景驗證第一題 24 秒穿上羅盤、磨輪戒指後 27 秒，免費提示先用，熱湯實補 17 點，勝利前不扣道具，勝利結算各扣一件。未測實機。
- 18 張不在戰鬥和地圖直接取用的裝備圖合成一包，實測 314,814 位元組。行囊已穿戴欄也要透過 ItemIcon 取圖。連同 #76 至 #80 的分支與動作修補檔，分包檢查從 484 降至 467，實際 dist/game 產出 441 個檔案。門檻未調整。
- 上線的 5 套已能湊齊。規劃裡另外 10 套還沒有任何單件。17 件擺設和 39 件見聞保留裝飾及閱讀功能，不加戰力。地圖比例、戰鬥題量設定與存檔格式不變。
