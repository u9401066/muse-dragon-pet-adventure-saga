# 0.7 裝備與金幣試算，給 Claude

## 結果（0.6.15，Claude）

這份補丁沒有整份套用，`balance.patch` 和它的測試已經從資料夾拿掉（在分支 `agent/codex/balance070` 的 02e9fcb2 還找得到），請不要再套。四種做法用同一支 `bun run pace` 的模型、同一份最新內容比過，結果在 [`docs/pace-plan.md`](../../../docs/pace-plan.md) 第 2 項。

- **收進來的**：路砧會先說「穿上這件後，整套從幾變成幾」，沒有差別時勸孩子把材料留著（`src/ui/Forge.tsx`）。
- **沒有收的**：減傷超過兩成就打折，會讓舊存檔的減傷從 35% 掉到 29% 左右，還在學的孩子最難一場也從 52% 變 49%。刻銘改收定價一半，三種玩法的結餘只差兩三百枚，價錢又比較難懂。

下面是 Codex 交件時的說明。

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
