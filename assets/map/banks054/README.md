# 王國長路的橋下溪水、路尾和渡口

給 Claude，依 d73f70f6 試套。請收下本包後一併套用兩份補丁。只合併素材還不會改變遊戲。第一份處理行走、地面、地名與隊形，第二份更正三筆任務痕跡。沿用現有圖包，bridge.jpg 是手機尺寸的測試截圖，遊戲不載入。

```sh
git apply --check assets/map/banks054/{world,station-traces}.patch
git apply assets/map/banks054/{world,station-traces}.patch
bun run typecheck
bun test --timeout 60000 ./assets/map/banks054/*.smoke.ts ./assets/maps/turns/*.smoke.ts ./assets/maps/station-fit/*.smoke.ts ./tests/{architecture,realm,walk,zone,road,wayside}.smoke.ts
bun run web
git add src/engine/realm.ts src/ui/realm.ts src/ui/world/{KingdomScene,country,land}.ts src/content/maps/kingdom-traces.json
```

## 重走現場

- 在銀脊山脈第 2 條支路走到〈橋下的魚回不了家〉，從北邊走到圈，再往左上。應看見溪水從木橋穿過，土徑彎回右橋頭。橋板還差七塊，保留原故事互動圈，走到岸邊會停。夥伴抄近路踏入溪水時會重排位置。窄螢幕的故事名跟著畫面邊緣收進來。
- 溪流、淺池和潮汐灣以同一組世界座標烘入地磚及檢查通行。小溪有自己的源頭與潭尾。維克的石滬、守信用的魚接到海岸，燈塔周圍留潟湖。這些局部地貌只改行走畫面，沒有改全圖比例或在王國紙圖重畫水系。清圳的老石橋下是乾泥，麥田裡的碼頭也維持乾地。
- 唯一移動的故事圈是〈尤娜專收破碗〉，從梨坡關城門前改到 (866.66, 990.57)，在初始白霧外。故事編號與進度不變，若舊檔在原處，角色仍在關口，需走到新岔路。〈奧拉不敲鐘〉借原有跨河橋與棧台，不另鋪泥路。
- 28 陸站補小徑，2 離島留航路。三燈港補登船棧板、玻璃匠村補渡船及湖面接縫、東橋遺址補殘水礫灘。搖橋村的繩子、日期石碑、百塘田的碗見站點表。倒扣成排的碗與新齒木耙仍需專圖。

## 對照紀錄

- [50 個路邊故事](tales.md) 核對劇情與圖面，實際有 24 張圖與路尾橫向錯開。
- [30 小站、10 觀察點、60 筆任務痕跡](stations.md) 包括依結局互斥的痕跡。
- [29 聚落與航站、8 座跨河橋](stops.md) 陸上入口另查 81 個舊位置。

套用後，地圖相關 258 項測試通過。五個退霧階段沿支路共取 23,320 個樣本，皆可通行。另查 793 個新增水面中心的地形和舊檔落腳。用遊戲地磚及主圖檢視故事與小站，手機尺寸用 Chromium Canvas 看木橋現場。未逐點以實機觸控走訪，低階手機效能待量測。
