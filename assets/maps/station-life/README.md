# 王國小站的風、水與燈火

已接入新版 Phaser 王國的 `Outdoors`，合併後主景出現便自動運作。沒有改劇本、城鎮、旅程速度、存檔或地圖座標。天色沿用玩家設定，不自行計時。見[第一輪引擎檢查](../../ref/station-light/engine.jpg)，拍攝時只顯示遊戲世界，尚未調整靠站取景。

- 每站依裁邊後的主景手動標定。主景換圖請複核 `locations.ts`，特別是燈籠夜市、爐火、石塔和窗戶。暗空、海龜沙灘與育幼水域不加站燈。
- 場景只跟著看得到的主景重畫。上限每秒 20 次，遊戲低於 40 FPS 時約 12 次並減少粒子。特效留在霧下，隨建物的遮擋透明度與深度一起變化。走遠隨主景回收畫布。開手札或切頁不補跑動畫；減少動態時可選靜止夜景。
- 測試可用 `bun test ./assets/maps/station-life/stations.smoke.ts ./assets/map/daylight/daylight.smoke.ts ./tests/realm.smoke.ts`。另用手機直式檢查切換場景、接近建物、移開再回頭與手動切換晝夜。
- `assets/ref/station-light/grounds` 是六幅供美術檢查的原創遠景，ImageGen 繪製，ImageMagick 切圖、轉檔。不隨遊戲載入，王國仍用引擎鋪設的地表。
