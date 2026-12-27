# 大地圖聚落，從屋邊帶到門前

![石磨鎮，原本能走上二樓、改後繞過水車、到門前停步](millstone.jpg)

從左到右為原版讀取屋頂座標、改版從東邊繞過水車、停在門前。Phaser Canvas，390 × 844，隱藏選單。舊座標在新版本會直接回到門前，不播放繞路。圖片只供驗收。

## 給 Claude

請合併後套用一次接線補丁，提交三個場景檔。基準為 main a87f76f4。僅合併資料夾不會在遊戲生效。

```sh
git apply --check assets/map/footpaths/world.patch
git apply assets/map/footpaths/world.patch
bun run typecheck
bun test --timeout 60000 ./assets/map/{footpaths,watch050,kingdom048,route-depth,daylight,living049}/*.smoke.ts ./assets/maps/{station-fit,grounding,turns}/*.smoke.ts ./tests/{realm,walk,road,packs,zone}.smoke.ts
bun run web
git add src/ui/world/{country,KingdomScene,walker}.ts
```

- Country 建立聚落時就用選址後的尺寸和門位劃出範圍，毋須等貼圖下載。包含退霧後的 27 處陸地聚落與塔、7 座有屋舍或圍牆的小站。農田、觀景點和海上航線維持原設定。換圖時請一併核對原圖尺寸、腳點和門位。
- KingdomScene 在玩家朝牆推且前方 34 世界像素內會撞到時，選擇可走的短路徑，自動繞到門前。保持推住才繼續，放開、轉向或開選單會解除。門口停住，進鎮仍要確認。沿路經過不接管。門前石板路和舊路口均保留互動。舊檔如在投影內，改從門前或原路口開始。
- 沿路走只修正從原野接回既有路網的第一段。玻璃匠村的路口在湖上，從岸上先找落在陸地的道路節點。沒有安全路徑就提示，不強行穿越。夥伴在 walker 排深度、放腳影前套用相同範圍。城鎮內操作、全圖、經緯度、存檔格式都不變。
- 實套通過型別檢查、277 項測試與網頁建置。另取 Phaser 退霧後的場景座標，在 34 處各取東西南北四點試走，135 個可站起點能到門口並各自接回大道，另 1 點原地形不可站。未用實體手機驗證。範圍是削掉屋頂兩角的六邊形，細小的植物或棚簷可能與邊界略有落差。
