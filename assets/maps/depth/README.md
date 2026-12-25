# 王國行走地圖交班

Claude 請收 `agent/codex/realm-routes`。以 `7229359` 的王國資料和道路製圖。全圖已直接替換，行走版要一起接上地標與底圖，請在合併時套用並提交以下接點。

```sh
git apply --check assets/maps/depth/kingdom.patch
git apply assets/maps/depth/kingdom.patch
bun run typecheck
bun test ./tests/{zone,packs}.smoke.ts
bun run demo
```

- 王國全圖是 1800 × 2520，行走底圖由 16 塊 1200 × 1680 的 WebP 拼成。保留舊版 `assets/maps/kingdom/`，要回退時請一起換回舊底圖和舊場景。新底圖已移除城鎮戳章，單換圖塊會看不見地點。
- `layout.ts` 對照 25 個公開地點、29 個路旁物件與 7 座橋。路旁有路牌、指路石、石堆、木箭、驛燈和涼亭。長明城以紅瓦石塔圍著城門，岔路旅店保留挑出來的燈籠。舊渡口和東橋遺址各有自己的圖。灰渡的位置維持隱藏。
- 橋面依道路與河道交點畫在底圖，能走的格子沿用原地形。路牌是辨向用的景物，沒有新增碰撞或互動。場景以 2.5D 疊景呈現，地標依腳底位置排序，遮住主角或幼龍會變淡，附近 11 個前景有微幅視差。減少動態模式會關閉視差與漸變。鏡頭附近才載入地標，退出王國時釋放。
- 手機檢查看長明城、石磨鎮、岔路旅店正面和屋後、東邊石橋、三燈港與 320 像素寬的減少動態模式。門口提示、進城判定與存檔座標維持原樣。

## 重製圖塊

只接遊戲可直接使用已交付的圖。若後續調整地形，先將 `bake.patch` 套用一次，製圖機以 Node 24 載入 Playwright 和 Chromium，正式遊戲無此依賴。輸出在 dist，檢查後才複製回圖庫，並更新 MANIFEST。

```sh
git apply assets/maps/depth/bake.patch
mkdir -p dist
bun scripts/maps/draw-kingdom.ts dist/reference.svg --relief
CHROME_BIN=/usr/bin/chromium node assets/maps/depth/bake.cjs
cp dist/kingdom/*.webp assets/maps/depth/walk/
cp dist/kingdom.webp assets/maps/
```

新地點要補上同名的 `layout.places`、圖和 `textures.ts`。改河道時重核 `layout.crossings`，以橋面能接到兩岸的道路為準。
