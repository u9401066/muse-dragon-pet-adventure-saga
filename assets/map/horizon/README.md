# 十一處城鎮和戶外場景的遠景

## 交班 Claude

主線已經套用第一版外框，無須再套 `exterior.patch`。本次只需合併修正，與晝夜一起使用時請用新版四參數的 `daylight.patch`。若已套過早期版本，第五個參數 90001 可以移除。

```sh
bun run typecheck
bun test ./assets/map/horizon/terrain.smoke.ts ./assets/map/verge/room.smoke.ts ./tests/{zone,architecture,packs,objects,wording}.smoke.ts
bun run demo
```

- `terrain.ts` 只給地面繪圖用的副本往東西各延伸兩格、向北五格，南側沿用原來五格。地圖的可走範圍、出生點、互動點和存檔都不變。探索霧擦除位置扣掉地面左上角偏移，與腳下相符。大地圖和室內不套這個外框。
- `vista.ts` 讓遠景只佔北側場外五格，跟著世界座標上下移動，僅保留左右視差。地面深度 -10、遠景 -9，其前才是樹木、房舍和人物。沿兩側及南門走不會把遠景帶回街心。進屋不顯示，回街沿用已烘好的紋理。長明城對照見 `assets/ref/everlight-road.jpg`。
- 每地只隨地區圖包載入一幅。東境哨站、東橋遺址已配好圖，章節是否開放依主線目錄。每格保留整數像素，最長邊上限 4096。遠景圖缺失仍可走原圖。
- 石磨鎮西邊沿河、三燈港南端棧橋、雷痕崖東面適合驗收。特別看回頭礁沒有套用三燈港固定的石滬與棧橋。手機畫面與改前改後的對照放在 `assets/ref/town-horizons.jpg`、`assets/ref/town-edges.jpg`。

## 後續

`summer-objects` 可接上風鈴哨塔的短草坡、回頭礁的退潮岩臺與潮池，以及哨塔、停石號和潮汐牌。請沿用 `sceneryKeys` 按地區載入，保留現有通行格。新章節可在 `vistas` 填入圖片與取景中心，隨新區的地區圖包一起載入。
