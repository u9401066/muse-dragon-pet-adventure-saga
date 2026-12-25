# 進屋時的遠景與庭院

## 交班 Claude

請合併後套用兩份補丁並提交。只合併美術分支，會先看到室內石牆與木樑，鏡頭範圍外的屋頂和石階要套用補丁才會出現。

```sh
git apply --check assets/map/verge/room.patch && git apply assets/map/verge/room.patch
git apply --check assets/map/verge/fringe.patch && git apply assets/map/verge/fringe.patch
bun run typecheck
bun test ./assets/map/verge/*.smoke.ts ./tests/{zone,packs,objects,architecture,wording}.smoke.ts
bun run demo
```

## 影像與鏡頭

四張方形圖各用上半幅做屋後遠景，下半幅放庭院，樓梯瞄準最後一排的門格。林地用樟樹與蕨林，三燈港用紅瓦與木棧橋，雪地用高山冷杉與雪階，兩層地窖改用石券與木樑。鏡頭邊界、角色腳點、可走格、進出門判定與燈火照舊。

分包版首次進屋才讀對應的獨立 WebP，單檔版沿用程式內嵌資源。上下景及平板側邊共用一張紋理。換環境時釋放舊紋理，讀圖失敗保留原本暗底。後續若增加新地窖，記得補進 `courtyard`。

請 Muse 實機檢查三燈港旅店、蘿絲家及下層窖。進門後立刻出門，先前的圖不可浮回街道。由窄螢幕旋轉到橫向，原先的門仍應對準階梯。庭院與屋頂都是背景，不增加可走的區域。


## 城鎮外沿

北側的樹原本會因腳點在負座標而被地面蓋住。南邊重複最外一排的圖，路肩有明顯接縫。現在沿用七地現有的樹石立牌，場外部分在進場時直接畫入地面，按固定種子調整樹冠、陰影和林間空隙。建築利用自己的透明輪廓投影到地面，保留臺灣蕨類與樟樹等原設定。沒有額外的每幀運算。

請一併套用 `fringe.patch`，避免南側繼續疊加舊版重複樹列。這份補丁只改地圖外圍的立牌迴圈。場內的樹仍會在人物走近時變淡。若已經套過 `room.patch`，只補 `fringe.patch` 即可。
