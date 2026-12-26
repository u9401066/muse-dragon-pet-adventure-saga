# 同行的希爾薇與龍

沿用現有的 guide 和 dragon，只替換材質。0.4.6 整合步驟見下方。

- 希爾薇使用 1.60 公尺立牌，黃斗篷玩家仍是洛恩的孩子。沿用戰鬥的 suitOf 判定禮甲、旅衣、雨盔、旅衣配雨盔。武器、盾牌、胸針和龍的披風、鈴、額飾依物品圖掛載，小尺寸省略手套、戒指與鞋。沒有獨立衣身的裝備沿用既有底圖。
- 蛋獨立，幼龍與少年龍有不同立牌，大龍共用少年龍並按成長階段調整遠近、步頻和長路滑翔。五系染色只套用到少年龍起的立牌。保留地圖視野，古龍在遠處，不以 12 公尺全高擋住地標。
- 城鎮沿足跡走，不佔碰撞、不觸發事件。序章獨行和登船隱藏跟隨者。慢速解碼只接受最後一套，更換或退場清走舊步行材質。只在換裝、換外觀或進化時重畫。
- 驗收時從序章走到入隊，穿上雨盔與旅衣再分開卸下，過橋、轉身、走入岔路、來回切換存檔並試減少動態。執行 bun test ./assets/map/party/appearance.smoke.ts ./tests/gait.smoke.ts。

## 0.4.6 逐格動畫

以 main ee6905f2 為準。合併後只需套一次新版 `assets/maps/turns/road-gait.patch`，內含 #136 的變更。已套用舊補丁的工作區請先核對差異，避免重套。城鎮、大地圖與長路都需要引擎補丁。舊的 travel.patch 不必再套。

```sh
git apply --check assets/maps/turns/road-gait.patch
git apply assets/maps/turns/road-gait.patch
bun run typecheck
bun test --timeout 60000 ./assets/map/party/*.smoke.ts ./assets/maps/turns/*.smoke.ts ./assets/maps/station-fit/*.smoke.ts ./assets/maps/route-land/*.smoke.ts ./tests/{architecture,gait,realm,zone,packs,road}.smoke.ts
bun assets/runtime/capacity/audit.ts
```

- 四套希爾薇、幼龍與少年龍各有正面、側面與背面，左向翻面。每張 4 × 2 格，每格 256 像素，以 (128,226) 對腳底。十八張 WebP 共 1,608,602 位元組。蛋不振翅，後續成長沿用少年龍的動作與原有階段差異。
- 起步依穿戴與方向取圖，分包版依起始隊伍和旅裝分兩包。載入前或單面失敗時用原步態，減少動態時略過逐格圖。換裝及退場移除 Phaser 的隊伍貼圖，當前穿戴的畫布由隊伍共用。旅行時保留舊站姿，停步不用再下載。
- 只算八格畫布的 RGBA 像素，三面都走過後，希爾薇加幼龍從完整留白的 12 MiB 降至約 5.94 MiB，加少年龍約 9.17 MiB。另有解碼、場景和顯示卡的用量，請實機檢查首次轉向、換裝及切換背景。
