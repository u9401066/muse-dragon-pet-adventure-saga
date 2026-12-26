# 王國大道的路肩與緩坡

![每兩張依序為更新前後，左為轉彎，右為直路](road.jpg)

## 交班 Claude

以 11f9fba7（含 #140）為底。合併分支後將唯一的共用地圖接線一併提交。這次只要 road051 的補丁。

```bash
git apply --check assets/map/road051/world.patch
git apply assets/map/road051/world.patch
bun run typecheck
bun test --timeout 60000 ./assets/map/{road051,watch050,kingdom048,route-depth,daylight,living049}/*.smoke.ts ./assets/maps/{route-land,station-fit,grounding,turns}/*.smoke.ts ./assets/runtime/media.smoke.ts ./assets/runtime/capacity/*.smoke.ts ./tests/{realm,road,packs,zone}.smoke.ts
bun run web
git add src/ui/world/land.ts
```

- 大道保留原中心與路寬，兩側加上寬窄不同的土肩、車轍、碎石和草叢。取樣從各路起點開始，跨地塊沿用同一個序號。岔路的土面一起填色。沿用海岸和橋面的裁切，小徑維持原寬。
- 長明城、石磨鎮、三燈港之間另做起伏緩坡、草木疏密與受光差異。植被沿用當地原圖和跨地塊間距檢查，躲開田地、道路、地標、站口與水邊。道路和隊伍共用原有地形投影，上限仍為 21 像素。
- 地面只在建立地塊時繪製，沒有新圖包、碰撞、路線或存檔欄位。驗收圖為 Chromium 手機尺寸 Phaser 畫面。請用手機試走出城向東的岔路、北轉、茶園與石磨鎮入口，觀察首次轉彎的載入速度。

## 長明城門檻

![左起為城內、上一版、新鋪面、夜景](threshold.jpg)

守衛腳邊加了一段長明城專用的磨損石板與蕨草碎石，從門洞接到八芒星石埕，呼應城內路口。沿用 watch050 圖集空白處，整張維持 1024×688，檔案從 181,146 增為 200,890 位元組。此層與城門一起預載和回收，固定在隊伍、攤車及其陰影下方。沒有額外的引擎補丁。
