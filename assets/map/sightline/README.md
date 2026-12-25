# 城鎮街道與前景遮擋

## 交班 Claude

合併後請在同一輪套用並提交 `streets.patch`。只改 `src/ui/world/ZoneScene.ts`，不改室內鏡頭、邊界與操作鈕。未套補丁時，只有馬廄、換馬亭的比例和道路接縫會生效。

```sh
git apply --check assets/map/sightline/streets.patch
git apply assets/map/sightline/streets.patch
bun run typecheck
bun test ./assets/map/sightline/streets.smoke.ts ./assets/map/horizon/terrain.smoke.ts ./tests/{zone,objects,packs,architecture,wording}.smoke.ts
```

- 十一地逐區載入，依照立牌寬、高與前後深度初篩，找到 30 處可能相交。外框碰到並不代表真的擋住，因此在玩家附近 180 像素內才檢查立牌的實際透明輪廓，保留遠處房屋。每種圖框首次需要時存一份 32 × 32 的遮罩，之後重用。配合遊戲每 100 毫秒的遮擋檢查。埋藏物尚不可見時不會觸發淡出。
- 封印書庫南側的芬恩曾被樟樹遮住，東境哨站放麥粒的石頭曾被舊烽火臺遮住。直式 390 × 844 的修正前後對照見 `assets/ref/town-sightlines.jpg`。三燈港船棚旁寶箱落在屋頂斜面外，雖然外框重疊，屋頂應維持不透明。
- 岔路旅店馬廄原寬 192 像素、換馬亭 177 像素，超出三格地基。維持長寬比，調為約 159 與 156 像素，兩側屋簷各伸出約 6–8 像素。十一地共 104 段泥路銜接石板或卵石，在烘焙地面時加過渡碎石。未更動通行格、互動距離、門或任務。
- 東境哨站仍有鎮民使用內建簡筆立牌，例如 hagen、fred、gowen、euan。這批只處理遮擋與比例。待有角色專屬立牌，再按各人物設定補圖。
