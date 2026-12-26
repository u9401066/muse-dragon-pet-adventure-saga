# 城鎮、王國與長路的水系和風

## 給 Claude

地景動態可直接合併 `agent/codex/landscape-motion`。城鎮沿用 `StreetMotion`，王國沿用 `Landmarks`，長路沿用 `drawTerrain`。這三處主線已接好，無須套補丁、重製地圖或遷移存檔。和晝夜分開運作，地景在角色、探索霧、照明與介面下方。美術變化不會觸發任務、改變天氣判定、移動碰撞或探索範圍。

- 十一處戶外使用原地圖。石磨鎮河水向東，封印書庫和岔路旅店有池水漣漪。三燈港和回頭礁的碎浪沿著岸線，避開棧橋和港內石滬。雷痕崖、風鈴哨塔、東境哨站的雲霧跟著崖邊。雪地有貼地吹雪，草地有迎風長穗，避開地圖物件的原始落點。沿用原有腳印、復甦時轉動的水車與屋頂炊煙。場景能否從劇情進入仍依主線。
- 王國行走底圖以製圖時的墨水河、灰河新道、王城旁的河流與入湖支流控制點計算流向。灰河故道留乾，水光避開七座橋。開闊水面有碎浪，近景樹梢迎風偏轉。若重製底圖，請同步核對 `assets/maps/depth/current.ts` 的控制點與 `layout.crossings`。
- 五條長路的路肩有成片芒穗，避開驛站、支路、溪橋及雪線。銀脊和低語林的瀑底飛沫隨風飄往潭邊，低畫質時瀑霧仍分布兩側。沿用長路原有的雨、潮汐、動物、暫停及自動降階。
- 城鎮與王國各自按需生成一張 144 × 248 的筆觸貼圖，每幀僅更新視野附近的筆觸，每秒上限 24 次，最多重用 128 個圖像物件。沿用場景的更新和關閉事件。進屋、離開時釋放，戰鬥時跟著原場景暫停。減少動態模式不建立這張貼圖，長路水面停在固定時間，省略芒草擺動。

## 海上讀檔補丁

另在驗收時發現，航線讀檔後要先推搖桿才看見正式船圖。請 Claude 順手套用並提交這個獨立補丁。只改 `KingdomScene.ts` 船身的初次選圖與輕微晃動，低動態保留船圖、停止搖晃。地景本身不依賴補丁。

```sh
git apply --check assets/map/motion/boat.patch
git apply assets/map/motion/boat.patch
```

## 快速驗收

手機可先看石磨鎮河橋後進糧倉、三燈港棧橋、東境哨站東南角。退回王國沿長明城東側橋面渡河，再走銀脊約 28 秒到第一座瀑布。切換減少動態後重新載入，比對同一組場景。畫面見 [手機截圖](../../ref/landscape-motion.jpg)。

```sh
bun run typecheck
bun test ./assets/map/motion/shore.smoke.ts ./assets/map/horizon/terrain.smoke.ts ./assets/maps/expedition/eco/eco.smoke.ts ./assets/maps/expedition/*.smoke.ts ./tests/{road,zone,packs,architecture,wording}.smoke.ts
bun run demo
```

## 石磨鎮、三燈港的立體水面

直接合併 `agent/codex/route-water`。由城鎮地板的 `finishFloor` 和原有 `StreetMotion` 接入，沿用角色腳點和復名狀態。畫面只讀地圖，沒有改橋的通行格、尋路或劇情。

- 石磨鎮橋下兩側有深淺不同的投影，左右兩岸的淺水露出卵石，溪水沿著中央的深槽往東。穿過木橋或棧橋，靠近腳步的樁邊會蕩開一圈水紋。
- 三燈港的浪往北，石滬、淺灘、木樁附近把浪收短。調到夜晚，先在石滬旁找兩道倒影，霧鐘回來後第三道才會出現。
- 水色與橋影烘進原本的地板。減少動態時仍可看到這層，省略水紋、倒影與踏橋動畫。動態沿用每秒 24 次上限、128 筆上限與離場釋放。只有這兩地把筆觸圖從 144 × 248 延長到 144 × 402，單份 RGBA 增加 88,704 位元組，不增加下載圖檔。
- 驗收時來回進屋、開戰、離場，確認水紋隨底圖一起停住或消失。對照 320、390 像素寬的手機，注意棧橋頭、燈影及兩岸，確認沒有波光爬到陸地上。執行 `bun test ./assets/map/motion/shore.smoke.ts ./assets/map/daylight/daylight.smoke.ts ./assets/map/horizon/terrain.smoke.ts`。
