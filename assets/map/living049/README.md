# 長明城出城、工坊與回訪

## 給 Claude

已核對 main 5decfb05 內的 #138 共用引擎修改。合併本分支後，只需套用這裡最新的 world.patch 一次。它包括本批第一次推送的地形和鏡頭。請勿再套 town048 或本分支的中途版本。

```bash
git apply --check assets/map/living049/world.patch
git apply assets/map/living049/world.patch
bun run objects
bun run typecheck
bun test --timeout 60000 ./assets/map/{after049,craft049,living049,paths049,town-life,daylight,terrain048,town048,route-depth,continuity,kingdom048}/*.smoke.ts ./assets/maps/{station-fit,grounding,turns}/*.smoke.ts ./assets/runtime/capacity/*.smoke.ts ./tests/{architecture,objects,walk,zone,realm,road,packs,trace,trigger}.smoke.ts
bun assets/runtime/capacity/audit.ts
bun run web
git add src/ui/world/{ZoneScene,country,ground,index}.ts
```

場景總表在 5decfb05 已相符。這批沒有更動地圖格位、通行、故事、選項和存檔。只合併素材會少了城門鏡頭、路肩、室內、回訪與光影的部分。

## 出城畫面

![依序為城內、舊版出城、新版出城、往石磨鎮走](exit.jpg)

- 390 × 844 直向視窗實拍，由左至右為城內、原本出城、調整後出城及走上往石磨鎮的路。鏡頭原先把整座城縮成一張地標，現在保留門前近景，允許兩翼與塔頂出框，地名移至門楣上方。此處優先維持人物比例。城外鏡頭隨距離平滑回到道路取景，440 世界像素後回到原值。小螢幕仍依高度保留操作空間。
- 在長明城有旅伴時預解碼外城，使用一次便交給原本的回收機制，換鎮也會放手。這張 1463 × 1075 貼圖以 RGBA 換算約 6 MiB，提早載入有短暫佔用。圖未完成仍可走，網路過慢仍有機會稍晚補上。其餘城鎮、小站和探索霧維持原設定。
- 以世界座標畫石埕、磨損和車痕。各地的路肩、橋頭見 [地形](../paths049/README.md)。各鎮陳設見 [工坊](../craft049/README.md)，任務後的擺設見 [回訪](../after049/README.md)。

## 光線與手機

- 74 間室內中有 57 間共 92 扇窗。共用後牆開窗位置，保留地窖與高櫃。室內沿用旅程的既有時間規則，讀取入室時刻、指定時段或真實時間，不另外推進旅程時鐘。晨昏窗影換向、夜間窗面變暗，沿用窗格紋。每間有窗的房間只加一條寬同房間、高 200 像素的貼圖，方向和明暗分段改變才重畫，離場釋放。
- WebGL 隊伍從樹下經過時依照太陽方向壓暗，保留復名時的冷暖色。Canvas 繪圖不支援 Phaser 的人物染色，保留窗光與爐火反光。每 60 毫秒取樣一次附近光源，三個暖光位置則隨步格走，沿用既有圖，減少動態時停用閃爍。
- 在 Chromium 手機視窗巡過 27 區與 74 室內，檢查載圖、進出和回訪，另用 WebGL 看長明城、石磨鎮與書塔的四種時段。驗收沒有量到實機幀率或瀏覽器的總記憶體。
- 建議手機從長明城按離開，往石磨鎮走，折返一次。抵達後完成故事、進屋、重讀進度，再去三燈港查看任務筆記有沒有讓杯子退場。注意地名與導航卡、城門、工坊互動圈和夜間亮度。
