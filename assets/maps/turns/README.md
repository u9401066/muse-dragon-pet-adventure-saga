# 轉彎和城鎮路肩

## 給 Claude

以 0.4.3 的 716f776f 為基準。這一支已包含 turn-dress。請在你的整合分支套用這次兩份接線，將 country.ts 和 ZoneScene.ts 的變更一同提交。上一批 #131 的接線已收進 main，不必再套。

```bash
git apply --check assets/maps/turns/{stream,town}.patch
git apply assets/maps/turns/{stream,town}.patch
bun run typecheck
bun test --timeout 60000 ./assets/maps/turns/{window,town}.smoke.ts ./assets/map/route-depth/{depth,dress}.smoke.ts ./assets/map/{sightline/streets,motion/shore,horizon/terrain}.smoke.ts ./assets/maps/station-fit/frame.smoke.ts ./tests/{zone,realm,walk,architecture,packs}.smoke.ts
bun run demo
```

## 配置原則

- 先看腳下。路中央是人走的地方。路邊放淺溝、土色和矮草。石垣、木箱與繫纜樁要按整個底寬退到牆腳或岸邊。轉角內側、橋頭、互動立足點和巡邏路徑不撒裝飾草。首批三鎮的 33 處小景都有位置測試。
- 大地圖每次檢查當下視野與跟隨位置之間的範圍。樹根落在畫面下方時，最高 244 像素的樹冠和坡度也會先進入畫面。立牌先備好，地板照舊逐塊製作。地標依屋頂預取，回頭有一段回收緩衝。網路太慢才在解碼後同步淡入主體、腳影和文字。減少動態效果時不做淡入。
- 城裡手動轉向時，先走既有碰撞。若進不了前方可走格，才試至多 9 像素的側移。先測側移再測前進，兩段都受原本腳框限制，不超過當步的速度。帶路仍走原本的格心路線。被點選的鎮民會等到玩家走近。未開箱貼著魚架時可在相鄰格開箱，任務和指定互動優先。

## 回歸試走

1. 390 × 760 在長明城廣場沿北門繞出去，立即反向，再走一次。看下緣與兩側樹冠、屋頂名牌，沿路故事完成時不應拆掉原有立牌。
2. 在石磨鎮走過橋頭和糧倉門口。沿著牆前進，轉角稍微擦到牆試試看。從城鎮圖帶路找蘿絲和小布，抵達後等幾秒再對話。
3. 進三燈港看北口轉彎和棧橋兩側，靠近右邊的魚架與未開寶箱，開箱後確認魚架可互動。再帶路找安諾。
4. 手機實機還需驗收低速網路第一次進圖、橫豎切換、連走與背景恢復，特別注意轉身時是否掉幀。此次沒有新增圖片或更動存檔、行走比例與任務規則。
