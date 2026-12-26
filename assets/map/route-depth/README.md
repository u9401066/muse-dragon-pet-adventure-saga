# 長明城、石磨鎮、三燈港的戶外試走

這份整合含 #128、#129、#130。請 Claude 收下整合分支後，在自己的分支把兩份接線一併套上。只收圖檔和模組，會漏掉大道地表、投影、腳印、遮擋及城鎮小景。若已先接 #129，第一份可先用 `git apply --reverse --check` 確認，不必重複套用。

```sh
git apply --check assets/maps/route-land/wire.patch assets/map/route-depth/wire.patch
git apply assets/maps/route-land/wire.patch assets/map/route-depth/wire.patch
bun run typecheck
bun test --timeout 60000 ./tests/{realm,zone,packs,walk,architecture}.smoke.ts ./assets/map/{sightline/streets,daylight/daylight,horizon/terrain,motion/shore,atlas/atlas,route-depth/depth}.smoke.ts ./assets/maps/route-land/fields.smoke.ts
bun assets/runtime/capacity/audit.ts
bun run demo
```

## 走法和驗收

1. 從長明城看城牆前的山蘇和石垣，靠近拱門邊緣。隊伍真被擋住時才淡化，另保留附近鎮民與互動物被遮住時的提示。走北口時山路穿過樹叢，遠方山麓跟著鏡頭緩移。
2. 由城門廣場沿北道繞城到石磨鎮，路旁從稻田變成茶畦。走過坡頂和跨圖塊時看腳底、衣裝、腳印和樹根。數值座標、行走速度、道路與霧的範圍維持原設定。
3. 在石磨鎮從糧倉走到溪邊。靠近鬆動的石頭、小布、磨坊和箱子，試試互動。溪水繞橋腳走，橋板不應閃出水紋。
4. 出鎮沿既有大道折返長明城外，再走南道到三燈港，途中可看到灌溉水田與岩棚。碼頭轉到傍晚看倒影，對照第三盞燈復名前後。漁網、舊船錨和棧橋入口要清楚。
5. 反覆出入三地、進屋、回王國、轉到示範路線外，試小螢幕、減少動態效果及夜間。請用實機分別看第一次進城耗時、連走五分鐘的幀時間、切到背景再回來有無貼圖丟失。

## 手機用量與範圍

- 三城共用一張 576×384 透明 WebP，六種素材共擺 33 處。遠近山林沿用城鎮已載入的樹木、房屋及岩壁。無新音檔、套件、存檔欄位或室內地圖。
- 地面沿用 512 像素圖塊，建立時投影一次，64 像素取樣，最多抬高 21 像素。樹木和隊伍取同一高度。路外逐漸收平，水岸、站口與城門保留原高。坡度明暗圖重用 9×9 畫布，地面會跟著原本的圖塊快取釋放。
- 日影重用角色目前的裝備和步格。每個場景最多 24 張 144×56 的輪廓，單份 RGBA 像素合計約 0.74 MiB，未計瀏覽器副本和 GPU。每 120 毫秒最多重畫 3 個背景輪廓。持續低於約 25 fps 時，背景投影淡出，留隊伍和原有的接觸陰影。幀率穩定回升後再淡入。夜間收起日影。
- 試玩頁請沿用專案的 `scripts/art/slim.py` 縮圖與既有檔數檢查。完整圖檔和壓縮過的試玩頁容量不同。
