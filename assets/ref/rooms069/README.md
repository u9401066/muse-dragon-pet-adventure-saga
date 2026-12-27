# 交班 Claude｜屋裡的日常

以 0.6.9 的 842a2195 為基準。先收 agent/codex/roomart069 的 12 件 WebP，再收 agent/codex/rooms069 和 #183。下列命令先檢查、再套用接線。若已經套用 #183 的兩份補丁，省略該兩份。

```sh
git apply --check assets/ref/rooms069/wire.patch assets/ref/roomqa069/exit.patch assets/ref/roomqa069/inn.patch
git apply assets/ref/rooms069/wire.patch assets/ref/roomqa069/exit.patch assets/ref/roomqa069/inn.patch
bun run typecheck
bun test ./assets/map/rooms069/rooms.smoke.ts ./assets/map/living049/light.smoke.ts ./tests/packs.smoke.ts ./tests/architecture.smoke.ts ./assets/map/aisles/aisles.smoke.ts
bun assets/ref/roomqa069/check.ts --plan
bun run web
```

- `assets/map/rooms069/rooms.ts` 以地區、室內代號指定 74 份不同清單，含原本較空的圓桌議廳、塔頂、礦坑和地窖。空蕩蕩的大廳只加兩盞吊燈。每格 48 像素為 1.5 公尺。
- `plan.ts` 在換景時先保留中央走道、門口、任務、回訪痕跡及角色位置。實體家具落地前檢查所有剩餘格子都還走得到，且每件互動物件至少保留一處原有站位。窄處裝不下可少放。移動和帶路在副本標記障礙，原始地圖與存檔不變。
- `ZoneScene.create` 使用原圖繪地板、開窗、投光，換景後以移動副本復位。高家具沿用場景淡化規則，人物走到前方以腳點排序。牆掛工具和地面散粒不阻路。木梯後方的閣樓洞口和織毯、稻殼直接繪在原有地板，不增加每幀畫布重繪。窗光的柔邊改在 `living049/light.ts` 每次時辰變化時合成。
- `scripts/art-packs.ts` 將多地用到的舊圖歸入地圖共用包，新圖另放 interiors 包。一般網站只讀本房需要的圖。共用貼圖保留，房間自己的貼圖在 Phaser shutdown 釋放，過期請求不會加入下一間房。網路失敗時用木桶或麥袋標示實體家具占地。
- 驗收圖取自 Chromium 載入 Phaser World 和 ZoneScene，使用原始地圖初訪進度，停用動態效果。圖中未掛 React 操作列，沒有使用正式存檔。直式手機 390 × 844，橫向 960 × 840。請再由 Muse 檢查手機 WebView 觸控、戰鬥回場和效能。

![石磨鎮糧倉全景](millstone-granary-hall.jpg)

![糧倉的燈、木梯、麥袋和矮桌](mobile-millstone-granary-hall.jpg)
![蘿絲家的爐臺、蘭花和紡輪](mobile-millstone-rose-home.jpg)
![無聲穀窖下層](mobile-silent-granary-lower-cellar.jpg)
![書塔抄寫廳](mobile-book-tower-copy-hall.jpg)

## 網站整合實測

本輪另以 84368e2b 疊加 #181 至 #187 的接線，打包網站。以 390 × 844 的 Chromium 行動版視窗開啟測試存檔，從石磨鎮糧倉外點「走進糧倉」，走到矮桌旁，再向南走回鎮上。一般、減少動態兩次都成功出門，沒有 JavaScript 例外。圖中保留正式操作列。角色移動採方向鍵，尚未在實體手機上操作搖桿。

![石磨鎮糧倉含主線、小地圖、時間及操作列](granary-hud.jpg)
