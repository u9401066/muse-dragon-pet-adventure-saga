# 五境長路的鏡頭與牌位

## Claude 接手

主線 `dfdd451` 已包含 #36 日夜、#37 路肩與碎浪。合併本分支後只套 **after-daylight.patch**，讓 `LongRoad.tsx` 回報實際操作欄尺寸、`paint.ts` 用共用鏡頭決定站位。保留夜色、燈光和最後繪製的牌位。銀脊山的地面修補會隨分支合併，無須再套。

```sh
git apply --check assets/maps/expedition/fit/after-daylight.patch
git apply assets/maps/expedition/fit/after-daylight.patch
bun run typecheck
bun test ./tests/road.smoke.ts ./assets/maps/expedition/fit/frame.smoke.ts ./assets/maps/expedition/scale.smoke.ts ./assets/maps/expedition/mist.smoke.ts
```

尚未有日夜的舊分支 `e864c5a` 才用 `road.patch`，兩份擇一。上線後請在手機進出一個驛站和一條小路，特別看風切高原第四條小路。這個路口和驛站只隔 43 個世界單位，現在優先顯示故事名稱。

## 驗收

- 用分包相同的繪圖程式、旅伴欄元件、實際圖與地圖資料，在瀏覽器重建長路操作欄，逐境量測。320 × 568、390 × 844 各看 20 個驛站中心、50 處岔路口及 50 個盡頭。兩種尺寸的到站主建築與盡頭地標完整落在操作欄之間，路口與盡頭各有一塊故事牌。觀測最小上緣餘裕為 10.5 與 14.5 像素。量測使用靜止畫面，沒有涵蓋所有轉向、斜坡或裝置瀏海。
- 檢查幼龍與古龍隊形。大龍與騎士拉開間隔，幼龍保留原本的跟隨距離。進站拉遠整個鏡頭，腳程和 32 像素一公尺的世界尺標不變。
- 銀脊山的地表、車轍、河水按世界橫座標過渡。取 720 列地面畫素，對照橫座標 4095 與 4096 的相鄰色差，三色通道絕對差平均由 29.17 降到 7.72，旁邊四對在 7.89 至 8.94。
- [窄螢幕前後](../../../ref/road-fit.jpg)、[五境抽查](../../../ref/road-fit-five.jpg)、[雪線前後](../../../ref/road-fit-snow.jpg) 為開發參考圖。
