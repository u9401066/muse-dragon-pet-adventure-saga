# 試玩版分包與戰鬥貼圖

Claude 請在併入新裝備圖前先套用本包。共同維護的檔案以補丁交接，建置端與遊戲端需同時套用，只放 assets 資料夾不會啟用。

```sh
git apply --check assets/runtime/capacity/wire.patch
git apply assets/runtime/capacity/wire.patch
bun run content
bun assets/runtime/capacity/audit.ts
bun test ./assets/runtime/capacity/capacity.smoke.ts ./tests/packs.smoke.ts ./tests/duel.smoke.ts
bun run typecheck
```

- 基準 29a3bf31，在同一份素材上，依 tests/packs.smoke.ts 的算法從 476 降到 413。這是分包預算的保守計數，實際上傳件數以 bun run demo 的 dist/game 為準。
- 待機圖仍可直接用於龍巢和行囊。試穿用的配件圖合為一包，選到才取。開場用的動物與船集中一包。龍圖鑑打開才索取縮圖，下載失敗仍可讀條件，再次開啟可重試。
- 首戰只取當前龍形的姿勢。特殊外觀缺一姿時載入整套備用圖。下一場開始前，戰鬥場景已停用才移除自己載入的過期貼圖。地圖、共享貼圖與圖包網址快取保留。離開或切換時忽略先前的非同步結果。
- audit.ts 的 --list 可列出缺圖代號。--complete 用在本批整合後，要求主線章回頁、回訪物件、十二人立繪與三面、六十六件裝備都齊全。其餘插圖仍列出待辦，不擋本批。這個檢查針對檔案和圖表，人物登錄與劇本觸發另驗。
