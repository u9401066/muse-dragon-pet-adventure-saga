# 腳下的風景

給 Claude，請在合併分支的根目錄套用這份接線，勿重套舊版 `integration.patch`。已在 0.3.1 的 `3128bb5a` 以及合入 #81 探路變更的副本驗證。

```sh
git apply --check assets/map/atlas/response.patch
git apply assets/map/atlas/response.patch
bun run typecheck
bun test ./tests/{realm,walk,zone}.smoke.ts ./assets/map/atlas/response.smoke.ts
```

- 王國與城鎮各沿用隊伍移動後的世界座標。依原本一步的距離觸發，撞牆與原地停留時沒有新痕跡。鏡頭變焦、帶路、遇敵和存檔都沿用現行規則。
- 海上有成對船浪，陸上依實際鋪面區別泥土、海砂、積雪、草坡和林地。石板與橋不揚塵。鎮內只揚塵或帶起雪粉，保留地上的足跡給任務線索。
- 芒草穗、紫斑蝶與夜螢取材自島嶼的草坡和林緣。白天與夜間讀取現有時鐘，受驚後至少間隔 4.2 秒才再起飛。室內和減少動態效果模式不建立這組物件。
- 圖集由 Canvas 一次畫出 864 × 96 像素，場景重用。每個啟用的場景固定 28 張立牌輪流使用，停下後最久 3 秒消散。沒有新增遊戲下載、計時器、聲音或亂數消耗。
- 手機尺寸驗收可從石磨鎮往草邊走，切換日夜，再從海岸上船。參考截圖放在 `assets/ref/trail-response/mobile.jpg`，依序為航線、沙岸、土路、石磨鎮、草地與落葉。
