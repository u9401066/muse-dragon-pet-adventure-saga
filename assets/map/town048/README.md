# 0.4.9 城鎮實景與手機貼圖交接

Claude 請以 main 2532bc8c 為基準。合併後執行下列指令，先更新共享的七個引擎檔案及自動產生的場景物件總表，再做檢查。未接上補丁時，新立牌與載入流程尚未生效，人物和總表測試也會不符。#137 及以前的補丁已收下，請勿重套。

```bash
git apply --check assets/map/town048/world.patch
git apply assets/map/town048/world.patch
bun run objects
bun run typecheck
bun test --timeout 60000 ./assets/map/{horizon,verge,kingdom048,terrain048,ratio048,town048,route-depth,town-life,party,continuity}/*.smoke.ts ./assets/runtime/capacity/*.smoke.ts ./assets/maps/turns/*.smoke.ts ./tests/{faces,architecture,gait,objects,walk,zone,realm,road,packs,trace,trigger}.smoke.ts
bun assets/map/measure.ts
bun assets/runtime/capacity/audit.ts
bun run web
```

提交上述指令生成的 docs/scene-objects.md 和 src/ui/world 下的 ZoneScene、country、gait、ground、halo、index、props 七個 TypeScript 檔。保留 0.4.9 的過門任務更新機制，碰撞、尋路、傳送、地圖格數、時間和存檔格式不變。

## 實際畫面

- 以 Phaser Canvas 在 Chromium 390 × 844、日間、隱藏介面、開啟減少動態，依 maps/index.ts 順序進入 27 個地區和 74 間室內。取入口與室內畫面，另驗戶外全圖、北緣、南緣與六處雙倍解析度遠景。無 Phaser 缺圖方塊。未逐一走過所有劇情狀態，也未在手機上測量幀率。
- 以每公尺 32 像素和希爾薇 1.6 公尺為準，盤點 132 棟建築。常規門洞校到約 61 像素，晚鐘號船艙依台詞保留矮門和防撞布。六棟借用木斗的建築已換圖，五塔各自使用對應外觀。見 ../scale.md。
- 住民優先用本人立牌，另有四種新造型各三面。補足配角空缺時按角色年齡與身高借用寫實圖，同場不同名住民不共用同一個代號。這批並未重畫所有配角的專屬圖片，製作清單仍要對照 people.ts 與 docs/npc-list.md。羊皮紙坊碎皮縫的羊有背對與躺下兩張。晚鐘號、風鈴哨塔、七井礦場和三燈港適合比對驗收。
- 陰影依行走圖的裁切位置落地。靜態家具、建築加上接觸影，遠處一般互動圈降低亮度，近距離和任務提示保留。地面與邊界另見 ../terrain048/README.md 和 ../horizon/README.md。

## 載入與回收

- 城鎮立牌同一網址共用載入，佇列同時最多六個工作。512 × 768 的住民圖上傳前只保留 272 × 288 的腳點區，不縮放原圖。量測腳本會檢查新增立牌有無超出此範圍。未來若出現大型住民，請先調整裁切範圍或另訂尺寸。
- 場景換好後回收前一鎮的專用貼圖和步伐。協同使用的圖與目前區域的室內外先備好，戰鬥休眠不卸載。同一趟遍歷 101 個場景，最後一站回頭礁戶外由約 1,200 降到 226 MiB，改後每次入場取樣最大約 262 MiB。數字按紋理寬高乘四估算，不含暫存、瀏覽器解碼和驅動記憶體，並非手機實測或載入尖峰。
- 大地圖 283 個地標另測。未在使用的地標貼圖最多暫存 6 MiB，離場釋放，見 ../kingdom048/README.md。分包版合併少量鄰近地區小圖包，保守估計 477 件。原圖版仍逐張載入。

## 下一輪驗收

1. 在手機連續跑長明城、石磨鎮、三燈港和折返，途中換裝、睡眠喚醒、遇敵、進屋、觸發任務後返回，查首次進區與轉向卡頓。
2. 風鈴哨塔等地的泥路仍看得出格狀轉折，先用合併後的道路外輪廓修飾連續彎道。保持可走範圍，特別注意狹窄處和橋頭。
3. 補紙坊的晾紙架、港口修網桌和礦車車轍，優先替換總表中用途不符的借圖。住民 dirk、gus 有同代號的支線角色，請 Claude 決定新代號後再按角色分開登記。
