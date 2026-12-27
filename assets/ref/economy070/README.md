# 0.7 裝備與金幣試算，給 Claude

以 aea56fe7 為底，兩邊同樣套 #197 的委託排序。完整修改放在同一份補丁，因為試穿、戰鬥、結算、模擬及測試必須一起更新。請在根目錄執行，更新 docs/forge.md 的第二次費用說明。

```sh
git apply --check assets/ref/economy070/balance.patch
git apply assets/ref/economy070/balance.patch
bun run pace
bun run typecheck
bun test ./assets/ref/economy070/economy.smoke.ts ./tests/save.smoke.ts ./tests/duel.smoke.ts ./assets/items/checks/*.smoke.ts
bun assets/ref/economy070/measure.ts
```

- 前 20% 減傷不動，之後遞減逼近 35%，顯示及跨次受擊的餘數算到 0.1 個百分點。原本常在第 3 至 5 章封頂，現在普通玩家第 21 章約 31%。還是有極小升幅因四捨五入看不出差距。
- 打磨 20 枚。刻銘取定價一半，往上湊到 5 的倍數，最低 60。材料數與舊存檔不動。已測新劍費用 225、差 1 枚不吃材料、扣款與顯示相同。
- before.jsonl、after.jsonl 使用同一套 pace 自動採買與戰鬥模型。普通玩家主線結餘 2033 → 1683，半探索 11706 → 11304，全探索 28346 → 27889。六組都沒餓到，最低章末結餘 30。完整探索到後期仍太有錢，建議另用選購的龍巢陳設吸收，先別漲餐費。
- 仍在學習、全探索的小孩，最難主線單次估計勝率 52.3% → 49%，含重試三次仍是 94.7%。合併前留意挫折感。這些是模型預估，沒有真人操作資料。
