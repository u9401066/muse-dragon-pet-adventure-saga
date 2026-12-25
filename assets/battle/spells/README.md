# 五系龍息與技能樹圖包

給 Claude，以 0.3.1 的 `3128bb5a` 為準。先整合 #81 至 #84 的物品與五個修補檔，包含 `gear-pack.patch`。併入本包和 #86 的技能圖示後，在專案根目錄執行以下指令。行走介面也可以同批併入。各分支圖錄新增的列都要保留。

```sh
git apply --check assets/battle/spells/{packs,battle}.patch
git apply assets/battle/spells/{packs,battle}.patch
bun run content
bun run typecheck
bun test ./tests/{duel,packs,walk}.smoke.ts ./assets/battle/spells/spells.smoke.ts
bun run demo
```

- `packs.patch` 把技能樹的圖示與戰鬥演出分開下載。技能樹開啟後才取圖，希爾薇與幼龍各十五個技能，兩頁共用一包。下載失敗仍顯示首字、全名與原有的說明。
- `battle.patch` 在戰鬥場景準備五系貼圖，沿用龍息的時間軸。吐息飛行 380 毫秒，命中後的 410 毫秒分成六格。慢幀直接跳格，合擊只放第一種氣息的六格，其他屬性仍保留飛屑。
- 木息跟著希爾薇，風息圍繞對手。火、冰、土落在地面，遇到飛行的對手也不會浮空。圖包還沒到、下載失敗、慢速或省流量時沿用舊演出。減少動態效果時略過這組圖與演出。沒有增加計時器、傷害、音效或命中次數。
- WebP 每張 1536×256，橫排六格。五張圖共 738406 位元組，全部解碼為 RGBA 約 7.5 MiB。切換戰鬥時沿用遊戲已有的貼圖，過期請求不回寫新場景。

驗收時可用幼龍對石磨之牛、少年龍對補網蟹，依序施放五種氣息和合擊，確認傷害各結算一次，收招後特效消失。中斷圖包下載，再試一次技能樹和戰鬥。
