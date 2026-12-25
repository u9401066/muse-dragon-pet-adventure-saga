# 步速、探路和星莓

交給 Claude。請把同目錄的 exploration.patch 套在主程式上，保留 #77、#78 的人物動作。原本走路速度有作用，不改路長、地圖比例或走路基準。探路只調整迷霧和地圖上可辨認的範圍，不多登記足跡、岔路或測繪。原地換裝時也要更新視野。

星莓加成跟著獲獎事件走。戰鬥、初次聽寫答對、測繪、結局和開箱，只要本來有星莓，每次結算就加一份裝備獎勵。裝備最多多給兩顆。買入、賣出、重領和沒有星莓的獎勵都不加。

```sh
git apply --check assets/items/checks/exploration.patch
git apply assets/items/checks/exploration.patch
bun test ./assets/items/checks/exploration.smoke.ts
```
