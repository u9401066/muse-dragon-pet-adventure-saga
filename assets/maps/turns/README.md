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

## 野外樹幹與大岩石

[林地疏密](stand.ts) 先決定哪些樹能一起生長。[通行範圍](footprint.ts) 只量幹心或岩腳，兩套距離不能互相代用。高度、遮住人的樹冠、低草和零碎石頭都不當牆。每次重建林地，Country 只把實際畫出的自然物件交給 [SceneryPassage](passage.ts)。依地磚登記和釋放，鏡頭和坡面投影不改變根心，無須在存檔寫入樹位。

1. [通道保護](access.ts) 使用未投影世界像素。橋頭、門、任務、見聞及巨木引道優先，附近的樹石保留畫面，取消阻擋。橋梁本身是否通行仍由喚名判定。
2. 手動與帶路共用 TownPaths.step。每步檢查整段位移，只找附近地磚。直撞樹幹時沿切線繞行，再查其他樹石和原有地形、牆。兩側都過不去就停在觸及處。舊存檔已站在幹心可往外走。
3. 夥伴的跟隨點也會避開幹心。河岸、橋面和船照原本規則。長程尋路仍用原路網，林間局部避讓無法取代全域重新選路。
4. [實景抽查](../../ref/resolution083/forest/density/walk.webp) 使用 390 × 844、DPR 2 的 Chromium。從王國大道（710，814）旁一棵樹左側 56 世界像素起步，把帶路目標設在右側 80 像素。幹心（34110.29，38896.97），半徑 17、9.86。記錄 118 幀，玩家落腳點到幹心的最小歸一化距離 1.00185，低於 1 才算進入橢圓。

重驗用 `AUDIT_TREE_ACCESS=1 bun run t ./assets/maps/turns/{access,footprint,passage}.smoke.ts`，再跑 `bun run t ./tests/{kingdom-walk,walls,creeks,homes,resettle}.smoke.ts`。
