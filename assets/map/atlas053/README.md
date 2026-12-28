# 洛恩王國全圖，單張連續縮放

主人指定全程看同一張地圖。繪製時固定北方、經緯線及圖例，手指可以沿河流與道路追到目的地。工具列另有隨倍率換算的距離尺。圖中的地點符號代表入口，建築圖示大小不代表占地。

## 王國全圖與等高線圖

兩張圖都以 1200 × 1680 王國座標製圖，輸出 2400 × 3360 WebP。讀圖時用同一張紙的縮放位置與標記，手指點三角點可讀出圖上標高，點其他位置由相同高程模型內插。圖鑑和地圖均以公尺標高。圖上粗線每 1,000 公尺，細線每 200 公尺，低於 200 公尺的平原另加 50、100、150 公尺輔助線。走路時不畫等高線。

![洛恩王國全圖](../../maps/kingdom.webp)
![洛恩等高線圖](../../maps/kingdom-height.webp)

山影、等高線與點圖測高共用 `heights()`。銀脊高峰圖記依地理誌的峰位與海拔配置。等高線上限由全幅取樣決定，本版最高一條是 6,000 公尺。道路依 `realm()` 的路線繪製，包含四條聯絡道與五十條小徑。石磨溪、風切河等淺藍測線與冰斗湖取自地形資料。白霧、灰渡支路及河口灣由 `RealmMap` 按進度疊上，推估溪流與流向箭頭只在水文圖出現。

地形依據見[地形筆記](../height074/README.md)，路網驗收見[聯絡道](../roads074/README.md)。兩張底圖已直接接上遊戲，不要再套舊補丁。

環形谷的坡影依岩壁頂線與內外兩側的高差描繪，南門是馬車進出的唯一谷口。北哨立在岩壁內側的山坡上，西北緣保留瘦羊縫上方的岩牆。星塔入口在等高線圖上的圓點較小，方便辨認 2,480 公尺塔址周圍的 2,400 公尺閉合線。

## 舊版 0.5.2 的交班紀錄

![舊版全貌、長明城、石磨鎮近景](phone.jpg)

請收錄本分支的底圖、素材清單與縮放元件，再依 [接線說明](zoom.md) 套用 ui.patch 並提交 RealmMap.tsx 和 game.css。只合併圖片仍會沿用舊的固定寬度。與長明城布告板及屋頂繞行補丁互不相依。

- 0.5.2 的 34c1fd17 實套後，網頁建置、型別檢查、241 項測試與容量稽核通過。Chromium 模擬手機，22 處可見地點逐一點選，另測雙指、拖曳、滾輪、回到全圖、沿路走與驛馬。尚未於實體手機測試。
- 沿用 assets/maps/kingdom.webp。2400 × 3360、497768 位元組，較前版多 46264 位元組。未增加遊戲圖片請求。解碼成 RGBA 約 30.8 MiB。驗收圖和繪製程式不打進遊戲。
- 依王國座標及行走引擎繪製 26 個公開地點與沿海路。霧裡的三處與其支路不印在底圖，維持事件控制。小站以實景符號點綴，已蓋章的小站名由既有介面標示。
- 高山稜線、梯田、金針花坡、埤塘、鹽田和防風林來自台灣地景。外海有飛魚、飛旋海豚。畫面沿用聚落與小站原圖，未更動世界比例、城鎮切換與任務進度。

## 離線重製

專案根目錄，使用 Bun、ImageMagick 7、Playwright 與 Chromium。製圖使用遊戲的字型，經緯度與距離依 kingdom.json。製圖環境可設 CHROME_BIN。不要用舊版 draw-kingdom.ts 覆蓋這份圖。

```sh
mkdir -p dist
bun assets/map/atlas053/draw.ts dist/kingdom.svg
bun assets/map/atlas053/draw.ts dist/kingdom-height.svg --terrain
for name in kingdom kingdom-height; do
  bun assets/map/atlas053/render.ts "dist/$name.svg" "dist/$name.png"
  magick "dist/$name.png" -background white -alpha remove -alpha off -resize 2400x -define webp:method=6 -define webp:target-size=496000 -define webp:pass=5 -quality 67 "dist/$name.webp"
  magick identify "dist/$name.webp"
  wc -c "dist/$name.webp"
  sha256sum "dist/$name.webp"
done
```

請對照全圖、長明城往北的路、北倉鎮、鏡湖岸線、航線與霧區，確認圖例和文字可讀。兩圖各限 500,000 位元組。確認後將兩張 WebP 放到 `assets/maps/`，同步更新 `assets/MANIFEST.md` 的檔案大小與 SHA-256，執行 `bun test ./assets/map/atlas053/atlas.smoke.ts`。

檢查會核對圖幅、清冊、路線、橋位、河湖，以及各山頂和每兩公里一格的高程抽樣。地形或路線改版時，先重製並驗圖，再用 `bun test ./assets/map/atlas053/atlas.smoke.ts --update-snapshots` 更新圖資快照。
