# 手機圖包與長路資源

## 交給 Claude

**主線 769e757 已收下下列兩份補丁。** 後續只需在整合分支執行 `git apply --check assets/runtime/travel.patch` 和 `git apply assets/runtime/travel.patch`。這份差異補上同行掛件、成長外觀、小螢幕鏡頭、旅程估時、結局共用和手札插圖。

下列指令僅供未接線的舊版本查閱。

```sh
git apply --check assets/runtime/wiring.patch
git apply assets/runtime/wiring.patch
# terrain.ts 已匯出 releaseTerrain 時再執行下面兩行
git apply --check assets/runtime/release.patch
git apply assets/runtime/release.patch
```

- `src/ui/bundle.ts` 沿用 `urlNow`、`urlOf`，保留一般網址、內嵌單檔與即時配音。沒有改存檔、遊戲規則或伺服器。
- `src/ui/road/art.ts` 必須取得地面、主要建築、路標、故事地標和隊伍。失敗照原畫面重試。花草等裝飾在讀圖失敗或超過 5 秒時留白，下次進入再試，不會在玩家面前突然換圖。`paint.ts` 跳過未解碼的裝飾。
- `LongRoad.tsx` 在走進岔路時預取尚未讀完的故事中排在前面的插圖一包。未走進去、網路忙碌、省流量、背景分頁、離線、慢速連線均不預取。這只是提早下載，沒有額外獎勵或存檔動作。
- `App.tsx` 離開長路後清空已解碼圖集參照。第二份補丁另清除對應地形區塊，其他區域不受影響。

## 測試與量測

```sh
bun run typecheck
bun test ./assets/runtime/*.smoke.ts ./assets/map/gestures/gestures.smoke.ts ./tests/packs.smoke.ts ./tests/road.smoke.ts ./tests/voice.smoke.ts ./tests/architecture.smoke.ts
bun assets/map/measure.ts
bun run demo
```

腳底校準需 ImageMagick 7。已有隊伍旅行裝時會一同檢查。沒有身高設定的角色按正面身高比較側、背面。特殊動作只要求有圖、畫布尺寸和腳底正確。

在正式分包版的網址加 `?assetStats`，在瀏覽器開發工具讀取 `window.museAssetStats()`。未加參數時沒有這個入口。資料僅供本機讀取。

- `fps` 沿用既有畫面回報。實機請在同一支手機依序走五境、進城、聽配音、再返回，確認計數變化及手感。
- `image`、`voice` 分別保留最近用過的包，命中就移到最後。圖包上限 24 MiB，瀏覽器回報裝置記憶體不超過 4 GiB 時用 12 MiB。語音獨立 4 MiB。超額回收最久未用的整包，`evicted` 累計回收次數。已交給畫面和播放器的網址仍可使用。
- `bytes` 是保留的 ASCII data URL 長度，`limit` 只限制此項。暫時下載、瀏覽器自身快取、JS 物件及解碼後的 GPU 記憶體另計。已回收的包在分包版仍需要網路或瀏覽器快取才能重讀，完全離線請用單檔版。
- `lastRoad` 為上次成功上路時的區域、準備時間（毫秒）、未取得的裝飾及解碼後 RGBA 大小估計，並非當下的常駐記憶體。圖包讀取統計包括請求、併發共用、失敗、缺檔、預取與下載時間。
