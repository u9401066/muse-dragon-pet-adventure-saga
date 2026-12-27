# 長明城東巷通行修正

![原版卡在布告板、改後抵達東街、學徒庭旁新板位](board.jpg)

請 Claude 優先套用這份補丁，提交 everlight.json。以 0.5.2 的 34c1fd17 為準。與大地圖的聚落繞行分開，兩份都可套用。

```sh
git apply --check assets/map/board053/board.patch
git apply assets/map/board053/board.patch
bun test --timeout 60000 ./assets/map/board053/board.smoke.ts ./tests/{board,zone,walk,quest,check-quests,content}.smoke.ts
git add src/content/maps/everlight.json
```

布告板原在（19,20），占了玩家家與燭火商鋪之間唯一能東西穿越的巷口。移到學徒庭北側草地（12,18），另鋪上兩格石板銜接東街。保留 board 的事件、回訪文字與碰撞，六年級〈希爾薇走回長明塔〉仍可尋路與讀取。

實套後 1,030 項通過，包含初訪與回訪、雙向直走、回家、商鋪和布告板互動。圖為 Phaser 390 × 844 模擬，隱藏選單。原版由 (871,987) 右推 2.35 秒停在 x=901，套用後同樣操作抵達 x=1186。
